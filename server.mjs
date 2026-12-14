import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { handleAuthRoute, requireUser, authPermissionForPath } from "./auth.mjs";

const PORT = Number(process.env.AUREON_API_PORT || 3010);
const HOST = process.env.AUREON_API_HOST || "127.0.0.1";
const PANEL_URL = (process.env.PTERODACTYL_URL || "").trim().replace(/\/+$/, "");
const PANEL_CLIENT_KEY = (process.env.PTERODACTYL_CLIENT_API_KEY || "").trim();
const BRIDGE_TOKEN = (process.env.AUREON_BRIDGE_TOKEN || "").trim();
const MAX_BODY_BYTES = 1024 * 1024;

function json(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

function tokenMatches(candidate) {
  if (!BRIDGE_TOKEN || !candidate) return false;
  const expected = Buffer.from(BRIDGE_TOKEN);
  const provided = Buffer.from(candidate);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

function isAuthorized(request) {
  const authorization = request.headers.authorization || "";
  return authorization.startsWith("Bearer ") && tokenMatches(authorization.slice(7));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function panelConfigured() {
  if (!PANEL_URL || !PANEL_CLIENT_KEY) return false;
  try {
    const url = new URL(PANEL_URL);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function panelApiUrl(path) {
  if (!panelConfigured()) throw Object.assign(new Error("Pterodactyl connection is not configured on the VPS."), { status: 503 });
  const base = new URL(PANEL_URL);
  const url = new URL(path, base);
  if (url.origin !== base.origin || !(url.pathname === "/api/client" || url.pathname.startsWith("/api/client/"))) {
    throw Object.assign(new Error("Rejected an invalid upstream API path."), { status: 400 });
  }
  return url;
}

async function panelFetch(path, options = {}) {
  const url = panelApiUrl(path);
  const headers = new Headers(options.headers || {});
  headers.set("Authorization", "Bearer " + PANEL_CLIENT_KEY);
  headers.set("Accept", "application/json");
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, {
    method: options.method || "GET",
    headers,
    body: options.body,
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  if (response.status >= 300 && response.status < 400) {
    throw Object.assign(new Error("Pterodactyl returned a redirect. Check PTERODACTYL_URL and its canonical domain."), { status: 502 });
  }
  const text = await response.text();
  let payload = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = { message: text.slice(0, 400) }; }
  if (!response.ok) {
    const detail = payload?.errors?.[0]?.detail || payload?.message || "Pterodactyl API request failed.";
    throw Object.assign(new Error(detail), { status: response.status });
  }
  return payload;
}

async function listAllServers() {
  let path = "/api/client";
  const all = [];
  for (let page = 0; page < 30 && path; page += 1) {
    const payload = await panelFetch(path);
    all.push(...(Array.isArray(payload?.data) ? payload.data : []));
    const next = payload?.meta?.pagination?.links?.next;
    if (!next) break;
    const base = new URL(PANEL_URL);
    const nextUrl = new URL(next, base);
    if (nextUrl.origin !== base.origin || !nextUrl.pathname.startsWith("/api/client")) {
      throw Object.assign(new Error("Pterodactyl pagination returned an unexpected URL."), { status: 502 });
    }
    path = nextUrl.pathname + nextUrl.search;
  }
  return all;
}

async function getJsonBody(request) {
  const body = await readBody(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw Object.assign(new Error("Expected a JSON object."), { status: 400 });
  }
  return body;
}

function safeServerId(value) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(value || "")) {
    throw Object.assign(new Error("Invalid server identifier."), { status: 400 });
  }
  return value;
}

function safeFilePath(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.includes("\0") || value.split("/").includes("..")) {
    throw Object.assign(new Error("File path must be an absolute path inside the server container."), { status: 400 });
  }
  return value;
}

async function route(request, response) {
  request.readJson = () => readBody(request);
  const authResult = await handleAuthRoute(request, response, json);
  if (authResult !== false) return authResult;
  const url = new URL(request.url || "/", "http://localhost");
  const method = request.method || "GET";

  if (method === "GET" && url.pathname === "/api/bridge/status") {
    return json(response, 200, {
      ok: true,
      pterodactylConfigured: panelConfigured(),
      bridgeTokenConfigured: Boolean(BRIDGE_TOKEN),
      provider: "Pterodactyl Client API",
    });
  }

  if (!url.pathname.startsWith("/api/minecraft/")) {
    return json(response, 404, { error: "Not found." });
  }
  const permission = authPermissionForPath(url.pathname);
  const auth = requireUser(request, permission);
  if (auth.error) return json(response, auth.status, { error: auth.error });
  if (auth.user.role === "customer") {
    return json(response, 403, { error: "Customer server mapping is not configured yet. Contact an administrator." });
  }

  if (!panelConfigured()) {
    return json(response, 503, { error: "Set PTERODACTYL_URL and PTERODACTYL_CLIENT_API_KEY in the server environment." });
  }

  try {
    if (method === "GET" && url.pathname === "/api/minecraft/servers") {
      const servers = await listAllServers();
      return json(response, 200, { data: servers });
    }

    const match = url.pathname.match(/^\/api\/minecraft\/servers\/([^/]+)(?:\/(.*))?$/);
    if (!match) return json(response, 404, { error: "Unknown Minecraft API route." });
    const identifier = safeServerId(decodeURIComponent(match[1]));
    const action = match[2] || "";

    if (method === "GET" && !action) {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier));
    }
    if (method === "GET" && action === "resources") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/resources"));
    }
    if (method === "GET" && action === "websocket") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/websocket"));
    }
    if (method === "POST" && action === "power") {
      const body = await getJsonBody(request);
      const signal = String(body.signal || "").toLowerCase();
      if (!["start", "stop", "restart"].includes(signal)) {
        throw Object.assign(new Error("Power signal must be start, stop or restart."), { status: 400 });
      }
      await panelFetch("/api/client/servers/" + identifier + "/power", {
        method: "POST",
        body: JSON.stringify({ signal }),
      });
      return json(response, 202, { ok: true, queued: signal });
    }
    if (method === "POST" && action === "command") {
      const body = await getJsonBody(request);
      const command = typeof body.command === "string" ? body.command.trim() : "";
      if (!command || command.length > 2048) {
        throw Object.assign(new Error("Enter a command of 1–2048 characters."), { status: 400 });
      }
      await panelFetch("/api/client/servers/" + identifier + "/command", {
        method: "POST",
        body: JSON.stringify({ command }),
      });
      return json(response, 202, { ok: true });
    }
    if (method === "GET" && action === "files") {
      const directory = safeFilePath(url.searchParams.get("directory") || "/");
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/files/list?directory=" + encodeURIComponent(directory)));
    }
    if (method === "GET" && action === "file") {
      const file = safeFilePath(url.searchParams.get("file") || "/server.properties");
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/files/contents?file=" + encodeURIComponent(file)));
    }
    if (method === "POST" && action === "files/write") {
      const body = await getJsonBody(request);
      const file = safeFilePath(body.file);
      if (typeof body.content !== "string" || Buffer.byteLength(body.content, "utf8") > 900000) {
        throw Object.assign(new Error("File contents must be text under 900 KB."), { status: 400 });
      }
      await panelFetch("/api/client/servers/" + identifier + "/files/write?file=" + encodeURIComponent(file), {
        method: "POST",
        headers: { "Content-Type": "text/plain; charset=utf-8" },
        body: body.content,
      });
      return json(response, 200, { ok: true });
    }
    if (method === "GET" && action === "backups") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/backups"));
    }
    if (method === "POST" && action === "backups") {
      const body = await getJsonBody(request);
      const name = typeof body.name === "string" ? body.name.slice(0, 100) : "";
      return json(response, 202, await panelFetch("/api/client/servers/" + identifier + "/backups", {
        method: "POST",
        body: JSON.stringify({ name: name || undefined, is_locked: false }),
      }));
    }
    if (method === "GET" && action === "schedules") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/schedules"));
    }
    if (method === "GET" && action === "users") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/users"));
    }
    if (method === "GET" && action === "allocations") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/network/allocations"));
    }
    if (method === "GET" && action === "databases") {
      return json(response, 200, await panelFetch("/api/client/servers/" + identifier + "/databases"));
    }
    return json(response, 404, { error: "Unsupported Pterodactyl operation." });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 502;
    return json(response, status, { error: error.message || "Pterodactyl request failed." });
  }
}

const server = http.createServer((request, response) => {
  route(request, response).catch((error) => {
    json(response, Number.isInteger(error.status) ? error.status : 500, { error: error.message || "Unexpected bridge error." });
  });
});

server.listen(PORT, HOST, () => {
  console.log("Aureon Pterodactyl bridge listening on http://" + HOST + ":" + PORT);
  if (!panelConfigured()) console.log("Pterodactyl integration is not configured; set PTERODACTYL_URL and PTERODACTYL_CLIENT_API_KEY.");
  if (!BRIDGE_TOKEN) console.log("AUREON_BRIDGE_TOKEN is not set; protected API routes will return 503.");
});
