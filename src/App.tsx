import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Bell, Cable, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3,
  Command, Copy, CreditCard, Cpu, Database, Download,
  Eye, EyeOff, Filter, Gauge, Globe2, HardDrive, Headphones, Home, KeyRound,
  Gamepad2, Layers3, LayoutDashboard, LifeBuoy, LockKeyhole, Mail, Menu, MoreHorizontal, Network,
  Play, Plus, Power, RefreshCw, Search, Server, ShieldCheck, Sparkles,
  TerminalSquare, Ticket, TrendingUp, Users, Wallet, X, Zap,
} from "lucide-react";
import { initialInstances, nodes, tickets, type Instance, type InstanceStatus } from "./data";
import MinecraftHub from "./MinecraftHub";
import AdminPanel from "./AdminPanel";
import { clearSession, createAccountRecord, hasPermission, loadAccounts, restoreSession, saveAccounts, saveSession, sha256Hex, type AuthAccount } from "./permissions";

type View = "overview" | "instances" | "minecraft" | "gameServers" | "networks" | "billing" | "support" | "affiliates" | "nodes" | "customers" | "settings" | "instance" | "admin";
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

function AureonMark({ large = false }: { large?: boolean }) {
  return <span className={large ? "aureone-mark large" : "aureone-mark"}>
    <img src="/aureon-logo.png" alt="Aureon Cloud" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  </span>;
}

function IconButton({ children, label, onClick }: { children: React.ReactNode; label: string; onClick?: () => void }) {
  return <button className="icon-button" aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

function StatusPill({ status }: { status: string }) {
  const cls = status.toLowerCase().replaceAll(" ", "-");
  return <span className={"status-pill " + cls}><span className="status-dot" />{status}</span>;
}

function UsageBar({ value, color = "blue" }: { value: number; color?: "blue" | "green" | "orange" }) {
  return <div className={"usage-track " + color}><span style={{ width: value + "%" }} /></div>;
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

function AreaChart() {
  return (
    <div className="chart-wrap">
      <div className="chart-grid">
        <div className="chart-y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
        <div className="chart-area">
          <div className="chart-lines"><i /><i /><i /><i /><i /></div>
          <svg className="area-svg" viewBox="0 0 720 220" preserveAspectRatio="none" role="img" aria-label="CPU, RAM and disk utilization sample trend">
            <defs>
              <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9d65ef" stopOpacity=".28" /><stop offset="100%" stopColor="#9d65ef" stopOpacity="0" /></linearGradient>
            </defs>
            <path d="M0 155 C35 142 50 135 82 145 S130 113 160 125 S205 95 240 109 S286 134 320 108 S370 80 405 98 S455 132 490 94 S540 62 575 83 S625 113 660 70 S690 53 720 50 L720 220 L0 220 Z" fill="url(#areaFill)" />
            <path d="M0 155 C35 142 50 135 82 145 S130 113 160 125 S205 95 240 109 S286 134 320 108 S370 80 405 98 S455 132 490 94 S540 62 575 83 S625 113 660 70 S690 53 720 50" fill="none" stroke="#a55cff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <path d="M0 130 C34 121 55 144 88 135 S135 154 168 134 S216 108 250 126 S300 146 335 125 S385 101 420 118 S470 139 505 117 S555 85 590 104 S645 128 680 93 S700 84 720 77" fill="none" stroke="#4285f4" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <path d="M0 176 C32 167 62 161 96 172 S148 158 180 167 S232 150 268 160 S315 181 350 163 S400 143 435 155 S485 178 520 154 S570 132 605 146 S660 166 690 134 S705 129 720 120" fill="none" stroke="#7953db" strokeWidth="2" vectorEffect="non-scaling-stroke" opacity=".95" />
          </svg>
          <div className="chart-x-labels"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>Now</span></div>
        </div>
      </div>
      <div className="chart-legend"><span><i className="legend-dot cpu" />CPU (32%)</span><span><i className="legend-dot ram" />RAM (56%)</span><span><i className="legend-dot disk" />Disk (37%)</span></div>
    </div>
  );
}
function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal">
        <div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><IconButton label="Close dialog" onClick={onClose}><X size={18} /></IconButton></div>
        {children}
      </section>
    </div>
  );
}


