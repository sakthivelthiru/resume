"use strict";

const crypto = require("node:crypto");
const { promisify } = require("node:util");
const path = require("node:path");
const fs = require("node:fs");
const express = require("express");
const multer = require("multer");
const mammoth = require("mammoth");
const { PDFParse } = require("pdf-parse");
const { DatabaseSync } = require("node:sqlite");
const { analyzeResume } = require("./resumeAnalyzer");

const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = "matchwise_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_HASH_BYTES = 64;
const PASSWORD_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const MAX_RESUME_CHARS = 100000;
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, "data", "matchwise.sqlite");

function resumeInputError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

if (DB_PATH !== ":memory:") {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const database = new DatabaseSync(DB_PATH);
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_salt BLOB NOT NULL,
    password_hash BLOB NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
`);

const findUserByEmail = database.prepare(
  "SELECT id, name, email, password_salt, password_hash FROM users WHERE email = ?"
);
const findUserById = database.prepare("SELECT id, name, email FROM users WHERE id = ?");
const insertUser = database.prepare(
  "INSERT INTO users (name, email, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
);
const insertSession = database.prepare(
  "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
);
const findSession = database.prepare(
  "SELECT users.id, users.name, users.email, sessions.expires_at FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ?"
);
const deleteSession = database.prepare("DELETE FROM sessions WHERE token_hash = ?");
const removeExpiredSessions = database.prepare("DELETE FROM sessions WHERE expires_at <= ?");

const dummySalt = Buffer.alloc(16, 0x5a);
const loginFailures = new Map();
const loginWindowMs = 15 * 60 * 1000;
const maxLoginFailures = 12;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 4, fieldSize: MAX_RESUME_CHARS },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (![".txt", ".md", ".text", ".pdf", ".docx"].includes(extension)) {
      const error = new Error("Choose a TXT, Markdown, PDF, or DOCX resume.");
      error.statusCode = 400;
      callback(error);
      return;
    }
    callback(null, true);
  }
});

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password, salt) {
  return scrypt(password, salt, PASSWORD_HASH_BYTES, PASSWORD_OPTIONS);
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
  );
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

function getSessionToken(request) {
  const cookies = request.headers.cookie || "";
  for (const cookie of cookies.split(";")) {
    const [name, ...valueParts] = cookie.trim().split("=");
    if (name === SESSION_COOKIE) {
      const value = valueParts.join("=");
      return /^[a-f0-9]{64}$/i.test(value) ? value : null;
    }
  }
  return null;
}

function sameOrigin(request, response, next) {
  const origin = request.get("origin");
  if (!origin) {
    next();
    return;
  }
  const expectedOrigin = `${request.protocol}://${request.get("host")}`;
  if (origin !== expectedOrigin) {
    response.status(403).json({ error: "This request could not be verified. Reload the page and try again." });
    return;
  }
  next();
}

function requireSession(request, response, next) {
  const token = getSessionToken(request);
  if (!token) {
    response.status(401).json({ error: "Please sign in again to continue." });
    return;
  }

  const tokenHash = hashToken(token);
  const session = findSession.get(tokenHash);
  if (!session || session.expires_at <= Date.now()) {
    deleteSession.run(tokenHash);
    clearSessionCookie(response);
    response.status(401).json({ error: "Your session has expired. Please sign in again." });
    return;
  }

  request.user = { id: session.id, name: session.name, email: session.email };
  request.sessionTokenHash = tokenHash;
  next();
}

function getLoginFailureState(key) {
  const now = Date.now();
  const state = loginFailures.get(key);
  if (!state || now - state.startedAt >= loginWindowMs) {
    return { startedAt: now, count: 0 };
  }
  return state;
}

function rateLimitLogin(request, response, next) {
  const state = getLoginFailureState(request.ip);
  if (state.count >= maxLoginFailures) {
    const retrySeconds = Math.ceil((loginWindowMs - (Date.now() - state.startedAt)) / 1000);
    response.setHeader("Retry-After", String(retrySeconds));
    response.status(429).json({ error: "Too many sign-in attempts. Please wait a little and try again." });
    return;
  }
  next();
}

function markLoginFailure(key) {
  const state = getLoginFailureState(key);
  state.count += 1;
  loginFailures.set(key, state);
}

function publicUser(user) {
  return { name: user.name, email: user.email };
}

function startSession(userId, response) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  removeExpiredSessions.run(Date.now());
  insertSession.run(hashToken(token), userId, expiresAt);
  setSessionCookie(response, token);
}

async function extractResumeText(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  let text;

  if ([".txt", ".md", ".text"].includes(extension)) {
    if (file.buffer.includes(0)) {
      throw resumeInputError("That text file doesn't look like a readable resume.");
    }
    text = file.buffer.toString("utf8");
  } else if (extension === ".pdf") {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const parsed = await parser.getText();
      text = parsed.text;
    } catch {
      throw resumeInputError("We couldn’t read this PDF. Try exporting it again or paste your resume text.");
    } finally {
      await parser.destroy();
    }
  } else if (extension === ".docx") {
    try {
      const parsed = await mammoth.extractRawText({ buffer: file.buffer });
      text = parsed.value;
    } catch {
      throw resumeInputError("We couldn’t read this DOCX file. Try exporting it again or paste your resume text.");
    }
  } else {
    throw resumeInputError("Choose a TXT, Markdown, PDF, or DOCX resume.");
  }

  const cleaned = text.replace(/\u0000/g, " ").trim();
  if (cleaned.length < 30) {
    throw resumeInputError("We couldn't find enough readable text. Scanned-image PDFs aren't supported yet; try a text-based PDF or paste your resume.");
  }
  if (cleaned.length > MAX_RESUME_CHARS) {
    throw resumeInputError("This resume has too much text to analyze. Try a shorter version under 100,000 characters.");
  }
  return cleaned;
}

