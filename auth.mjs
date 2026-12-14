import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const scrypt = promisify(scryptCallback);
const DATA_DIR = path.resolve(process.env.AUREON_DATA_DIR || "./data");
const DB_FILE = path.join(DATA_DIR, "auth.json");
const SETUP_SECRET = process.env.AUREON_SETUP_SECRET || "";
const COOKIE_NAME = "aureon_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();
const roles = {
  super_admin: ["admin.access", "nodes.manage", "servers.manage", "users.manage", "billing.manage", "tickets.manage"],
  support_moderator: ["admin.access", "tickets.manage"],
  customer: [],
};

let db = { users: [], setupComplete: false };
let writeQueue = Promise.resolve();

async function persist() {
  writeQueue = writeQueue.then(async () => {
    await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
    const temp = DB_FILE + ".tmp";
    await writeFile(temp, JSON.stringify(db, null, 2), { mode: 0o600 });
    const { rename } = await import("node:fs/promises");
    await rename(temp, DB_FILE);
  });
  return writeQueue;
}
async function initialize() {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  try {
    const parsed = JSON.parse(await readFile(DB_FILE, "utf8"));
    if (Array.isArray(parsed.users) && typeof parsed.setupComplete === "boolean") db = parsed;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
await initialize();

function parseCookies(header = "") {
  return Object.fromEntries(header.split(";").map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf("="); return [v.slice(0, i), decodeURIComponent(v.slice(i + 1))];
  }));
}
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, permissions: roles[user.role] || [] };
}
async function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const derived = await scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { salt, hash: Buffer.from(derived).toString("hex") };
}
async function verifyPassword(password, user) {
  const derived = await scrypt(password, user.salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  const actual = Buffer.from(derived);
  const expected = Buffer.from(user.passwordHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function cookie(value, maxAge) {
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}
function getSession(request) {
  const token = parseCookies(request.headers.cookie)[COOKIE_NAME];
  const session = token && sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return db.users.find(user => user.id === session.userId) || null;
}
function has(user, permission) { return Boolean(user && (roles[user.role] || []).includes(permission)); }
function safeEqual(a, b) {
  const x = Buffer.from(String(a || "")); const y = Buffer.from(String(b || ""));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}
export function authStatus() {
  return { setupRequired: !db.setupComplete, setupConfigured: Boolean(SETUP_SECRET) };
}
export function requireUser(request, permission) {
  const user = getSession(request);
  if (!user) return { error: "Authentication required.", status: 401 };
  if (permission && !has(user, permission)) return { error: "You do not have permission for this operation.", status: 403 };
  return { user };
}
export async function handleAuthRoute(request, response, json) {
  const url = new URL(request.url || "/", "http://localhost");
  const method = request.method || "GET";
  if (method === "GET" && url.pathname === "/api/auth/status") return json(response, 200, authStatus());
  if (method === "GET" && url.pathname === "/api/auth/session") {
    const user = getSession(request);
    return json(response, 200, { authenticated: Boolean(user), user: user ? publicUser(user) : null });
  }
  if (method === "POST" && url.pathname === "/api/auth/setup") {
    if (db.setupComplete) return json(response, 409, { error: "Initial setup has already been completed." });
    if (!SETUP_SECRET) return json(response, 503, { error: "Set AUREON_SETUP_SECRET on the VPS before creating the first administrator." });
    const body = await request.readJson();
    if (!safeEqual(body.setupSecret, SETUP_SECRET)) return json(response, 403, { error: "Invalid setup authorization." });
    if (typeof body.name !== "string" || body.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email || "")) || typeof body.password !== "string" || body.password.length < 12) {
      return json(response, 400, { error: "Provide a name, valid email and password of at least 12 characters." });
    }
    const email = body.email.trim().toLowerCase();
    if (db.users.some(user => user.email === email)) return json(response, 409, { error: "An account with that email already exists." });
    const credentials = await hashPassword(body.password);
    const user = { id: randomBytes(16).toString("hex"), name: body.name.trim(), email, role: "super_admin", ...credentials, createdAt: new Date().toISOString() };
    db.users.push(user); db.setupComplete = true; await persist();
    const token = randomBytes(32).toString("hex"); sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
    response.setHeader("Set-Cookie", cookie(token, SESSION_TTL_MS / 1000));
    return json(response, 201, { user: publicUser(user) });
  }
  if (method === "POST" && url.pathname === "/api/auth/login") {
    const body = await request.readJson();
    const email = String(body.email || "").trim().toLowerCase();
    const user = db.users.find(entry => entry.email === email);
    if (!user || !(await verifyPassword(String(body.password || ""), user))) return json(response, 401, { error: "Invalid email address or password." });
    const token = randomBytes(32).toString("hex"); sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
    response.setHeader("Set-Cookie", cookie(token, SESSION_TTL_MS / 1000));
    return json(response, 200, { user: publicUser(user) });
  }
  if (method === "POST" && url.pathname === "/api/auth/logout") {
    const token = parseCookies(request.headers.cookie)[COOKIE_NAME]; if (token) sessions.delete(token);
    response.setHeader("Set-Cookie", cookie("", 0));
    return json(response, 200, { ok: true });
  }
  if (method === "POST" && url.pathname === "/api/auth/users") {
    const result = requireUser(request, "users.manage");
    if (result.error) return json(response, result.status, { error: result.error });
    const body = await request.readJson();
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || "");
    if (!["customer", "support_moderator"].includes(role) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof body.password !== "string" || body.password.length < 12 || String(body.name || "").trim().length < 2) {
      return json(response, 400, { error: "Invalid user details. Admin-created accounts must use Customer or Support Moderator role and a 12+ character password." });
    }
    if (db.users.some(user => user.email === email)) return json(response, 409, { error: "Email is already registered." });
    const credentials = await hashPassword(body.password);
    const user = { id: randomBytes(16).toString("hex"), name: body.name.trim(), email, role, ...credentials, createdAt: new Date().toISOString() };
    db.users.push(user); await persist();
    return json(response, 201, { user: publicUser(user) });
  }
  return false;
}
export const authPermissionForPath = path => {
  if (path === "/api/minecraft/servers" || path.endsWith("/resources") || path.endsWith("/websocket")) return null;
  if (path.endsWith("/power") || path.endsWith("/command") || path.endsWith("/files/write") || path.endsWith("/backups")) return "servers.manage";
  return null;
};