function LoginScreen({
  needsSetup, notice, onLogin, onBootstrap, onNotify,
}: {
  needsSetup: boolean;
  notice: Notice | null;
  onLogin: (email: string, password: string, remember: boolean) => { ok: boolean; message?: string };
  onBootstrap: (name: string, email: string, password: string, remember: boolean) => { ok: boolean; message?: string };
  onNotify: (title: string, message?: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [setupMode] = useState(needsSetup);
  const [error, setError] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const result = setupMode ? onBootstrap(name, email, password, remember) : onLogin(email, password, remember);
    if (!result.ok) {
      const message = result.message ?? "Unable to sign in. Check your details and try again.";
      setError(message);
      onNotify(setupMode ? "Admin setup failed" : "Login failed", message);
    }
  }

  return <div className="login-screen">
    <div className="login-orb orb-one" /><div className="login-orb orb-two" />
    <div className="login-card">
      <div className="login-brand"><AureonMark large /><strong>Aureon Cloud</strong></div>
      <div className="login-heading"><h1>{setupMode ? "Create Super Admin" : "Welcome Back"}</h1><p>{setupMode ? "Set up the first administrator for this browser." : "Sign in to your Aureon Cloud account."}</p></div>
      <form onSubmit={submit}>
        {setupMode && <label className="login-field"><span>Full Name</span><Users size={15}/><input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} placeholder="Your name"/></label>}
        <label className="login-field"><span>Email Address</span><Mail size={15}/><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email Address"/></label>
        <label className="login-field password-field"><span>Password</span><LockKeyhole size={15}/><input type={showPassword ? "text" : "password"} autoComplete={setupMode ? "new-password" : "current-password"} required minLength={setupMode ? 10 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={setupMode ? "At least 10 characters" : "Password"}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={15}/> : <Eye size={15}/>}</button></label>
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
      <div className="login-demo-note"><ShieldCheck size={13}/> Local prototype · credentials are stored in this browser only</div>
    </div>
    <div className="login-footer">AUREON CLOUD <span>·</span> ADMIN PORTAL</div>
    {notice && <div className="toast login-toast"><div className="toast-check"><Check size={16}/></div><div><strong>{notice.title}</strong>{notice.message && <span>{notice.message}</span>}</div><button aria-label="Dismiss notification" onClick={() => onNotify("", "")}><X size={15}/></button></div>}
  </div>;
}

