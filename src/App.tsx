import { useEffect, useState } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Bell, Cable, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3,
  Command, Copy, CreditCard, Cpu, Database, Download, HardDrive,
  Eye, EyeOff, Filter, Headphones, Home, KeyRound,
  Gamepad2, Layers3, LayoutDashboard, LifeBuoy, LockKeyhole, Mail, Menu, MoreHorizontal, Network,
  Plus, RefreshCw, Search, Server, ShieldCheck, Sparkles,
  Ticket, Users, Wallet, X,
} from "lucide-react";
import { tickets } from "./data";
import MinecraftHub from "./MinecraftHub";
import { clearStoredBridgeToken, getBridgeStatus, getStoredBridgeToken, getServerResources, listPterodactylServers, setStoredBridgeToken } from "./services/pterodactyl";
import AdminPanel from "./AdminPanel";
import { clearSession, hasPermission, type AuthAccount } from "./permissions";

type View = "overview" | "minecraft" | "gameServers" | "networks" | "billing" | "support" | "affiliates" | "settings" | "admin";
type Notice = { title: string; message?: string };

const navHosting: { id: View; label: string; icon: typeof Home }[] = [
  { id: "minecraft", label: "Minecraft Hosting", icon: Gamepad2 },
  { id: "gameServers", label: "Minecraft Types", icon: Layers3 },
];

const navManagement: { id: View; label: string; icon: typeof Home }[] = [
  { id: "networks", label: "Ports & Networking", icon: Cable },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "support", label: "Tickets", icon: Ticket },
  { id: "affiliates", label: "Affiliates", icon: Users },
];

function AureoneMark({ large = false }: { large?: boolean }) {
  return <span className={large ? "aureone-mark large" : "aureone-mark"}>
    <img src="/aureon-logo.png" alt="Aureon Cloud" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/aureone-mark.svg"; }} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  </span>;
}

function IconButton({ children, label, onClick }: { children: React.ReactNode; label: string; onClick?: () => void }) {
  return <button className="icon-button" aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

function StatusPill({ status }: { status: string }) {
  const cls = status.toLowerCase().replaceAll(" ", "-");
  return <span className={"status-pill " + cls}><span className="status-dot" />{status}</span>;
}

function MetricCard({ title, value, detail, icon: Icon, change, trend = "up" }: {
  title: string; value: string; detail: string; icon: typeof Cpu; change?: string; trend?: "up" | "down";
}) {
  return (
    <div className="metric-card">
      <div className="metric-top"><span className="metric-label">{title}</span><span className="metric-icon"><Icon size={17} /></span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-foot"><span>{detail}</span>{change && <span className={"metric-change " + trend}>{trend === "up" ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{change}</span>}</div>
    </div>
  );
}

function LoginScreen({
  needsSetup, notice, onLogin, onBootstrap, onNotify,
}: {
  needsSetup: boolean;
  notice: Notice | null;
  onLogin: (email: string, password: string, remember: boolean) => Promise<{ ok: boolean; message?: string }>;
  onBootstrap: (name: string, email: string, password: string, remember: boolean, setupSecret: string) => Promise<{ ok: boolean; message?: string }>;
  onNotify: (title: string, message?: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [setupMode] = useState(needsSetup);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const result = setupMode ? await onBootstrap(name, email, password, remember, setupSecret) : await onLogin(email, password, remember);
    if (!result.ok) {
      const message = result.message ?? "Unable to sign in. Check your details and try again.";
      setError(message);
      onNotify(setupMode ? "Admin setup failed" : "Login failed", message);
    }
  }

  return <div className="login-screen">
    <div className="login-orb orb-one" /><div className="login-orb orb-two" />
    <div className="login-card">
      <div className="login-brand"><AureoneMark large /><strong>Aureon Cloud</strong></div>
      <div className="login-heading"><h1>{setupMode ? "Create Super Admin" : "Welcome Back"}</h1><p>{setupMode ? "Create the first administrator using your one-time VPS setup secret." : "Sign in to your Aureon Cloud account."}</p></div>
      <form onSubmit={submit}>
        {setupMode && <label className="login-field"><span>Full Name</span><Users size={15}/><input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} placeholder="Your name"/></label>}
        {setupMode && <label className="login-field"><span>One-time VPS setup secret</span><KeyRound size={15}/><input type="password" required value={setupSecret} onChange={(event) => setSetupSecret(event.target.value)} placeholder="AUREON_SETUP_SECRET"/></label>}
        <label className="login-field"><span>Email Address</span><Mail size={15}/><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email Address"/></label>
        <label className="login-field password-field"><span>Password</span><LockKeyhole size={15}/><input type={showPassword ? "text" : "password"} autoComplete={setupMode ? "new-password" : "current-password"} required minLength={setupMode ? 12 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={setupMode ? "At least 10 characters" : "Password"}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={15}/> : <Eye size={15}/>}</button></label>
        {error && <div className="login-error" role="alert"><AlertCircle size={15}/><span>{error}</span></div>}
        <div className="login-options"><label><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)}/> Remember me</label>{!setupMode && <button type="button" onClick={() => onNotify("Password reset", "Password recovery must be connected to a trusted authentication service.")}>Forgot password?</button>}</div>
        <button className="login-submit" type="submit">{setupMode ? "Create Admin Account" : "Sign In"} <ArrowUpRight size={15}/></button>
      </form>
      {!setupMode && <>
        <div className="login-separator"><span>or continue with</span></div>
        <div className="login-providers">
          <button type="button" onClick={() => onNotify("Discord login", "Discord OAuth is not connected yet.")}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#7289da" d="M19.7 5.3A18.8 18.8 0 0 0 15 3.8l-.6 1.2a17.4 17.4 0 0 0-4.8 0L9 3.8a18.8 18.8 0 0 0-4.7 1.5C1.4 9.6.6 13.8 1 18a19 19 0 0 0 5.8 3l1.3-2.1-2-1 0-.1a13.5 13.5 0 0 0 11.8 0l-2 1 1.3 2.1a19 19 0 0 0 5.8-3c.5-4.9-.8-9-3.3-12.7ZM8.7 15.6c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>Discord</button>
          <button type="button" onClick={() => onNotify("Google login", "Google OAuth is not connected yet.")}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.8 3-4.4 3-7.3Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A9.5 9.5 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z"/></svg>Google</button>
        </div>
        <p className="login-register">Don't have an account? <button type="button" onClick={() => onNotify("Account creation", "Ask an administrator to create your Customer or Support Moderator account.")}>Contact Admin</button></p>
      </>}
      <div className="login-demo-note"><ShieldCheck size={13}/> Secure server-side account · password hashes never leave the VPS</div>
    </div>
    <div className="login-footer">AUREON CLOUD <span>·</span> ADMIN PORTAL</div>
    {notice && <div className="toast login-toast"><div className="toast-check"><Check size={16}/></div><div><strong>{notice.title}</strong>{notice.message && <span>{notice.message}</span>}</div><button aria-label="Dismiss notification" onClick={() => onNotify("", "")}><X size={15}/></button></div>}
  </div>;
}

