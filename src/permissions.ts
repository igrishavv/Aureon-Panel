export type Permission =
  | "admin.access"
  | "nodes.manage"
  | "servers.manage"
  | "users.manage"
  | "billing.manage"
  | "tickets.manage";

export type Role = "super_admin" | "support_moderator" | "customer";

export type AuthAccount = {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  passwordSalt?: string;
  permissionOverrides: Partial<Record<Permission, boolean>>;
  createdAt: string;
};

export const PERMISSIONS: Permission[] = [
  "admin.access",
  "nodes.manage",
  "servers.manage",
  "users.manage",
  "billing.manage",
  "tickets.manage",
];

export const ROLE_DEFINITIONS: Record<Role, { label: string; description: string; permissions: Permission[] }> = {
  super_admin: {
    label: "Super Admin",
    description: "Full administration access across Aureon Cloud.",
    permissions: [...PERMISSIONS],
  },
  support_moderator: {
    label: "Support Moderator",
    description: "Can access the Admin Panel and manage the support queue.",
    permissions: ["admin.access", "tickets.manage"],
  },
  customer: {
    label: "Customer",
    description: "Customer portal access only; no administration permissions.",
    permissions: [],
  },
};

const ACCOUNTS_KEY = "aureon.accounts.v1";
const LOCAL_SESSION_KEY = "aureon.auth.local.v1";
const SESSION_KEY = "aureon.auth.session.v1";

const SHA256_K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
]);

const rotateRight = (value: number, amount: number) => (value >>> amount) | (value << (32 - amount));

/** Pure JavaScript SHA-256. Does not require crypto.subtle or a secure context. */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const bitLength = bytes.length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  const state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const words = new Uint32Array(64);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      words[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const x = words[i - 15];
      const y = words[i - 2];
      const sigma0 = rotateRight(x, 7) ^ rotateRight(x, 18) ^ (x >>> 3);
      const sigma1 = rotateRight(y, 17) ^ rotateRight(y, 19) ^ (y >>> 10);
      words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) >>> 0;
    }

    let a = state[0], b = state[1], c = state[2], d = state[3];
    let e = state[4], f = state[5], g = state[6], h = state[7];

    for (let i = 0; i < 64; i += 1) {
      const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + SHA256_K[i] + words[i]) >>> 0;
      const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    state[0] = (state[0] + a) >>> 0;
    state[1] = (state[1] + b) >>> 0;
    state[2] = (state[2] + c) >>> 0;
    state[3] = (state[3] + d) >>> 0;
    state[4] = (state[4] + e) >>> 0;
    state[5] = (state[5] + f) >>> 0;
    state[6] = (state[6] + g) >>> 0;
    state[7] = (state[7] + h) >>> 0;
  }

  return Array.from(state, (word) => word.toString(16).padStart(8, "0")).join("");
}

export function loadAccounts(): AuthAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is AuthAccount =>
      Boolean(item) &&
      typeof item.id === "string" &&
      typeof item.email === "string" &&
      typeof item.name === "string" &&
      typeof item.passwordHash === "string" &&
      ["super_admin", "support_moderator", "customer"].includes(item.role)
    );
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: AuthAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function createAccountRecord(
  name: string,
  email: string,
  password: string,
  role: Role,
): AuthAccount {
  const saltBytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(saltBytes);
  } else {
    for (let index = 0; index < saltBytes.length; index += 1) saltBytes[index] = Math.floor(Math.random() * 256);
  }
  const passwordSalt = Array.from(saltBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : "acct-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role,
    passwordHash: sha256Hex(passwordSalt + password),
    passwordSalt,
    permissionOverrides: {},
    createdAt: new Date().toISOString(),
  };
}

export function getEffectivePermissions(account: AuthAccount): Record<Permission, boolean> {
  const base = ROLE_DEFINITIONS[account.role].permissions;
  return Object.fromEntries(PERMISSIONS.map((permission) => [
    permission,
    account.permissionOverrides?.[permission] ?? base.includes(permission),
  ])) as Record<Permission, boolean>;
}

export function hasPermission(account: AuthAccount | null, permission: Permission): boolean {
  return Boolean(account && getEffectivePermissions(account)[permission]);
}

export function updateAccountPermission(
  accounts: AuthAccount[],
  accountId: string,
  permission: Permission,
  enabled: boolean,
): AuthAccount[] {
  return accounts.map((account) => account.id === accountId
    ? { ...account, permissionOverrides: { ...account.permissionOverrides, [permission]: enabled } }
    : account);
}

export function saveSession(email: string, remember: boolean): void {
  clearSession();
  const target = remember ? window.localStorage : window.sessionStorage;
  target.setItem(remember ? LOCAL_SESSION_KEY : SESSION_KEY, email.trim().toLowerCase());
}

export function clearSession(): void {
  window.localStorage.removeItem(LOCAL_SESSION_KEY);
  window.sessionStorage.removeItem(SESSION_KEY);
}

export function restoreSession(accounts: AuthAccount[]): AuthAccount | null {
  const email = window.localStorage.getItem(LOCAL_SESSION_KEY)
    ?? window.sessionStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const account = accounts.find((item) => item.email === email);
  if (!account) clearSession();
  return account ?? null;
}