export default function App() {
  const [accounts, setAccounts] = useState<AuthAccount[]>(() => loadAccounts());
  const [currentUser, setCurrentUser] = useState<AuthAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [instances, setInstances] = useState<Instance[]>(initialInstances);
  const [selectedId, setSelectedId] = useState("ac-vm-2048");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [showCreate, setShowCreate] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [newName, setNewName] = useState("");
  const [newPlan, setNewPlan] = useState("Compute S");
  const [newRegion, setNewRegion] = useState("Mumbai, IN");

  const selected = instances.find((instance) => instance.id === selectedId) ?? instances[0];
  const filteredInstances = useMemo(() => instances.filter((instance) => {
    const matchesQuery = [instance.name, instance.id, instance.ipv4, instance.hostname].some((item) => item.toLowerCase().includes(query.toLowerCase()));
    const matchesStatus = statusFilter === "All statuses" || instance.status === statusFilter;
    return matchesQuery && matchesStatus;
  }), [instances, query, statusFilter]);

  useEffect(() => {
    setCurrentUser(restoreSession(accounts));
    setAuthReady(true);
  }, []);

  function toast(title: string, message?: string) {
    if (!title && !message) {
      setNotice(null);
      return;
    }
    setNotice({ title, message });
    window.setTimeout(() => setNotice(null), 3600);
  }

  function handleLogin(email: string, password: string, remember: boolean): { ok: boolean; message?: string } {
    const account = accounts.find((item) => item.email === email.trim().toLowerCase());
    if (!account || sha256Hex((account.passwordSalt ?? "") + password) !== account.passwordHash) {
      return { ok: false, message: "Invalid email address or password." };
    }
    saveSession(account.email, remember);
    setCurrentUser(account);
    setShowAccountMenu(false);
    setView("overview");
    toast("Welcome to Aureon Cloud", "Signed in as " + account.name + ".");
    return { ok: true };
  }

  function handleBootstrap(name: string, email: string, password: string, remember: boolean): { ok: boolean; message?: string } {
    if (accounts.length > 0) return { ok: false, message: "An account already exists. Sign in instead." };
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email.trim()) || password.length < 10) {
      return { ok: false, message: "Enter your name, a valid email and a password of at least 10 characters." };
    }
    const account = createAccountRecord(name, email, password, "super_admin");
    const next = [account];
    saveAccounts(next);
    setAccounts(next);
    saveSession(account.email, remember);
    setCurrentUser(account);
    setView("overview");
    toast("Super Admin created", "Your first Aureon Cloud administrator is ready.");
    return { ok: true };
  }

  function handleAccountsChanged(next: AuthAccount[]) {
    setAccounts(next);
    if (currentUser) {
      const refreshed = next.find((account) => account.id === currentUser.id) ?? null;
      setCurrentUser(refreshed);
      if (!refreshed || (view === "admin" && !hasPermission(refreshed, "admin.access"))) setView("overview");
    }
  }

  function signOut() {
    clearSession();
    setCurrentUser(null);
    setShowAccountMenu(false);
    setView("overview");
    toast("Signed out", "Your browser session has been cleared.");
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

  function openInstance(instance: Instance) {
    setSelectedId(instance.id);
    go("instance");
  }

  function performInstancePower(instance: Instance, action: "Start" | "Stop" | "Restart") {
    setInstances((current) => current.map((item) => item.id === instance.id
      ? { ...item, status: action === "Stop" ? "Stopped" : "Running" as InstanceStatus, cpu: action === "Stop" ? 0 : item.cpu }
      : item));
    toast(action + " request queued", instance.name + " · Demo mode only — no real server was changed.");
  }

  function performPower(action: "Start" | "Stop" | "Restart") {
    if (selected) performInstancePower(selected, action);
  }

  function createInstance(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const planDetails = newPlan === "Performance M" ? { vcpu: 8, ram: 16, disk: 160 } : newPlan === "Compute XS" ? { vcpu: 2, ram: 4, disk: 50 } : { vcpu: 4, ram: 8, disk: 80 };
    const instance: Instance = {
      id: "ac-vm-" + (2050 + instances.length),
      name: newName.trim().toLowerCase().replaceAll(" ", "-"),
      hostname: newName.trim().toLowerCase().replaceAll(" ", "-") + "-01",
      ipv4: "Pending allocation",
      region: newRegion,
      image: "Ubuntu 24.04 LTS",
      plan: newPlan,
      ...planDetails,
      status: "Provisioning",
      cpu: 0, memory: 0, diskUsed: 0, uptime: "—", created: "Dec 14, 2026",
    };
    setInstances((current) => [instance, ...current]);
    setSelectedId(instance.id);
    setShowCreate(false);
    setNewName("");
    go("instances");
    toast("Instance request created", "This is a local UI demo. Connect the provisioning API to create a real VPS.");
  }

  if (!authReady) return <div className="login-screen"><div className="login-brand"><AureonMark large/><strong>Aureon Cloud</strong></div></div>;
  if (!currentUser) return <LoginScreen needsSetup={accounts.length === 0} notice={notice} onLogin={handleLogin} onBootstrap={handleBootstrap} onNotify={toast} />;

  function renderSidebarItem(item: { id: View; label: string; icon: typeof Home }) {
    const Icon = item.icon;
    const active = view === item.id || (view === "instance" && item.id === "instances");
    return <button key={item.id} className={"nav-item " + (active ? "active" : "")} onClick={() => go(item.id)}><Icon size={18} /><span>{item.label}</span>{item.id === "support" && <span className="nav-count">2</span>}</button>;
  }

  return (
    <div className="app-shell">
      {showMobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setShowMobileNav(false)} />}
      <aside className={"sidebar " + (showMobileNav ? "mobile-open" : "")}>
        <div className="brand-row">
          <AureonMark />
          <div className="brand-copy"><strong>Aureon Cloud</strong><small>MINECRAFT HOSTING PANEL</small></div>
          <button className="sidebar-collapse" aria-label="Collapse sidebar"><ChevronLeft size={16} /></button>
        </div>
        <div className="nav-section"><span className="nav-caption">HOSTING</span><button className={"nav-item " + (view === "overview" ? "active" : "")} onClick={() => go("overview")}><LayoutDashboard size={18}/><span>Dashboard</span></button>{navHosting.map(renderSidebarItem)}</div>
        <div className="nav-section admin-nav"><span className="nav-caption">MANAGEMENT</span>{navManagement.map(renderSidebarItem)}</div>
        {hasPermission(currentUser, "admin.access") && <div className="nav-section admin-nav"><span className="nav-caption">ADMINISTRATION</span><button className={"nav-item " + (view === "admin" ? "active" : "")} onClick={() => go("admin")}><ShieldCheck size={18}/><span>Admin Panel</span></button></div>}
        <div className="sidebar-spacer" />
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setShowMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb-muted">Workspace</span><ChevronRight size={14} /><strong>{view === "overview" ? "Dashboard" : view === "minecraft" ? "Minecraft Hosting" : view === "gameServers" ? "Minecraft Types" : view === "networks" ? "Ports & Networking" : view === "admin" ? "Admin Panel" : view.charAt(0).toUpperCase() + view.slice(1)}</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Minecraft servers, nodes, tickets..." /><kbd><Command size={10} /> K</kbd></label>
            <span className="topbar-divider" />
            <IconButton label="Help" onClick={() => go("support")}><CircleHelp size={18} /></IconButton>
            <IconButton label="Notifications" onClick={() => toast("You're all caught up", "There are no unread notifications.")}><Bell size={18} /><i className="notification-dot" /></IconButton>
            <div className="top-account-wrap"><button className="top-account" onClick={() => setShowAccountMenu((open) => !open)} aria-expanded={showAccountMenu}><div className="top-profile">{currentUser.name.split(/\s+/).map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div><span><strong>{currentUser.name}</strong><small>{hasPermission(currentUser, "admin.access") ? "Admin" : "Customer"}</small></span><ChevronDown size={13}/></button>{showAccountMenu && <div className="account-menu"><span>ACCOUNT</span>{hasPermission(currentUser, "admin.access") && <button onClick={() => {setShowAccountMenu(false);go("admin");}}>Admin Panel</button>}<button onClick={() => {setShowAccountMenu(false);go("settings");}}>Settings</button><button className="account-signout" onClick={signOut}>Sign out</button></div>}</div>
          </div>
        </header>

        <div className="content-area">
          {view === "overview" && <Overview onNavigate={go} />}
          {view === "instances" && <InstancesPage instances={filteredInstances} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} onCreate={() => setShowCreate(true)} onOpen={openInstance} onPower={performInstancePower} />}
          {view === "minecraft" && <MinecraftHub onToast={toast} />}
          {view === "admin" && hasPermission(currentUser, "admin.access") && <AdminPanel currentUser={currentUser} accounts={accounts} onAccountsChanged={handleAccountsChanged} onToast={toast} />}
          {view === "gameServers" && <GameServersPage onOpen={() => go("minecraft")} />}
          {view === "affiliates" && <AffiliatesPage onToast={toast} />}
          {view === "instance" && selected && <InstancePage instance={selected} onBack={() => go("instances")} onPower={performPower} onToast={toast} />}
          {view === "networks" && <NetworksPage onToast={toast} />}
          {view === "billing" && <BillingPage onToast={toast} />}
          {view === "support" && <SupportPage onToast={toast} />}
          {view === "nodes" && <NodesPage onToast={toast} />}
          {view === "customers" && <CustomersPage onToast={toast} />}
          {view === "settings" && <SettingsPage onToast={toast} />}
          <footer className="footer"><span>© 2026 Aureon Cloud · Minecraft Hosting</span><span><i className="footer-status" /> Game hosting services <span className="footer-sep">·</span> Panel v0.2.0</span></footer>
        </div>
      </main>

      {showCreate && <Modal title="Deploy a new instance" subtitle="Choose a name, region and compute plan to get started." onClose={() => setShowCreate(false)}>
        <form className="create-form" onSubmit={createInstance}>
          <label>Instance name<input required minLength={3} maxLength={32} value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. production-api" /></label>
          <div className="form-grid"><label>Region<select value={newRegion} onChange={(event) => setNewRegion(event.target.value)}><option>Mumbai, IN</option><option>Delhi, IN</option><option>Bengaluru, IN</option></select></label><label>Operating system<select defaultValue="Ubuntu 24.04 LTS"><option>Ubuntu 24.04 LTS</option><option>Debian 12</option><option>Ubuntu 22.04 LTS</option></select></label></div>
          <label>Compute plan<select value={newPlan} onChange={(event) => setNewPlan(event.target.value)}><option>Compute XS</option><option>Compute S</option><option>Performance M</option></select></label>
          <div className="plan-summary"><span><Cpu size={15} />{newPlan === "Performance M" ? "8 vCPU" : newPlan === "Compute XS" ? "2 vCPU" : "4 vCPU"}</span><span><Database size={15} />{newPlan === "Performance M" ? "16 GB RAM" : newPlan === "Compute XS" ? "4 GB RAM" : "8 GB RAM"}</span><span><HardDrive size={15} />{newPlan === "Performance M" ? "160 GB NVMe" : newPlan === "Compute XS" ? "50 GB NVMe" : "80 GB NVMe"}</span></div>
          <div className="modal-actions"><button type="button" className="button button-ghost" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="button button-primary"><Zap size={15} /> Create instance</button></div>
          <p className="demo-note"><AlertCircle size={13} /> Demo only: this adds a sample record locally, not a real VPS.</p>
        </form>
      </Modal>}

      {notice && <div className="toast"><div className="toast-check"><Check size={16} /></div><div><strong>{notice.title}</strong>{notice.message && <span>{notice.message}</span>}</div><button aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={15} /></button></div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function Overview({ onNavigate }: { onNavigate: (view: View) => void }) {
  return <>
    <PageHeading eyebrow="AUREON CLOUD / MINECRAFT HOSTING" title="Good Afternoon, Rishav 👋" description="Your Minecraft hosting at a glance." action={<button className="button button-primary" onClick={() => onNavigate("minecraft")}><Plus size={15}/> Create Minecraft Server</button>} />
    <div className="demo-data-label"><span><i/> SAMPLE DASHBOARD DATA</span><span>Live metrics connect after Minecraft node integration</span></div>
    <div className="metric-grid">
      <MetricCard title="Active Game Servers" value="2" detail="Minecraft Java and proxy" icon={Gamepad2} change="+100%" />
      <MetricCard title="Allocated RAM" value="20 GB" detail="Across Minecraft servers" icon={Database} change="+12%" />
      <MetricCard title="Online Players" value="99" detail="Across your communities" icon={Users} change="+27%" />
      <MetricCard title="Average TPS" value="19.9" detail="Target: 20 TPS" icon={Gauge} change="Stable" />
    </div>
    <div className="dashboard-grid reference-dashboard-grid">
      <section className="panel chart-panel">
        <div className="panel-heading"><div><h2>Minecraft Node Usage</h2><p>Sample CPU, RAM and disk utilization for your game servers</p></div><span className="health-tag"><i/> Node preview</span></div>
        <div className="chart-stats"><div><span className="chart-stat-label">CPU usage</span><strong>32%</strong><em className="positive"><ArrowDownRight size={13}/> 4.2%</em></div><div><span className="chart-stat-label">RAM usage</span><strong>56%</strong><em className="positive"><ArrowDownRight size={13}/> 2.1%</em></div><div><span className="chart-stat-label">Disk usage</span><strong>37%</strong><em className="positive"><ArrowDownRight size={13}/> 1.8%</em></div></div>
        <AreaChart/>
      </section>
      <section className="panel dashboard-services">
        <div className="panel-heading"><div><h2>Your Minecraft Servers</h2><p>Game services across your account</p></div><button className="text-link" onClick={() => onNavigate("minecraft")}>View All <ArrowUpRight size={14}/></button></div>
        <button className="dashboard-server-row" onClick={() => onNavigate("minecraft")}><span className="dashboard-service-icon game"><Gamepad2 size={19}/></span><span className="dashboard-service-copy"><strong>Thunder SMP</strong><small>Minecraft · Paper 1.21.10</small></span><StatusPill status="Running"/><span className="dashboard-service-extra"><Users size={12}/> 87 / 200</span><ChevronRight size={15}/></button>
        <button className="dashboard-server-row" onClick={() => onNavigate("minecraft")}><span className="dashboard-service-icon game"><Gamepad2 size={19}/></span><span className="dashboard-service-copy"><strong>Draconic SMP</strong><small>Minecraft · Purpur 1.21.10</small></span><StatusPill status="Running"/><span className="dashboard-service-extra"><Users size={12}/> 12 / 100</span><ChevronRight size={15}/></button>
        <button className="dashboard-server-row" onClick={() => onNavigate("minecraft")}><span className="dashboard-service-icon game"><Gamepad2 size={19}/></span><span className="dashboard-service-copy"><strong>Lobby</strong><small>Minecraft · Velocity 3.4.0</small></span><StatusPill status="Stopped"/><span className="dashboard-service-extra"><Users size={12}/> 0 / 500</span><ChevronRight size={15}/></button>
        <div className="dashboard-service-foot"><span><i/> 2 game servers online</span><button onClick={() => onNavigate("gameServers")}>Explore Minecraft types <ArrowUpRight size={13}/></button></div>
      </section>
    </div>
  </>;
}

function InstancesPage({ instances, query, setQuery, statusFilter, setStatusFilter, onCreate, onOpen, onPower }: {
  instances: Instance[];
  query: string;
  setQuery: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  onCreate: () => void;
  onOpen: (instance: Instance) => void;
  onPower: (instance: Instance, action: "Start" | "Stop" | "Restart") => void;
}) {
  return <>
    <PageHeading eyebrow="HOSTING / VPS" title="VPS Hosting" description="Deploy and manage your virtual private servers." action={<button className="button button-primary" onClick={onCreate}><Plus size={16} /> Create VPS</button>} />
    <section className="panel full-panel vps-inventory-panel">
      <div className="toolbar"><label className="table-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search VPS..." /></label><div className="toolbar-actions"><select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option><option>Running</option><option>Stopped</option><option>Provisioning</option><option>Suspended</option></select><button className="button button-ghost button-small" onClick={() => { setQuery(""); setStatusFilter("All statuses"); }}><Filter size={14} /> Reset</button></div></div>
      <div className="vps-instance-list">
        {instances.map((instance) => <article className="vps-instance-row" key={instance.id}>
          <button className="vps-instance-main" onClick={() => onOpen(instance)}>
            <span className="vps-instance-icon"><Server size={19}/></span>
            <span className="vps-instance-title"><strong>{instance.name}</strong><small>{instance.image} · {instance.vcpu} vCPU · {instance.ram} GB RAM</small><em className="mono">{instance.ipv4}</em></span>
          </button>
          <StatusPill status={instance.status}/>
          <div className="vps-resource"><span>CPU <strong>{instance.cpu}%</strong></span><UsageBar value={instance.cpu}/></div>
          <div className="vps-resource"><span>RAM <strong>{Math.round(instance.ram * instance.memory / 100 * 10) / 10} / {instance.ram} GB</strong></span><UsageBar value={instance.memory} color="green"/></div>
          <div className="vps-resource"><span>Disk <strong>{Math.round(instance.disk * instance.diskUsed / 100)} / {instance.disk} GB</strong></span><UsageBar value={instance.diskUsed} color="orange"/></div>
          <div className="vps-row-actions">
            <button className="vps-action" title={instance.status === "Running" ? "Stop VPS" : "Start VPS"} onClick={() => onPower(instance, instance.status === "Running" ? "Stop" : "Start")}>{instance.status === "Running" ? <Power size={14}/> : <Play size={14}/>}</button>
            <button className="vps-action" title="Restart VPS" onClick={() => onPower(instance, "Restart")}><RefreshCw size={14}/></button>
            <button className="vps-action" title="Open VPS details" onClick={() => onOpen(instance)}><ChevronRight size={15}/></button>
          </div>
        </article>)}
        {instances.length === 0 && <div className="empty-state"><Search size={24}/><strong>No VPS found</strong><p>Try a different search or status filter.</p></div>}
      </div>
      <div className="table-foot"><span>Showing {instances.length} VPS instance{instances.length === 1 ? "" : "s"}</span><span>Sample data · live metrics require node integration</span></div>
    </section>
  </>;
}
function InstancePage({ instance, onBack, onPower, onToast }: { instance: Instance; onBack: () => void; onPower: (action: "Start" | "Stop" | "Restart") => void; onToast: (title: string, message?: string) => void }) {
  const [tab, setTab] = useState("Overview");
  return <>
    <button className="back-link" onClick={onBack}><ChevronLeft size={15} /> Back to instances</button>
    <PageHeading eyebrow={"INSTANCE / " + instance.id.toUpperCase()} title={instance.name} description={instance.hostname + " · " + instance.region} action={<StatusPill status={instance.status} />} />
    <div className="instance-hero panel"><div className="instance-hero-main"><span className="large-server-icon"><Server size={24} /></span><div><span className="eyebrow">PUBLIC IPV4</span><strong className="ip-address">{instance.ipv4}</strong><span className="instance-meta">{instance.image} <i /> Created {instance.created}</span></div></div><div className="power-actions"><button className="button button-ghost" onClick={() => onPower("Start")}><Power size={14} /> Start</button><button className="button button-ghost" onClick={() => onPower("Restart")}><RefreshCw size={14} /> Restart</button><button className="button button-danger" onClick={() => onPower("Stop")}><Power size={14} /> Stop</button></div></div>
    <div className="tabs-row">{["Overview", "Metrics", "Networking", "Backups", "Settings"].map((item) => <button key={item} className={tab === item ? "tab active" : "tab"} onClick={() => setTab(item)}>{item}</button>)}</div>
    {tab === "Overview" || tab === "Metrics" ? <><div className="metric-grid three-metrics"><MetricCard title="CPU usage" value={instance.cpu + "%"} detail={instance.vcpu + " vCPU allocated"} icon={Cpu} /><MetricCard title="Memory usage" value={instance.memory + "%"} detail={instance.ram + " GB allocated"} icon={Database} /><MetricCard title="Disk usage" value={instance.diskUsed + "%"} detail={instance.disk + " GB NVMe"} icon={HardDrive} /></div><div className="instance-info-grid"><section className="panel detail-panel"><div className="panel-heading"><div><h2>Instance details</h2><p>Configuration and location</p></div></div><div className="detail-grid"><Detail label="Instance ID" value={instance.id} mono /><Detail label="Hostname" value={instance.hostname} /><Detail label="Operating system" value={instance.image} /><Detail label="Region" value={instance.region} /><Detail label="Compute plan" value={instance.plan} /><Detail label="Uptime" value={instance.uptime} /></div></section><section className="panel detail-panel"><div className="panel-heading"><div><h2>Resource allocation</h2><p>Current capacity and usage</p></div></div><div className="allocation-list"><div><span><Cpu size={15} /> CPU</span><strong>{instance.cpu}% <small>of {instance.vcpu} vCPU</small></strong><UsageBar value={instance.cpu} /></div><div><span><Database size={15} /> Memory</span><strong>{instance.memory}% <small>of {instance.ram} GB</small></strong><UsageBar value={instance.memory} color="green" /></div><div><span><HardDrive size={15} /> Storage</span><strong>{instance.diskUsed}% <small>of {instance.disk} GB</small></strong><UsageBar value={instance.diskUsed} color="orange" /></div></div></section></div></> : <section className="panel placeholder-panel"><div className="placeholder-icon"><TerminalSquare size={24} /></div><h2>{tab} workspace</h2><p>This area is ready for the {tab.toLowerCase()} API integration. Live actions are not connected in this prototype.</p><button className="button button-ghost" onClick={() => onToast(tab + " is not connected yet", "This page will be enabled in a later backend phase.")}>Learn more <ArrowUpRight size={14} /></button></section>}
  </>;
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div className="detail-item"><span>{label}</span><strong className={mono ? "mono" : ""}>{value}</strong></div>;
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

function NodesPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="ADMINISTRATION" title="Infrastructure" description="Monitor compute nodes, capacity and virtualization health." action={<button className="button button-primary" onClick={() => onToast("Register node", "Node enrollment will be available after the authenticated agent is implemented.")}><Plus size={15} /> Add node</button>} /><div className="metric-grid three-metrics"><MetricCard title="Total nodes" value="03" detail="Across 3 regions" icon={Layers3} /><MetricCard title="Allocated instances" value="51 / 80" detail="63.7% fleet density" icon={Server} /><MetricCard title="Fleet availability" value="99.98%" detail="Last 30 days" icon={Gauge} change="+0.02%" /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Compute nodes</h2><p>Incus virtualization cluster overview</p></div><span className="health-tag"><i /> Cluster healthy</span></div><div className="node-list">{nodes.map((node) => <div className="node-card" key={node.name}><div className="node-title"><div className="node-icon"><Database size={18} /></div><div><strong>{node.name}</strong><small>{node.location} <i /> {node.hypervisor}</small></div><StatusPill status={node.status} /></div><div className="node-load"><div><span>CPU</span><strong>{node.cpu}%</strong><UsageBar value={node.cpu} /></div><div><span>Memory</span><strong>{node.memory}%</strong><UsageBar value={node.memory} color="green" /></div><div><span>Storage</span><strong>{node.disk}%</strong><UsageBar value={node.disk} color="orange" /></div><div className="node-capacity"><span>Instances</span><strong>{node.instances}</strong><button className="icon-button" onClick={() => onToast("Node details", "Node agent and live metrics are not connected in this prototype.")}><ArrowUpRight size={15} /></button></div></div></div>)}</div></section></>;
}

function CustomersPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  const customers = [{ name: "Rishav Yadav", email: "rishav@example.com", resources: "5 instances", balance: "₹3,499", status: "Active" }, { name: "Aarav Sharma", email: "aarav@example.com", resources: "3 instances", balance: "₹0", status: "Active" }, { name: "PixelForge Studio", email: "ops@pixelforge.example", resources: "8 instances", balance: "₹1,200", status: "Review" }];
  return <><PageHeading eyebrow="ADMINISTRATION" title="Customers" description="Manage customer accounts, allocated resources and account status." action={<button className="button button-primary" onClick={() => onToast("Invite customer", "Customer invitations will be handled by the authentication service.")}><Plus size={15} /> Invite customer</button>} /><div className="metric-grid three-metrics"><MetricCard title="Total customers" value="248" detail="18 joined this month" icon={Users} /><MetricCard title="Active accounts" value="231" detail="93.1% of all customers" icon={ShieldCheck} /><MetricCard title="Monthly recurring revenue" value="₹4.8L" detail="Across active subscriptions" icon={TrendingUp} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Customer directory</h2><p>Accounts with recent activity</p></div><button className="button button-ghost button-small" onClick={() => onToast("Customer export", "CSV export is not connected yet.")}><Download size={14} /> Export</button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>CUSTOMER</th><th>RESOURCES</th><th>OUTSTANDING</th><th>STATUS</th><th /></tr></thead><tbody>{customers.map((customer) => <tr key={customer.email}><td><div className="customer-cell"><span>{customer.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span><div><strong>{customer.name}</strong><small>{customer.email}</small></div></div></td><td>{customer.resources}</td><td className="strong-cell">{customer.balance}</td><td><StatusPill status={customer.status} /></td><td><IconButton label="Customer options" onClick={() => onToast(customer.name, "Customer profile actions will be connected to the admin API.")}><MoreHorizontal size={16} /></IconButton></td></tr>)}</tbody></table></div></section></>;
}

function SettingsPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="PREFERENCES" title="Settings" description="Manage your workspace preferences and account security." /><div className="settings-layout"><section className="panel settings-panel"><div className="panel-heading"><div><h2>Workspace profile</h2><p>Basic workspace information</p></div></div><div className="settings-field"><label>Workspace name</label><input defaultValue="Aureon Cloud" /></div><div className="settings-field"><label>Primary contact</label><input defaultValue="Rishav Yadav" /></div><div className="settings-field"><label>Contact email</label><input defaultValue="rishav@example.com" /></div><button className="button button-primary" onClick={() => onToast("Settings saved", "Changes are local to this prototype.")}>Save changes <Check size={15} /></button></section><section className="panel settings-panel"><div className="panel-heading"><div><h2>Security</h2><p>Protect your Aureon Cloud account</p></div></div><div className="setting-row"><div className="setting-icon"><KeyRound size={17} /></div><div><strong>Two-factor authentication</strong><small>Add another layer of account protection</small></div><StatusPill status="Not enabled" /></div><div className="setting-row"><div className="setting-icon"><ShieldCheck size={17} /></div><div><strong>Active sessions</strong><small>Review devices signed into your account</small></div><button className="text-link" onClick={() => onToast("Session manager", "Session management will be connected to authentication.")}>Manage <ArrowUpRight size={13} /></button></div><div className="setting-row"><div className="setting-icon"><Bell size={17} /></div><div><strong>Notifications</strong><small>Billing, Minecraft server and security alerts</small></div><button className="text-link" onClick={() => onToast("Notification preferences", "Notification preferences are coming soon.")}>Configure <ArrowUpRight size={13} /></button></div></section></div></>;
}
