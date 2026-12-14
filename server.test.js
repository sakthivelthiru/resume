"use strict";

const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.DATABASE_PATH = ":memory:";
const { app, database, findUserByEmail } = require("./server");

let server;
let baseUrl;
let sessionCookie;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  database.close();
});

async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (sessionCookie) headers.Cookie = sessionCookie;
  return fetch(`${baseUrl}${path}`, { ...options, headers });
}

function createPdf(text) {
  const content = `BT /F1 14 Tf 30 200 Td (${text.replace(/[\\()]/g, "\\$&")}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "binary");
}

test("registration stores a password hash and login creates a session", async () => {
  const crossOrigin = await request("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://attacker.example" },
    body: JSON.stringify({ name: "Student", email: "student@example.test", password: "student-password" })
  });
  assert.equal(crossOrigin.status, 403);

  const invalidRegistration = await request("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "A", email: "not-an-email", password: "short" })
  });
  assert.equal(invalidRegistration.status, 400);

  const registration = await request("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Sam Student", email: "Student@Example.test", password: "student-password" })
  });
  assert.equal(registration.status, 201);
  assert.match(registration.headers.get("set-cookie"), /HttpOnly/);
  assert.match(registration.headers.get("set-cookie"), /SameSite=Lax/);
  const registeredUser = findUserByEmail.get("student@example.test");
  assert.ok(registeredUser.password_hash instanceof Uint8Array);
  assert.notEqual(registeredUser.password_hash.toString(), "student-password");
  sessionCookie = registration.headers.get("set-cookie").split(";")[0];

  const duplicate = await request("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Another Student", email: "student@example.test", password: "another-password" })
  });
  assert.equal(duplicate.status, 409);

  const publicAnalysisRequest = await fetch(`${baseUrl}/api/analyze`, { method: "POST" });
  assert.equal(publicAnalysisRequest.status, 400);

  const wrongPassword = await request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "student@example.test", password: "incorrect-password" })
  });
  assert.equal(wrongPassword.status, 401);

  const logout = await request("/api/logout", { method: "POST" });
  assert.equal(logout.status, 204);
  sessionCookie = null;

  const login = await request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "STUDENT@example.test", password: "student-password" })
  });
  assert.equal(login.status, 200);
  sessionCookie = login.headers.get("set-cookie").split(";")[0];
  assert.deepEqual((await (await request("/api/session")).json()).user.email, "student@example.test");

  const form = new FormData();
  form.append("resume", new Blob([
    "Student developer with Python, SQL, and project coordination experience."
  ], { type: "text/plain" }), "resume.txt");
  form.append("jobDescription", "Student internship seeking Python, SQL, React, and project management for a campus events app.");
  const analysisResponse = await request("/api/analyze", { method: "POST", body: form });
  assert.equal(analysisResponse.status, 200);
  const analysis = await analysisResponse.json();
  assert.ok(analysis.score > 0 && analysis.score < 100);
  assert.ok(analysis.missingSkills.includes("React"));
  assert.ok(analysis.resources.some((resource) => resource.skill === "React"));

  const pdfForm = new FormData();
  pdfForm.append("resume", new Blob([
    createPdf("Student resume with Python, SQL, and React experience.")
  ], { type: "application/pdf" }), "resume.pdf");
  pdfForm.append("jobDescription", "Student internship looking for Python, SQL, and React skills for an app project.");
  const pdfResponse = await request("/api/analyze", { method: "POST", body: pdfForm });
  assert.equal(pdfResponse.status, 200);
  assert.ok((await pdfResponse.json()).score > 0);

  const invalidPdfForm = new FormData();
  invalidPdfForm.append("resume", new Blob(["not a PDF"], { type: "application/pdf" }), "resume.pdf");
  invalidPdfForm.append("jobDescription", "Student internship looking for Python, SQL, and React skills for an app project.");
  const invalidPdfResponse = await request("/api/analyze", { method: "POST", body: invalidPdfForm });
  assert.equal(invalidPdfResponse.status, 400);
  assert.match((await invalidPdfResponse.json()).error, /couldn’t read this PDF/i);

  const logoutAgain = await request("/api/logout", { method: "POST" });
  assert.equal(logoutAgain.status, 204);
  sessionCookie = null;
  assert.equal((await (await request("/api/session")).json()).user, null);
});