export default function App() {
  const [accounts, setAccounts] = useState<AuthAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [query, setQuery] = useState("");
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupConfigured, setSetupConfigured] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" }).then((r) => r.json()),
      fetch("/api/auth/status", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([session, status]) => {
      if (session?.authenticated && session.user) {
        const user = { ...session.user, passwordHash: "", permissionOverrides: {}, createdAt: "" } as AuthAccount;
        setCurrentUser(user); setAccounts([user]);
      }
      setNeedsSetup(Boolean(status?.setupRequired)); setSetupConfigured(Boolean(status?.setupConfigured));
    }).catch(() => toast("Authentication service unavailable", "Start the Aureon API service and refresh this page."))
      .finally(() => setAuthReady(true));
  }, []);

  function toast(title: string, message?: string) {
    if (!title && !message) {
      setNotice(null);
      return;
    }
    setNotice({ title, message });
    window.setTimeout(() => setNotice(null), 3600);
  }

  async function handleLogin(email: string, password: string, _remember: boolean): Promise<{ ok: boolean; message?: string }> {
    try {
      const response = await fetch("/api/auth/login", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const payload = await response.json();
      if (!response.ok) return { ok: false, message: payload.error || "Invalid email or password." };
      const account = { ...payload.user, passwordHash: "", permissionOverrides: {}, createdAt: "" } as AuthAccount;
      setCurrentUser(account); setAccounts([account]); setShowAccountMenu(false); setView("overview");
      toast("Welcome to Aureon Cloud", "Signed in as " + account.name + ".");
      return { ok: true };
    } catch { return { ok: false, message: "Could not reach the authentication service." }; }
  }

  async function handleBootstrap(name: string, email: string, password: string, _remember: boolean, setupSecret: string): Promise<{ ok: boolean; message?: string }> {
    try {
      const response = await fetch("/api/auth/setup", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password, setupSecret }) });
      const payload = await response.json();
      if (!response.ok) return { ok: false, message: payload.error || "Initial setup failed." };
      const account = { ...payload.user, passwordHash: "", permissionOverrides: {}, createdAt: "" } as AuthAccount;
      setCurrentUser(account); setAccounts([account]); setNeedsSetup(false); setView("overview");
      toast("Super Admin created", "The first administrator was created on the server.");
      return { ok: true };
    } catch { return { ok: false, message: "Could not reach the authentication service." }; }
  }

  function handleAccountsChanged(next: AuthAccount[]) {
    setAccounts(next);
    if (currentUser) {
      const refreshed = next.find((account) => account.id === currentUser.id) ?? null;
      setCurrentUser(refreshed);
      if (!refreshed || (view === "admin" && !hasPermission(refreshed, "admin.access"))) setView("overview");
    }
  }

  async function signOut() {
    setShowAccountMenu(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("The server did not confirm logout.");
    } catch {
      toast("Logout service unavailable", "The local panel has been signed out. Restart/check the Aureon API to revoke the server session.");
    } finally {
      clearSession();
      clearStoredBridgeToken();
      setCurrentUser(null);
      setAccounts([]);
      setView("overview");
      setShowAccountMenu(false);
      if (navigator.onLine) toast("Signed out", "Your panel session has been cleared.");
    }
  }

  function go(next: View) {
    if (next === "admin" && !hasPermission(currentUser, "admin.access")) {
      toast("Access denied", "Your account does not have Admin Panel permission.");
      return;
    }
    setView(next);
    setQuery("");
    setShowMobileNav(false);
  }

  if (!authReady) return <div className="login-screen"><div className="login-brand"><AureoneMark large/><strong>Aureon Cloud</strong></div></div>;
  if (!currentUser) return <LoginScreen needsSetup={needsSetup && setupConfigured} notice={notice} onLogin={handleLogin} onBootstrap={handleBootstrap} onNotify={toast} />;

  function renderSidebarItem(item: { id: View; label: string; icon: typeof Home }) {
    const Icon = item.icon;
    const active = view === item.id;
    return <button key={item.id} title={item.label} className={"nav-item " + (active ? "active" : "")} onClick={() => go(item.id)}><Icon size={18} /><span>{item.label}</span>{item.id === "support" && <span className="nav-count">2</span>}</button>;
  }

  return (
    <div className={"app-shell " + (sidebarCollapsed ? "sidebar-collapsed" : "")}>
      <div className="ambient-background" aria-hidden="true"><span className="ambient-orb orb-violet"/><span className="ambient-orb orb-blue"/><span className="ambient-orb orb-purple"/><span className="ambient-grid"/></div>
      {showMobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setShowMobileNav(false)} />}
      <aside className={"sidebar " + (showMobileNav ? "mobile-open" : "") + (sidebarCollapsed ? " collapsed" : "")}>
        <div className="brand-row">
          <AureoneMark />
          <div className="brand-copy"><strong>Aureon Cloud</strong><small>MINECRAFT HOSTING PANEL</small></div>
          <button className="sidebar-collapse" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed((value) => !value)}><ChevronLeft size={16} /></button>
        </div>
        <div className="nav-section"><span className="nav-caption">HOSTING</span><button className={"nav-item " + (view === "overview" ? "active" : "")} title="Dashboard" onClick={() => go("overview")}><LayoutDashboard size={18}/><span>Dashboard</span></button>{navHosting.map(renderSidebarItem)}</div>
        <div className="nav-section admin-nav"><span className="nav-caption">MANAGEMENT</span>{navManagement.map(renderSidebarItem)}</div>
        {hasPermission(currentUser, "admin.access") && <div className="nav-section admin-nav"><span className="nav-caption">ADMINISTRATION</span><button className={"nav-item " + (view === "admin" ? "active" : "")} title="Admin Panel" onClick={() => go("admin")}><ShieldCheck size={18}/><span>Admin Panel</span></button></div>}
        <div className="sidebar-spacer" />
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-left"><button className="sidebar-toggle" title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"} aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"} onClick={() => setSidebarCollapsed((value) => !value)}><Menu size={18}/></button><button className="mobile-menu" aria-label="Open navigation" onClick={() => setShowMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb-muted">Workspace</span><ChevronRight size={14} /><strong>{view === "overview" ? "Dashboard" : view === "minecraft" ? "Minecraft Hosting" : view === "gameServers" ? "Minecraft Types" : view === "networks" ? "Ports & Networking" : view === "admin" ? "Admin Panel" : view.charAt(0).toUpperCase() + view.slice(1)}</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Minecraft servers, nodes, tickets..." /><kbd><Command size={10} /> K</kbd></label>
            <span className="topbar-divider" />
            <IconButton label="Help" onClick={() => go("support")}><CircleHelp size={18} /></IconButton>
            <IconButton label="Notifications" onClick={() => toast("You're all caught up", "There are no unread notifications.")}><Bell size={18} /><i className="notification-dot" /></IconButton>
            <div className="top-account-wrap"><button className="top-account" onClick={() => setShowAccountMenu((open) => !open)} aria-expanded={showAccountMenu}><div className="top-profile">{currentUser.name.split(/\s+/).map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div><span><strong>{currentUser.name}</strong><small>{hasPermission(currentUser, "admin.access") ? "Admin" : "Customer"}</small></span><ChevronDown size={13}/></button>{showAccountMenu && <div className="account-menu"><span>ACCOUNT</span>{hasPermission(currentUser, "admin.access") && <button onClick={() => {setShowAccountMenu(false);go("admin");}}>Admin Panel</button>}<button onClick={() => {setShowAccountMenu(false);go("settings");}}>Settings</button><button type="button" className="account-signout" onClick={() => void signOut()}><span>Sign out</span><span aria-hidden="true">↗</span></button></div>}</div>
          </div>
        </header>

        <div className="content-area">
          {view === "overview" && <Overview onNavigate={go} canUseLiveBridge={hasPermission(currentUser, "admin.access")} />}
          {view === "minecraft" && <MinecraftHub onToast={toast} canUseLiveBridge={hasPermission(currentUser, "admin.access")} />}
          {view === "admin" && hasPermission(currentUser, "admin.access") && <AdminPanel currentUser={currentUser} accounts={accounts} onAccountsChanged={handleAccountsChanged} onToast={toast} />}
          {view === "gameServers" && <GameServersPage onOpen={() => go("minecraft")} />}
          {view === "affiliates" && <AffiliatesPage onToast={toast} />}
          {view === "networks" && <NetworksPage onToast={toast} />}
          {view === "billing" && <BillingPage onToast={toast} />}
          {view === "support" && <SupportPage onToast={toast} />}
          {view === "settings" && <SettingsPage onToast={toast} canManageIntegration={hasPermission(currentUser, "admin.access")} />}
          <footer className="footer"><span>© 2026 Aureon Cloud · Minecraft Hosting</span><span><i className="footer-status" /> Game hosting services <span className="footer-sep">·</span> Panel v0.2.0</span></footer>
        </div>
      </main>

      {notice && <div className="toast"><div className="toast-check"><Check size={16} /></div><div><strong>{notice.title}</strong>{notice.message && <span>{notice.message}</span>}</div><button aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={15} /></button></div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

type DashboardServer = {
  identifier: string;
  name: string;
  software: string;
  node: string;
  address: string;
  port: number | null;
  status: string;
  cpu: number | null;
  memoryUsedGb: number | null;
  memoryLimitGb: number | null;
  memoryPercent: number | null;
  diskUsedGb: number | null;
  diskLimitGb: number | null;
  diskPercent: number | null;
};

function Overview({ onNavigate, canUseLiveBridge }: { onNavigate: (view: View) => void; canUseLiveBridge: boolean }) {
  const [servers, setServers] = useState<DashboardServer[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function refresh() {
      if (!canUseLiveBridge) {
        setConnected(false);
        setLoading(false);
        setError("Connect the Pterodactyl bridge as an administrator to load live server data.");
        return;
      }
      try {
        const source = await listPterodactylServers();
        const data = await Promise.all(source.map(async (server) => {
          try {
            const resources = await getServerResources(server.identifier);
            const memoryLimit = resources.memoryLimitBytes || server.memoryLimitMb * 1024 * 1024;
            const diskLimit = resources.diskLimitBytes || server.diskLimitMb * 1024 * 1024;
            return {
              identifier: server.identifier,
              name: server.name,
              software: server.software,
              node: server.node,
              address: server.address,
              port: server.port,
              status: server.suspended ? "Suspended" : server.installing ? "Installing" : resources.state === "running" ? "Running" : resources.state,
              cpu: Number.isFinite(resources.cpuPercent) ? resources.cpuPercent : null,
              memoryUsedGb: resources.memoryBytes / (1024 ** 3),
              memoryLimitGb: memoryLimit > 0 ? memoryLimit / (1024 ** 3) : null,
              memoryPercent: memoryLimit > 0 ? Math.min(100, resources.memoryBytes / memoryLimit * 100) : null,
              diskUsedGb: resources.diskBytes / (1024 ** 3),
              diskLimitGb: diskLimit > 0 ? diskLimit / (1024 ** 3) : null,
              diskPercent: diskLimit > 0 ? Math.min(100, resources.diskBytes / diskLimit * 100) : null,
            } satisfies DashboardServer;
          } catch {
            return {
              identifier: server.identifier,
              name: server.name,
              software: server.software,
              node: server.node,
              address: server.address,
              port: server.port,
              status: server.status || "Unknown",
              cpu: null,
              memoryUsedGb: null,
              memoryLimitGb: server.memoryLimitMb > 0 ? server.memoryLimitMb / 1024 : null,
              memoryPercent: null,
              diskUsedGb: null,
              diskLimitGb: server.diskLimitMb > 0 ? server.diskLimitMb / 1024 : null,
              diskPercent: null,
            } satisfies DashboardServer;
          }
        }));
        if (!active) return;
        setServers(data);
        setConnected(true);
        setError("");
        setUpdatedAt(Date.now());
      } catch (cause) {
        if (!active) return;
        setConnected(false);
        setServers([]);
        setError(cause instanceof Error ? cause.message : "Pterodactyl connection failed.");
      } finally {
        if (active) setLoading(false);
      }
    }

    setLoading(true);
    void refresh();
    const interval = window.setInterval(() => void refresh(), 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [canUseLiveBridge, refreshTick]);

  const running = servers.filter((server) => server.status.toLowerCase() === "running").length;
  const cpuValues = servers.map((server) => server.cpu).filter((value): value is number => value !== null);
  const avgCpu = cpuValues.length ? cpuValues.reduce((sum, value) => sum + value, 0) / cpuValues.length : null;
  const memoryUsed = servers.reduce((sum, server) => sum + (server.memoryUsedGb ?? 0), 0);
  const memoryLimit = servers.reduce((sum, server) => sum + (server.memoryLimitGb ?? 0), 0);
  const diskUsed = servers.reduce((sum, server) => sum + (server.diskUsedGb ?? 0), 0);
  const diskLimit = servers.reduce((sum, server) => sum + (server.diskLimitGb ?? 0), 0);
  const memoryPercent = memoryLimit > 0 ? memoryUsed / memoryLimit * 100 : null;
  const diskPercent = diskLimit > 0 ? diskUsed / diskLimit * 100 : null;
  const fmt = (value: number | null, suffix = "") => value === null || !Number.isFinite(value) ? "—" : value.toFixed(1) + suffix;

  return <>
    <PageHeading eyebrow="AUREON CLOUD / MINECRAFT HOSTING" title="Minecraft Overview" description="Live inventory and resource usage from your Pterodactyl account." action={<button className="button button-primary" onClick={() => onNavigate("minecraft")}><Plus size={15}/> Manage Minecraft Servers</button>} />
    <div className="dashboard-live-strip">
      <span className={connected ? "dashboard-live-dot connected" : "dashboard-live-dot"} />
      <strong>{connected ? "Pterodactyl connected" : loading ? "Connecting…" : "Live data unavailable"}</strong>
      <small>{connected && updatedAt ? "Last updated " + new Date(updatedAt).toLocaleTimeString() + " · refreshes every 10 seconds" : error || "Configure the Pterodactyl bridge in Settings."}</small>
      <button onClick={() => setRefreshTick((value) => value + 1)} disabled={loading}><RefreshCw size={13}/> Refresh</button>
    </div>
    <div className="metric-grid">
      <MetricCard title="Running Servers" value={connected ? running + " / " + servers.length : "—"} detail="Current Pterodactyl state" icon={Gamepad2} />
      <MetricCard title="Average CPU" value={connected ? fmt(avgCpu, "%") : "—"} detail="Wings resource telemetry" icon={Cpu} />
      <MetricCard title="RAM Usage" value={connected && memoryLimit ? memoryUsed.toFixed(2) + " / " + memoryLimit.toFixed(1) + " GB" : "—"} detail={connected ? fmt(memoryPercent, "%") + " allocated" : "Awaiting live metrics"} icon={Database} />
      <MetricCard title="Disk Usage" value={connected && diskLimit ? diskUsed.toFixed(2) + " / " + diskLimit.toFixed(1) + " GB" : "—"} detail={connected ? fmt(diskPercent, "%") + " allocated" : "Awaiting live metrics"} icon={HardDrive} />
    </div>
    <div className="dashboard-grid reference-dashboard-grid">
      <section className="panel chart-panel">
        <div className="panel-heading"><div><h2>Current Resource Snapshot</h2><p>Aggregated usage across servers visible to this Pterodactyl account</p></div><span className={connected ? "health-tag" : "health-tag warning"}><i/>{connected ? "Live" : "Offline"}</span></div>
        <div className="dashboard-live-bars">
          <div><span>CPU <strong>{fmt(avgCpu, "%")}</strong></span><i><b style={{width: Math.max(0, Math.min(100, avgCpu ?? 0)) + "%"}}/></i></div>
          <div><span>RAM <strong>{fmt(memoryPercent, "%")}</strong></span><i><b style={{width: Math.max(0, Math.min(100, memoryPercent ?? 0)) + "%"}}/></i></div>
          <div><span>Disk <strong>{fmt(diskPercent, "%")}</strong></span><i><b style={{width: Math.max(0, Math.min(100, diskPercent ?? 0)) + "%"}}/></i></div>
        </div>
        {!connected && <p className="dashboard-empty-hint">{error || "Configure the Pterodactyl connection in Settings to see real metrics."}</p>}
        <div className="dashboard-chart-foot"><span><i className="legend-dot cpu"/> CPU</span><span><i className="legend-dot ram"/> RAM</span><span><i className="legend-dot disk"/> Disk</span><small>Snapshot data · 10-second refresh</small></div>
      </section>
      <section className="panel dashboard-services">
        <div className="panel-heading"><div><h2>Your Minecraft Servers</h2><p>Live server inventory from Pterodactyl</p></div><button className="text-link" onClick={() => onNavigate("minecraft")}>View All <ArrowUpRight size={14}/></button></div>
        {servers.slice(0, 5).map((server) => <button className="dashboard-server-row" key={server.identifier} onClick={() => onNavigate("minecraft")}><span className="dashboard-service-icon game"><Gamepad2 size={19}/></span><span className="dashboard-service-copy"><strong>{server.name}</strong><small>{server.software} · {server.node}</small></span><StatusPill status={server.status}/><span className="dashboard-service-extra">{server.address || "No allocation"}</span><ChevronRight size={15}/></button>)}
        {!servers.length && <div className="dashboard-empty-state">{loading ? "Loading servers…" : connected ? "No servers were returned for this account." : "Connect Pterodactyl to load your servers."}</div>}
        <div className="dashboard-service-foot"><span><i/> {connected ? running + " running" : "Not connected"}</span><button onClick={() => onNavigate("minecraft")}>Open server manager <ArrowUpRight size={13}/></button></div>
      </section>
    </div>
    <p className="dashboard-data-note"><ShieldCheck size={13}/> Player count and TPS are not reported by the standard Pterodactyl resource endpoint; those fields stay blank until a Minecraft query/status provider is connected.</p>
  </>;
}

function NetworksPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  const allocations = [
    { server: "Thunder SMP", address: "play.thunderclouds.bond", port: "25565", protocol: "TCP", node: "mum-node-01", status: "Active" },
    { server: "Draconic SMP", address: "draconic.aureon.cloud", port: "25566", protocol: "TCP", node: "mum-node-01", status: "Active" },
    { server: "Lobby", address: "lobby.aureon.cloud", port: "25577", protocol: "TCP", node: "del-node-02", status: "Reserved" },
  ];
  return <>
    <PageHeading eyebrow="MINECRAFT HOSTING / NETWORK" title="Ports & Networking" description="Manage Minecraft server addresses and allocated game ports." action={<button className="button button-primary" onClick={() => onToast("Port request submitted", "New allocations will be connected to the Minecraft node networking API.")}><Plus size={15}/> Allocate Port</button>} />
    <div className="metric-grid three-metrics">
      <MetricCard title="Allocated Game Ports" value="3" detail="Across Minecraft services" icon={Cable}/>
      <MetricCard title="TCP Listeners" value="3" detail="Java and proxy endpoints" icon={Network}/>
      <MetricCard title="Minecraft Nodes" value="2" detail="Sample node inventory" icon={Server}/>
    </div>
    <section className="panel full-panel">
      <div className="panel-heading"><div><h2>Minecraft port allocations</h2><p>Game server hostnames, ports and node assignments</p></div><button className="button button-ghost button-small" onClick={() => onToast("Port list refreshed", "The live allocation API is not connected yet.")}><RefreshCw size={14}/> Refresh</button></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>SERVER</th><th>ADDRESS</th><th>PORT</th><th>PROTOCOL</th><th>NODE</th><th>STATUS</th><th/></tr></thead><tbody>
        {allocations.map((item) => <tr key={item.server}><td className="strong-cell">{item.server}</td><td className="mono">{item.address}</td><td className="mono">{item.port}</td><td>{item.protocol}</td><td>{item.node}</td><td><StatusPill status={item.status}/></td><td><IconButton label="Port actions" onClick={() => onToast("Port actions", item.server + " · Connect the node networking API to edit allocations.")}><MoreHorizontal size={16}/></IconButton></td></tr>)}
      </tbody></table></div>
    </section>
    <section className="panel ports-panel"><div className="panel-heading"><div><h2>Connection guidance</h2><p>Share these endpoints with your players.</p></div></div><div className="port-row"><div className="port-icon"><Gamepad2 size={17}/></div><div><strong>Java Edition</strong><small>TCP · default Minecraft Java connection</small></div><StatusPill status="Supported"/><span className="mono">25565</span></div><div className="port-row"><div className="port-icon"><Network size={17}/></div><div><strong>Bedrock cross-play</strong><small>UDP · enable through a configured Geyser listener</small></div><StatusPill status="Optional"/><span className="mono">19132</span></div></section>
  </>;
}

function BillingPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  const [tab, setTab] = useState("Invoices");
  const rows = [
    { id:"INV-7842", description:"Minecraft Server (Pro)", amount:"₹399.00", status:"Paid", date:"27 Nov 2026" },
    { id:"INV-7691", description:"Minecraft Network (Pro)", amount:"₹1,299.00", status:"Paid", date:"20 Nov 2026" },
    { id:"INV-7520", description:"Additional Minecraft Ports", amount:"₹149.00", status:"Paid", date:"12 Nov 2026" },
  ];
  return <>
    <PageHeading eyebrow="MANAGEMENT / BILLING" title="Billing" description="Manage your plans, invoices, wallet and payments." action={<button className="button button-primary" onClick={() => onToast("Add funds", "Payment gateway integration is required before wallet top-ups can be processed.")}><Plus size={15}/> Add Funds</button>} />
    <div className="billing-summary-grid">
      <section className="billing-summary-card"><span>Wallet Balance</span><strong>₹2,450.00</strong><small>Sample account balance</small></section>
      <section className="billing-summary-card"><span>Next Renewal</span><strong>27 Dec 2026</strong><small>Upcoming subscription date</small></section>
      <section className="billing-summary-card"><span>Active Plan</span><strong>Pro</strong><small>Minecraft hosting subscription</small></section>
    </div>
    <section className="panel full-panel reference-billing-panel">
      <div className="billing-tabs">{["Invoices","Transactions","Subscriptions"].map((item) => <button key={item} className={tab===item?"active":""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {tab==="Invoices" && <div className="table-scroll"><table className="data-table"><thead><tr><th>INVOICE #</th><th>DESCRIPTION</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th><th/></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td className="strong-cell">{row.id}</td><td>{row.description}</td><td className="strong-cell">{row.amount}</td><td><StatusPill status={row.status}/></td><td>{row.date}</td><td><IconButton label="Download invoice" onClick={() => onToast("Invoice PDF unavailable", "Invoice generation will be enabled by the billing API.")}><Download size={15}/></IconButton></td></tr>)}</tbody></table></div>}
      {tab==="Transactions" && <div className="billing-empty"><CreditCard size={22}/><strong>Recent transactions</strong><span>Transaction history will appear here after payment integration.</span></div>}
      {tab==="Subscriptions" && <div className="billing-empty"><ShieldCheck size={22}/><strong>Active subscriptions</strong><span>Pro plan · renews December 27, 2026 · ₹1,698/month (sample).</span></div>}
      <div className="billing-demo-foot"><AlertCircle size={13}/> Sample billing values only. No real wallet or payment is connected.</div>
    </section>
  </>;
}

function SupportPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="HELP CENTRE" title="Support" description="Get help from our cloud specialists and follow your requests." action={<button className="button button-primary" onClick={() => onToast("New ticket", "Ticket creation will connect to the support service.")}><Plus size={15} /> Create ticket</button>} /><div className="support-banner"><div className="support-banner-icon"><Headphones size={25} /></div><div><strong>We're here when you need us.</strong><p>Our support team can help with infrastructure, networking and billing questions.</p></div><div className="support-availability"><i /> Average response <strong>under 2 hours</strong></div></div><div className="metric-grid three-metrics"><MetricCard title="Open tickets" value="2" detail="1 awaiting your reply" icon={Ticket} /><MetricCard title="Average response" value="1h 42m" detail="Last 30 days" icon={Clock3} /><MetricCard title="Resolved this month" value="12" detail="Great progress" icon={Check} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Your support tickets</h2><p>Recent conversations with our team</p></div><button className="button button-ghost button-small" onClick={() => onToast("Ticket filters", "All ticket statuses are currently displayed.")}><Filter size={14} /> Filter</button></div><div className="ticket-list">{tickets.map((ticket) => <div className="ticket-row" key={ticket.id}><div className="ticket-icon"><LifeBuoy size={18} /></div><div className="ticket-main"><strong>{ticket.title}</strong><span>{ticket.id} <i /> {ticket.category} <i /> Updated {ticket.updated}</span></div><span className="priority-label">{ticket.priority}</span><StatusPill status={ticket.status} /><ChevronRight size={16} className="row-arrow" /></div>)}</div></section></>;
}

function GameServersPage({ onOpen }: { onOpen: () => void }) {
  const games = [
    { title:"Minecraft Java", detail:"Paper, Purpur, Vanilla, Fabric and Forge", icon:Gamepad2, status:"Available", description:"High-performance Java hosting with plugin and mod support." },
    { title:"Velocity Proxy", detail:"Connect multiple Minecraft servers", icon:Network, status:"Available", description:"Build a network with a central lobby and multiple backend servers." },
    { title:"Modded Minecraft", detail:"Forge and Fabric modpacks", icon:Layers3, status:"Available", description:"Run modded worlds with configurable RAM and storage." },
  ];
  return <>
    <PageHeading eyebrow="MINECRAFT HOSTING / SERVER TYPES" title="Minecraft Server Types" description="Choose Java, proxy or modded Minecraft configurations for your community." action={<button className="button button-primary" onClick={onOpen}><Plus size={15}/> Create Minecraft Server</button>}/>
    <div className="game-catalog-grid">{games.map((game) => { const Icon=game.icon; return <section className="panel game-catalog-card" key={game.title}><div className="game-catalog-icon"><Icon size={22}/></div><StatusPill status={game.status}/><h2>{game.title}</h2><p>{game.description}</p><small>{game.detail}</small><button className="button button-primary" onClick={onOpen}>Open manager <ArrowUpRight size={14}/></button></section>; })}</div>
    <div className="game-catalog-note"><Sparkles size={15}/> More game runtimes can be added after the deployment agent supports their server templates.</div>
  </>;
}

function AffiliatesPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <>
    <PageHeading eyebrow="MANAGEMENT / AFFILIATES" title="Affiliate Program" description="Share Aureon Cloud and track your referral activity." action={<button className="button button-primary" onClick={() => onToast("Affiliate link copied", "Referral tracking is a frontend demo and is not active yet.")}><Copy size={14}/> Copy referral link</button>}/>
    <div className="affiliate-hero"><div><span className="eyebrow">YOUR REFERRAL CODE</span><strong>AUREON-RISHAV</strong><p>Invite friends and earn account credits when they join.</p></div><div className="affiliate-glyph"><Users size={58}/></div></div>
    <div className="metric-grid three-metrics"><MetricCard title="Referral clicks" value="128" detail="Sample tracking data" icon={Activity}/><MetricCard title="Signups" value="14" detail="Referred customers" icon={Users}/><MetricCard title="Earned credits" value="₹1,250" detail="Demo balance" icon={Wallet}/></div>
    <section className="panel affiliate-panel"><div className="panel-heading"><div><h2>How referrals work</h2><p>Simple steps to share Aureon Cloud</p></div></div><div className="affiliate-steps"><div><b>01</b><strong>Share your link</strong><span>Send your referral link to friends.</span></div><div><b>02</b><strong>They get started</strong><span>They sign up and order a hosting service.</span></div><div><b>03</b><strong>Earn credits</strong><span>Eligible referrals add credits to your account.</span></div></div><p className="billing-demo-foot"><AlertCircle size={13}/> Affiliate tracking and credit payouts are not connected to a backend.</p></section>
  </>;
}

function SettingsPage({ onToast, canManageIntegration }: { onToast: (title: string, message?: string) => void; canManageIntegration: boolean }) {
  const [bridgeToken, setBridgeTokenInput] = useState(() => getStoredBridgeToken());
  const [bridgeState, setBridgeState] = useState("Not checked");
  const [bridgeDetail, setBridgeDetail] = useState("Enter the bridge token configured on the Aureon API service.");
  const [bridgeBusy, setBridgeBusy] = useState(false);

  async function checkIntegration() {
    setBridgeBusy(true);
    try {
      const status = await getBridgeStatus();
      if (!status.pterodactylConfigured || !status.bridgeTokenConfigured) {
        setBridgeState("Server setup incomplete");
        setBridgeDetail("Set PTERODACTYL_URL, PTERODACTYL_CLIENT_API_KEY and AUREON_BRIDGE_TOKEN in the VPS .env file.");
        return;
      }
      if (!getStoredBridgeToken()) {
        setBridgeState("Token required");
        setBridgeDetail("Paste the AUREON_BRIDGE_TOKEN value from the VPS environment below.");
        return;
      }
      const servers = await listPterodactylServers();
      setBridgeState("Connected");
      setBridgeDetail(servers.length + " servers visible to the configured Pterodactyl account.");
    } catch (error) {
      setBridgeState("Connection failed");
      setBridgeDetail(error instanceof Error ? error.message : "Unable to connect to Pterodactyl.");
    } finally {
      setBridgeBusy(false);
    }
  }

  useEffect(() => {
    if (canManageIntegration) void checkIntegration();
  }, [canManageIntegration]);

  function saveIntegration() {
    setStoredBridgeToken(bridgeToken);
    onToast("Bridge token saved", "Stored for this browser session only.");
    void checkIntegration();
  }

  function clearIntegration() {
    setStoredBridgeToken("");
    setBridgeTokenInput("");
    setBridgeState("Token removed");
    setBridgeDetail("The browser no longer has the Aureon bridge token.");
    onToast("Bridge token cleared", "This browser session can no longer read live server data.");
  }

  return <>
    <PageHeading eyebrow="PREFERENCES" title="Settings" description="Manage your workspace preferences and account security." />
    <div className="settings-layout"><section className="panel settings-panel"><div className="panel-heading"><div><h2>Workspace profile</h2><p>Basic workspace information</p></div></div><div className="settings-field"><label>Workspace name</label><input defaultValue="Aureon Cloud" /></div><div className="settings-field"><label>Primary contact</label><input defaultValue="Rishav Yadav" /></div><div className="settings-field"><label>Contact email</label><input defaultValue="rishav@example.com" /></div><button className="button button-primary" onClick={() => onToast("Settings saved", "Changes are local to this prototype.")}>Save changes <Check size={15} /></button></section><section className="panel settings-panel"><div className="panel-heading"><div><h2>Security</h2><p>Protect your Aureon Cloud account</p></div></div><div className="setting-row"><div className="setting-icon"><KeyRound size={17} /></div><div><strong>Two-factor authentication</strong><small>Add another layer of account protection</small></div><StatusPill status="Not enabled" /></div><div className="setting-row"><div className="setting-icon"><ShieldCheck size={17} /></div><div><strong>Active sessions</strong><small>Review devices signed into your account</small></div><button className="text-link" onClick={() => onToast("Session manager", "Session management will be connected to authentication.")}>Manage <ArrowUpRight size={13} /></button></div><div className="setting-row"><div className="setting-icon"><Bell size={17} /></div><div><strong>Notifications</strong><small>Billing, Minecraft server and security alerts</small></div><button className="text-link" onClick={() => onToast("Notification preferences", "Notification preferences are coming soon.")}>Configure <ArrowUpRight size={13} /></button></div></section>
    {canManageIntegration && <section className="panel settings-panel integration-settings"><div className="panel-heading"><div><h2>Pterodactyl Integration</h2><p>Connect the server-side bridge to your Pterodactyl Panel and Wings nodes.</p></div><span className={"integration-state " + (bridgeState === "Connected" ? "connected" : "")}><i/>{bridgeState}</span></div><div className="integration-explainer"><strong>API keys stay on your VPS.</strong> Add the Panel URL and Client API key to the server-side <code>.env</code>. Only the separate Aureon bridge token is entered here; it is stored in this browser session, not in the Vite bundle.</div><label className="settings-field"><span>Aureon Bridge Token</span><input type="password" autoComplete="off" value={bridgeToken} onChange={(event) => setBridgeTokenInput(event.target.value)} placeholder="Paste AUREON_BRIDGE_TOKEN from your VPS .env"/></label><p className="integration-detail">{bridgeDetail}</p><div className="integration-actions"><button className="button button-primary" onClick={saveIntegration} disabled={!bridgeToken.trim()}>Save & Connect</button><button className="button button-ghost" onClick={() => void checkIntegration()} disabled={bridgeBusy}><RefreshCw size={14}/> {bridgeBusy ? "Checking…" : "Check connection"}</button><button className="button button-ghost" onClick={clearIntegration}>Clear token</button></div><small className="integration-warning">This browser-local role system is still a prototype. Do not expose the shared bridge token to customer accounts; use server-side authentication and per-user Pterodactyl credentials before launching a multi-customer service.</small></section>}
    </div>
  </>;
}

