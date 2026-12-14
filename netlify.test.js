"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");

class MemoryStore {
  constructor() {
    this.values = new Map();
  }

  async get(key) {
    return this.values.has(key) ? structuredClone(this.values.get(key)) : null;
  }

  async setJSON(key, value, options = {}) {
    if (options.onlyIfNew && this.values.has(key)) return { modified: false };
    this.values.set(key, structuredClone(value));
    return { modified: true };
  }

  async delete(key) {
    this.values.delete(key);
  }
}

const apiModule = import("./netlify/functions/api.mjs");

function createStores() {
  return { users: new MemoryStore(), sessions: new MemoryStore() };
}

function jsonRequest(path, body, options = {}) {
  return new Request(`https://matchwise.example/.netlify/functions/api${path}`, {
    method: options.method || "POST",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    body: JSON.stringify(body)
  });
}

test("Netlify API registers, persists hashed credentials, and prevents duplicate accounts", async () => {
  const { handleApiRequest } = await apiModule;
  const stores = createStores();
  const crossOrigin = await handleApiRequest(jsonRequest("/register", {
    name: "Student",
    email: "student@example.test",
    password: "student-password"
  }, { headers: { Origin: "https://attacker.example" } }), stores);
  assert.equal(crossOrigin.status, 403);

  const registration = await handleApiRequest(jsonRequest("/register", {
    name: "Sam Student",
    email: "Student@Example.test",
    password: "student-password"
  }), stores);
  assert.equal(registration.status, 201);
  assert.match(registration.headers.get("set-cookie"), /HttpOnly/);
  assert.match(registration.headers.get("set-cookie"), /Secure/);

  const [storedUser] = [...stores.users.values.values()];
  assert.equal(storedUser.email, "student@example.test");
  assert.notEqual(storedUser.passwordHash, "student-password");
  assert.equal("password" in storedUser, false);

  const duplicate = await handleApiRequest(jsonRequest("/register", {
    name: "Another Student",
    email: "student@example.test",
    password: "another-password"
  }), stores);
  assert.equal(duplicate.status, 409);
});

test("Netlify API sessions support login, analysis, logout, and invalid credentials", async () => {
  const { handleApiRequest } = await apiModule;
  const stores = createStores();
  await handleApiRequest(jsonRequest("/register", {
    name: "Sam Student",
    email: "student@example.test",
    password: "student-password"
  }), stores);

  const badLogin = await handleApiRequest(jsonRequest("/login", {
    email: "student@example.test",
    password: "wrong-password"
  }), stores, { ip: "192.0.2.1" });
  assert.equal(badLogin.status, 401);

  const login = await handleApiRequest(jsonRequest("/login", {
    email: "STUDENT@example.test",
    password: "student-password"
  }), stores, { ip: "192.0.2.1" });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const session = await handleApiRequest(new Request("https://matchwise.example/api/session", {
    headers: { Cookie: cookie }
  }), stores);
  assert.equal((await session.json()).user.email, "student@example.test");

  const form = new FormData();
  form.append("resumeText", "Student developer with Python, SQL, and project coordination experience.");
  form.append("jobDescription", "Student internship seeking Python, SQL, React, and project management for a campus events app.");
  const analysis = await handleApiRequest(new Request("https://matchwise.example/api/analyze", {
    method: "POST",
    headers: { Cookie: cookie },
    body: form
  }), stores);
  assert.equal(analysis.status, 200);
  assert.ok((await analysis.json()).missingSkills.includes("React"));

  const logout = await handleApiRequest(new Request("https://matchwise.example/api/logout", {
    method: "POST",
    headers: { Cookie: cookie }
  }), stores);
  assert.equal(logout.status, 204);
  const sessionAfterLogout = await handleApiRequest(new Request("https://matchwise.example/api/session", {
    headers: { Cookie: cookie }
  }), stores);
  assert.equal((await sessionAfterLogout.json()).user, null);
});