const app = express();
app.disable("x-powered-by");
app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
  );
  next();
});
app.use(express.json({ limit: "256kb" }));

app.get("/", (_request, response) => response.sendFile(path.join(__dirname, "index.html")));
app.get("/styles.css", (_request, response) => response.sendFile(path.join(__dirname, "styles.css")));
app.get("/app.js", (_request, response) => response.sendFile(path.join(__dirname, "app.js")));
app.get("/resumeAnalyzer.js", (_request, response) => response.sendFile(path.join(__dirname, "resumeAnalyzer.js")));
app.get("/matchwise-logo.png", (_request, response) => response.sendFile(path.join(__dirname, "matchwise-logo.png")));

app.get("/api/session", (request, response) => {
  const token = getSessionToken(request);
  if (!token) {
    response.json({ user: null });
    return;
  }
  const tokenHash = hashToken(token);
  const session = findSession.get(tokenHash);
  if (!session || session.expires_at <= Date.now()) {
    deleteSession.run(tokenHash);
    clearSessionCookie(response);
    response.json({ user: null });
    return;
  }
  response.json({ user: publicUser(session) });
});

app.post("/api/register", sameOrigin, async (request, response) => {
  const name = typeof request.body.name === "string" ? request.body.name.trim() : "";
  const email = typeof request.body.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body.password === "string" ? request.body.password : "";

  if (name.length < 2 || name.length > 80 || /[\u0000-\u001f]/.test(name)) {
    response.status(400).json({ error: "Enter a name between 2 and 80 characters." });
    return;
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    response.status(400).json({ error: "Enter a valid email address." });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    response.status(400).json({ error: "Choose a password between 8 and 128 characters." });
    return;
  }

  const salt = crypto.randomBytes(16);
  const passwordHash = await hashPassword(password, salt);
  let result;
  try {
    result = insertUser.run(name, email, salt, passwordHash, Date.now());
  } catch (error) {
    if (error.code === "ERR_SQLITE_ERROR" && /UNIQUE constraint failed/i.test(error.message)) {
      response.status(409).json({ error: "An account with this email already exists. Try signing in instead." });
      return;
    }
    throw error;
  }

  const user = findUserById.get(Number(result.lastInsertRowid));
  startSession(user.id, response);
  response.status(201).json({ user: publicUser(user) });
});

app.post("/api/login", sameOrigin, rateLimitLogin, async (request, response) => {
  const email = typeof request.body.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body.password === "string" ? request.body.password : "";
  const key = request.ip;
  const user = email.length <= 254 ? findUserByEmail.get(email) : null;

  if (password.length > 128) {
    markLoginFailure(key);
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
  }
  const salt = user ? user.password_salt : dummySalt;
  const expectedHash = user ? user.password_hash : await hashPassword("invalid-account-password", dummySalt);
  const providedHash = await hashPassword(password, salt);
  const valid = providedHash.length === expectedHash.length && crypto.timingSafeEqual(providedHash, expectedHash);

  if (!user || !valid) {
    markLoginFailure(key);
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  loginFailures.delete(key);
  startSession(user.id, response);
  response.json({ user: publicUser(user) });
});

app.post("/api/logout", sameOrigin, (request, response) => {
  const token = getSessionToken(request);
  if (token) deleteSession.run(hashToken(token));
  clearSessionCookie(response);
  response.status(204).end();
});

app.post("/api/analyze", sameOrigin, upload.single("resume"), async (request, response) => {
  const jobDescription = typeof request.body?.jobDescription === "string"
    ? request.body.jobDescription.trim()
    : "";
  if (jobDescription.length < 30 || jobDescription.length > MAX_RESUME_CHARS) {
    response.status(400).json({ error: "Add a job description between 30 and 100,000 characters." });
    return;
  }

  const resumeText = request.file
    ? await extractResumeText(request.file)
    : typeof request.body.resumeText === "string"
      ? request.body.resumeText.trim()
      : "";
  if (resumeText.length < 30) {
    response.status(400).json({ error: "Upload a resume or paste at least 30 characters of resume text." });
    return;
  }
  if (resumeText.length > MAX_RESUME_CHARS) {
    response.status(400).json({ error: "Resume text must be 100,000 characters or fewer." });
    return;
  }

  response.json(analyzeResume(resumeText, jobDescription));
});

app.use((request, response) => {
  if (request.path.startsWith("/api/")) {
    response.status(404).json({ error: "That API endpoint was not found." });
    return;
  }
  response.status(404).send("Page not found.");
});

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Your resume must be 5 MB or smaller."
      : "We couldn't accept that upload. Choose one supported resume file.";
    response.status(400).json({ error: message });
    return;
  }
  if (error.statusCode && error.statusCode < 500) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }
  console.error("Request failed:", error);
  response.status(500).json({ error: "Something went wrong on the server. Please try again." });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "127.0.0.1";
  app.listen(port, host, () => {
    console.log(`Matchwise is ready at http://${host}:${port}`);
  });
}

module.exports = { app, database, hashPassword, findUserByEmail };
