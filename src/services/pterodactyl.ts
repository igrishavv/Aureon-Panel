export const BRIDGE_TOKEN_KEY = "aureon.pterodactyl.bridge-token";

export type PterodactylBridgeStatus = {
  ok: boolean;
  pterodactylConfigured: boolean;
  bridgeTokenConfigured: boolean;
  provider: string;
};

export type PterodactylServer = {
  identifier: string;
  uuid: string;
  name: string;
  description: string;
  node: string;
  status: string;
  suspended: boolean;
  installing: boolean;
  memoryLimitMb: number;
  diskLimitMb: number;
  cpuLimit: number;
  software: string;
  version: string;
  address: string;
  port: number | null;
};

export type PterodactylResources = {
  state: string;
  cpuPercent: number;
  memoryBytes: number;
  memoryLimitBytes: number;
  diskBytes: number;
  diskLimitBytes: number;
  networkRxBytes: number;
  networkTxBytes: number;
};

export type PterodactylFile = {
  name: string;
  mode: string;
  size: number;
  is_file: boolean;
  is_symlink: boolean;
  mimetype: string;
  created_at: string;
  modified_at: string;
};

export type PterodactylBackup = {
  uuid: string;
  name: string;
  bytes: number;
  is_successful: boolean;
  is_locked: boolean;
  created_at: string;
  completed_at: string | null;
};

export type PterodactylSchedule = {
  id: number;
  name: string;
  is_active: boolean;
  is_processing: boolean;
  cron: { minute: string; hour: string; day_of_month: string; month: string; day_of_week: string; timezone: string };
};

function bridgeToken(): string {
  return window.sessionStorage.getItem(BRIDGE_TOKEN_KEY) || "";
}

async function bridgeRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  const token = bridgeToken();
  if (!token) throw new Error("Pterodactyl bridge access token is not configured. Open Settings → Pterodactyl Integration.");
  headers.set("Authorization", "Bearer " + token);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(path, { ...options, headers, cache: "no-store" });
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload
      ? String((payload as { error: unknown }).error)
      : "Aureon API request failed (" + response.status + ").";
    throw new Error(message);
  }
  return payload as T;
}

function unwrap<T>(payload: unknown): T[] {
  if (!payload || typeof payload !== "object") return [];
  const value = (payload as { data?: unknown }).data;
  return Array.isArray(value) ? value as T[] : [];
}

export function getStoredBridgeToken(): string {
  return bridgeToken();
}

export function setStoredBridgeToken(value: string): void {
  if (value.trim()) window.sessionStorage.setItem(BRIDGE_TOKEN_KEY, value.trim());
  else window.sessionStorage.removeItem(BRIDGE_TOKEN_KEY);
}

export function clearStoredBridgeToken(): void {
  window.sessionStorage.removeItem(BRIDGE_TOKEN_KEY);
}

export async function getBridgeStatus(): Promise<PterodactylBridgeStatus> {
  const response = await fetch("/api/bridge/status", { cache: "no-store" });
  if (!response.ok) throw new Error("Aureon API bridge is unavailable.");
  return await response.json() as PterodactylBridgeStatus;
}

export async function listPterodactylServers(): Promise<PterodactylServer[]> {
  const response = await bridgeRequest<{ data: Array<{ attributes: Record<string, unknown> }> }>("/api/minecraft/servers");
  return unwrap<{ attributes: Record<string, unknown> }>(response).map(({ attributes }) => {
    const limits = (attributes.limits || {}) as Record<string, unknown>;
    const features = (attributes.feature_limits || {}) as Record<string, unknown>;
    const relations = (attributes.relationships || {}) as Record<string, unknown>;
    const allocations = (relations.allocations as { data?: Array<{ attributes?: Record<string, unknown> }> } | undefined)?.data || [];
    const primary = allocations.find((entry) => entry.attributes?.is_default) || allocations[0];
    const allocation = primary?.attributes || {};
    const identifier = String(attributes.identifier || "");
    const uuid = String(attributes.uuid || identifier);
    const egg = String(attributes.egg || attributes.docker_image || "Minecraft server");
    const version = String(attributes.server_version || attributes.version || "");
    const status = String(attributes.status || (attributes.is_suspended ? "suspended" : "unknown"));
    const address = String(allocation.ip_alias || allocation.ip || "");
    const port = Number(allocation.port || 0) || null;
    return {
      identifier,
      uuid,
      name: String(attributes.name || identifier),
      description: String(attributes.description || ""),
      node: String(attributes.node || "Unassigned"),
      status,
      suspended: Boolean(attributes.is_suspended),
      installing: Boolean(attributes.is_installing),
      memoryLimitMb: Number(limits.memory || 0),
      diskLimitMb: Number(limits.disk || 0),
      cpuLimit: Number(limits.cpu || 0),
      software: egg,
      version,
      address,
      port,
    };
  }).filter((server) => server.identifier);
}

export async function getServerResources(identifier: string): Promise<PterodactylResources> {
  const payload = await bridgeRequest<{ attributes?: { current_state?: string; resources?: Record<string, unknown> } }>(
    "/api/minecraft/servers/" + encodeURIComponent(identifier) + "/resources",
  );
  const attributes = payload.attributes || {};
  const resources = attributes.resources || {};
  const network = (resources.network || {}) as Record<string, unknown>;
  return {
    state: String(attributes.current_state || resources.state || "unknown"),
    cpuPercent: Number(resources.cpu_absolute || 0),
    memoryBytes: Number(resources.memory_bytes || 0),
    memoryLimitBytes: Number(resources.memory_limit_bytes || 0),
    diskBytes: Number(resources.disk_bytes || 0),
    diskLimitBytes: Number(resources.disk_limit_bytes || 0),
    networkRxBytes: Number(resources.network_rx_bytes || network.rx_bytes || 0),
    networkTxBytes: Number(resources.network_tx_bytes || network.tx_bytes || 0),
  };
}

export async function getServerWebsocket(identifier: string): Promise<{ socket: string; token: string }> {
  const payload = await bridgeRequest<{ data?: { socket?: string; token?: string }; attributes?: { socket?: string; token?: string } }>(
    "/api/minecraft/servers/" + encodeURIComponent(identifier) + "/websocket",
  );
  const value = payload.data || payload.attributes || {};
  if (!value.socket || !value.token) throw new Error("Pterodactyl did not return a WebSocket address and token.");
  return { socket: value.socket, token: value.token };
}

export async function sendPowerAction(identifier: string, signal: "start" | "stop" | "restart"): Promise<void> {
  await bridgeRequest("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/power", {
    method: "POST", body: JSON.stringify({ signal }),
  });
}

export async function sendServerCommand(identifier: string, command: string): Promise<void> {
  await bridgeRequest("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/command", {
    method: "POST", body: JSON.stringify({ command }),
  });
}

export async function listServerFiles(identifier: string, directory = "/"): Promise<PterodactylFile[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/files?directory=" + encodeURIComponent(directory));
  return unwrap<PterodactylFile>(payload);
}

export async function readServerFile(identifier: string, file: string): Promise<string> {
  const response = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/file?file=" + encodeURIComponent(file));
  if (typeof response === "string") return response;
  return JSON.stringify(response);
}

export async function writeServerFile(identifier: string, file: string, content: string): Promise<void> {
  await bridgeRequest("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/files/write", {
    method: "POST", body: JSON.stringify({ file, content }),
  });
}

export async function listServerBackups(identifier: string): Promise<PterodactylBackup[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/backups");
  return unwrap<PterodactylBackup>(payload);
}

export async function createServerBackup(identifier: string, name = ""): Promise<void> {
  await bridgeRequest("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/backups", {
    method: "POST", body: JSON.stringify({ name }),
  });
}

export async function listServerSchedules(identifier: string): Promise<PterodactylSchedule[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/schedules");
  return unwrap<PterodactylSchedule>(payload);
}

export async function listServerUsers(identifier: string): Promise<unknown[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/users");
  return unwrap(payload);
}

export async function listServerAllocations(identifier: string): Promise<unknown[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/allocations");
  return unwrap(payload);
}

export async function listServerDatabases(identifier: string): Promise<unknown[]> {
  const payload = await bridgeRequest<unknown>("/api/minecraft/servers/" + encodeURIComponent(identifier) + "/databases");
  return unwrap(payload);
}
