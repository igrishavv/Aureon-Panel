import { useMemo, useState } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Bell, Cable, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Cloud,
  Command, Copy, CreditCard, Cpu, Database, Download, Ellipsis,
  FileText, Filter, Gauge, Globe2, HardDrive, Headphones, Home, KeyRound,
  Gamepad2, Layers3, LayoutDashboard, LifeBuoy, Menu, MoreHorizontal, Network,
  Plus, Power, RefreshCw, Search, Server, Settings2, ShieldCheck, Sparkles,
  TerminalSquare, Ticket, TrendingUp, Users, Wallet, X, Zap,
} from "lucide-react";
import { activities, initialInstances, invoices, nodes, tickets, type Instance, type InstanceStatus } from "./data";
import MinecraftHub from "./MinecraftHub";

type View = "overview" | "instances" | "minecraft" | "networks" | "billing" | "support" | "nodes" | "customers" | "settings" | "instance";
type Notice = { title: string; message?: string };

const navPrimary: { id: View; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "instances", label: "VPS instances", icon: Server },
  { id: "minecraft", label: "Minecraft", icon: Gamepad2 },
  { id: "networks", label: "Networking", icon: Network },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "support", label: "Support", icon: Headphones },
];

const navAdmin: { id: View; label: string; icon: typeof Home }[] = [
  { id: "nodes", label: "Infrastructure", icon: Layers3 },
  { id: "customers", label: "Customers", icon: Users },
  { id: "settings", label: "Settings", icon: Settings2 },
];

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
          <svg className="area-svg" viewBox="0 0 720 220" preserveAspectRatio="none" role="img" aria-label="CPU usage over the last 24 hours">
            <defs>
              <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8b7cff" stopOpacity=".30" /><stop offset="100%" stopColor="#8b7cff" stopOpacity="0" /></linearGradient>
            </defs>
            <path d="M0 156 C30 142 34 132 60 140 S105 117 120 127 S160 98 180 116 S220 137 240 106 S280 82 300 102 S340 70 360 94 S400 126 420 91 S460 67 480 87 S520 117 540 82 S580 56 600 78 S640 110 660 72 S700 66 720 52 L720 220 L0 220 Z" fill="url(#areaFill)" />
            <path d="M0 156 C30 142 34 132 60 140 S105 117 120 127 S160 98 180 116 S220 137 240 106 S280 82 300 102 S340 70 360 94 S400 126 420 91 S460 67 480 87 S520 117 540 82 S580 56 600 78 S640 110 660 72 S700 66 720 52" fill="none" stroke="#9a8cff" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="chart-x-labels"><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>Now</span></div>
        </div>
      </div>
      <div className="chart-legend"><span><i className="legend-dot cpu" />CPU usage</span><span><i className="legend-dot ram" />Memory usage</span></div>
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

export default function App() {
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

  function toast(title: string, message?: string) {
    setNotice({ title, message });
    window.setTimeout(() => setNotice(null), 3200);
  }

  function go(next: View) {
    setView(next);
    setQuery("");
    setShowMobileNav(false);
  }

  function openInstance(instance: Instance) {
    setSelectedId(instance.id);
    go("instance");
  }

  function performPower(action: "Start" | "Stop" | "Restart") {
    if (!selected) return;
    setInstances((current) => current.map((instance) => instance.id === selected.id
      ? { ...instance, status: action === "Stop" ? "Stopped" : "Running" as InstanceStatus, cpu: action === "Stop" ? 0 : instance.cpu }
      : instance));
    toast(action + " request queued", selected.name + " · Demo mode only — no real server was changed.");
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
          <div className="brand-mark"><span>A</span><i /></div>
          <div className="brand-copy"><strong>aureone</strong><small>CONTROL PLANE</small></div>
          <button className="sidebar-collapse" aria-label="Collapse sidebar"><ChevronLeft size={16} /></button>
        </div>
        <div className="workspace-switch"><div className="workspace-avatar">AC</div><div><strong>Aureone Cloud</strong><small>Personal workspace</small></div><ChevronDown size={15} /></div>
        <div className="nav-section"><span className="nav-caption">WORKSPACE</span>{navPrimary.map(renderSidebarItem)}</div>
        <div className="nav-section admin-nav"><span className="nav-caption">ADMINISTRATION</span>{navAdmin.map(renderSidebarItem)}</div>
        <div className="sidebar-spacer" />
        <div className="help-card"><div className="help-icon"><Sparkles size={16} /></div><strong>Need a hand?</strong><p>Our cloud team is here to help you.</p><button onClick={() => go("support")}>Visit support <ArrowUpRight size={13} /></button></div>
        <div className="profile-row"><div className="profile-avatar">RY</div><div className="profile-text"><strong>Rishav Yadav</strong><small>Account owner</small></div><MoreHorizontal size={18} /></div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setShowMobileNav(true)}><Menu size={20} /></button><span className="breadcrumb-muted">Workspace</span><ChevronRight size={14} /><strong>{view === "instance" ? selected.name : view.charAt(0).toUpperCase() + view.slice(1)}</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search anything..." /><kbd><Command size={10} /> K</kbd></label>
            <span className="topbar-divider" />
            <IconButton label="Help" onClick={() => go("support")}><CircleHelp size={18} /></IconButton>
            <IconButton label="Notifications" onClick={() => toast("You're all caught up", "There are no unread notifications.")}><Bell size={18} /><i className="notification-dot" /></IconButton>
            <div className="top-profile">RY</div>
          </div>
        </header>

        <div className="content-area">
          {view === "overview" && <Overview instances={instances} onCreate={() => setShowCreate(true)} onOpen={openInstance} onNavigate={go} />}
          {view === "instances" && <InstancesPage instances={filteredInstances} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} onCreate={() => setShowCreate(true)} onOpen={openInstance} />}
          {view === "minecraft" && <MinecraftHub onToast={toast} />}
          {view === "instance" && selected && <InstancePage instance={selected} onBack={() => go("instances")} onPower={performPower} onToast={toast} />}
          {view === "networks" && <NetworksPage onToast={toast} />}
          {view === "billing" && <BillingPage onToast={toast} />}
          {view === "support" && <SupportPage onToast={toast} />}
          {view === "nodes" && <NodesPage onToast={toast} />}
          {view === "customers" && <CustomersPage onToast={toast} />}
          {view === "settings" && <SettingsPage onToast={toast} />}
          <footer className="footer"><span>© 2026 Aureone Cloud</span><span><i className="footer-status" /> All systems operational <span className="footer-sep">·</span> Panel v0.1.0</span></footer>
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

function Overview({ instances, onCreate, onOpen, onNavigate }: { instances: Instance[]; onCreate: () => void; onOpen: (instance: Instance) => void; onNavigate: (view: View) => void }) {
  const running = instances.filter((instance) => instance.status === "Running").length;
  return (
    <>
      <PageHeading eyebrow="MONDAY, DECEMBER 14, 2026" title="Good afternoon, Rishav" description="Here's what's happening across your cloud infrastructure today." action={<button className="button button-primary" onClick={onCreate}><Plus size={16} /> Deploy instance</button>} />
      <div className="welcome-strip"><div className="welcome-symbol"><Cloud size={23} /></div><div><strong>Your cloud, in one clear view.</strong><p>Manage your compute, networking and billing from a single workspace.</p></div><div className="welcome-end"><span><i className="live-pulse" /> Platform status: Operational</span><button onClick={() => onNavigate("nodes")}>View infrastructure <ArrowUpRight size={14} /></button></div></div>
      <div className="metric-grid">
        <MetricCard title="Total instances" value={String(instances.length).padStart(2, "0")} detail={running + " currently running"} icon={Server} change="+2 this month" />
        <MetricCard title="Compute allocation" value="72 vCPU" detail="Across 3 active nodes" icon={Cpu} change="+12.5%" trend="up" />
        <MetricCard title="Memory provisioned" value="48 GB" detail="34.2 GB allocated to running" icon={Database} change="68% utilized" trend="down" />
        <MetricCard title="Outstanding balance" value="₹3,499" detail="Next payment · Dec 15" icon={Wallet} change="1 invoice due" trend="down" />
      </div>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading"><div><h2>Resource utilization</h2><p>Aggregate usage across your instances</p></div><button className="select-like" onClick={() => onNavigate("instances")}>Last 24 hours <ChevronDown size={14} /></button></div>
          <div className="chart-stats"><div><span className="chart-stat-label">CPU usage</span><strong>42.8%</strong><em className="positive"><ArrowDownRight size={13} /> 4.2%</em></div><div><span className="chart-stat-label">Memory usage</span><strong>68.4%</strong><em className="negative"><ArrowUpRight size={13} /> 2.1%</em></div><div><span className="chart-stat-label">Network I/O</span><strong>128.6 <small>Mbps</small></strong><em className="positive"><ArrowDownRight size={13} /> 8.6%</em></div></div>
          <AreaChart />
        </section>
        <section className="panel health-panel">
          <div className="panel-heading"><div><h2>Infrastructure health</h2><p>Your compute fleet at a glance</p></div><button className="more-button" aria-label="More options"><Ellipsis size={19} /></button></div>
          <div className="health-overall"><div className="health-ring"><div><strong>96</strong><small>/ 100</small></div></div><div><strong>Everything looks good</strong><p>All active nodes responding normally.</p><span className="health-tag"><i /> Healthy status</span></div></div>
          <div className="health-metrics"><div><span>CPU capacity</span><strong>64%</strong><UsageBar value={64} /></div><div><span>Memory capacity</span><strong>77%</strong><UsageBar value={77} color="green" /></div><div><span>Storage capacity</span><strong>58%</strong><UsageBar value={58} color="orange" /></div></div>
          <button className="text-link full-link" onClick={() => onNavigate("nodes")}>Explore infrastructure <ArrowRightIcon /></button>
        </section>
      </div>
      <div className="lower-grid">
        <section className="panel instances-panel">
          <div className="panel-heading"><div><h2>Recent instances</h2><p>Your latest compute resources</p></div><button className="text-link" onClick={() => onNavigate("instances")}>View all <ArrowRightIcon /></button></div>
          <div className="table-scroll"><table><thead><tr><th>INSTANCE</th><th>STATUS</th><th>RESOURCES</th><th>IP ADDRESS</th><th /></tr></thead><tbody>{instances.slice(0, 4).map((instance) => <tr key={instance.id} onClick={() => onOpen(instance)} className="clickable-row"><td><div className="instance-cell"><span className="instance-icon"><Server size={16} /></span><span><strong>{instance.name}</strong><small>{instance.id}</small></span></div></td><td><StatusPill status={instance.status} /></td><td><span className="resource-inline">{instance.vcpu} vCPU <i /> {instance.ram} GB</span></td><td className="mono">{instance.ipv4}</td><td><ChevronRight size={16} className="row-arrow" /></td></tr>)}</tbody></table></div>
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest events from your account</p></div><button className="more-button" aria-label="Activity options"><Ellipsis size={19} /></button></div>
          <div className="activity-list">{activities.slice(0, 4).map((item, index) => <div className="activity-item" key={item.title}><span className={"activity-marker " + item.kind}>{index === 0 ? <Check size={12} /> : index === 1 ? <FileText size={12} /> : index === 2 ? <KeyRound size={12} /> : <Power size={12} />}</span><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.time}</small></div></div>)}</div>
          <button className="text-link full-link" onClick={() => onNavigate("support")}>View activity log <ArrowRightIcon /></button>
        </section>
      </div>
    </>
  );
}

function ArrowRightIcon() { return <ArrowUpRight size={14} />; }

function InstancesPage({ instances, query, setQuery, statusFilter, setStatusFilter, onCreate, onOpen }: {
  instances: Instance[]; query: string; setQuery: (value: string) => void; statusFilter: string; setStatusFilter: (value: string) => void; onCreate: () => void; onOpen: (instance: Instance) => void;
}) {
  return <>
    <PageHeading eyebrow="COMPUTE" title="Your instances" description="Deploy, monitor and manage all your virtual machines." action={<button className="button button-primary" onClick={onCreate}><Plus size={16} /> New instance</button>} />
    <div className="summary-strip"><div><span>All instances</span><strong>{instances.length}</strong></div><div><span>Running</span><strong className="text-green">{instances.filter((item) => item.status === "Running").length}</strong></div><div><span>Stopped</span><strong>{instances.filter((item) => item.status === "Stopped").length}</strong></div><div><span>Provisioning</span><strong>{instances.filter((item) => item.status === "Provisioning").length}</strong></div></div>
    <section className="panel full-panel">
      <div className="toolbar"><label className="table-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search instances, IPs or IDs..." /></label><div className="toolbar-actions"><select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option><option>Running</option><option>Stopped</option><option>Provisioning</option><option>Suspended</option></select><button className="button button-ghost button-small" onClick={() => { setQuery(""); setStatusFilter("All statuses"); }}><Filter size={14} /> Reset</button></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>INSTANCE</th><th>STATUS</th><th>IP ADDRESS</th><th>REGION</th><th>PLAN</th><th>CPU / RAM</th><th /></tr></thead><tbody>{instances.map((instance) => <tr key={instance.id} onClick={() => onOpen(instance)} className="clickable-row"><td><div className="instance-cell"><span className="instance-icon"><Server size={16} /></span><span><strong>{instance.name}</strong><small>{instance.id}</small></span></div></td><td><StatusPill status={instance.status} /></td><td className="mono">{instance.ipv4}</td><td>{instance.region}</td><td>{instance.plan}</td><td><span className="resource-inline">{instance.vcpu} vCPU <i /> {instance.ram} GB</span></td><td><ChevronRight size={16} className="row-arrow" /></td></tr>)}</tbody></table>{instances.length === 0 && <div className="empty-state"><Search size={24} /><strong>No instances found</strong><p>Try changing your search or status filter.</p></div>}</div>
      <div className="table-foot"><span>Showing {instances.length} instance{instances.length === 1 ? "" : "s"}</span><span>Updated just now <RefreshCw size={12} /></span></div>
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
  const addresses = [{ ip: "103.174.82.41", attached: "production-api", status: "Assigned", type: "IPv4 · Public" }, { ip: "103.174.82.42", attached: "minecraft-network", status: "Assigned", type: "IPv4 · Public" }, { ip: "103.174.82.44", attached: "database-primary", status: "Assigned", type: "IPv4 · Public" }, { ip: "103.174.82.60", attached: "Available pool", status: "Available", type: "IPv4 · Public" }];
  return <><PageHeading eyebrow="NETWORK" title="Networking" description="Manage public addresses, port allocations and network configuration." action={<button className="button button-primary" onClick={() => onToast("IP request submitted", "Allocation requests will be connected to the network API.")}><Plus size={15} /> Request IP</button>} /><div className="metric-grid three-metrics"><MetricCard title="IPv4 addresses" value="24" detail="16 assigned · 8 available" icon={Globe2} /><MetricCard title="Port allocations" value="38" detail="Across 5 instances" icon={Cable} /><MetricCard title="Network traffic" value="128.6 Mbps" detail="Current aggregate throughput" icon={Activity} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>IP address inventory</h2><p>Public IPv4 addresses in your allocation pool</p></div><button className="button button-ghost button-small" onClick={() => onToast("Inventory exported", "A CSV export will be available after backend integration.")}><Download size={14} /> Export</button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>IP ADDRESS</th><th>ATTACHED INSTANCE</th><th>TYPE</th><th>STATUS</th><th /></tr></thead><tbody>{addresses.map((item) => <tr key={item.ip}><td className="mono strong-cell">{item.ip}</td><td>{item.attached}</td><td>{item.type}</td><td><StatusPill status={item.status} /></td><td><IconButton label="Copy address" onClick={() => onToast("Address copied", item.ip)}><Copy size={15} /></IconButton></td></tr>)}</tbody></table></div></section><section className="panel ports-panel"><div><div className="panel-heading"><div><h2>Port allocations</h2><p>Reserved TCP and UDP mappings</p></div><button className="text-link" onClick={() => onToast("Port manager", "Port forwarding rules will be managed through the node networking API.")}>Manage ports <ArrowUpRight size={14} /></button></div><div className="port-row"><div className="port-icon"><Cable size={17} /></div><div><strong>minecraft-network</strong><small>TCP · 25565 → 25565</small></div><StatusPill status="Active" /><span className="mono">103.174.82.42</span></div><div className="port-row"><div className="port-icon"><Cable size={17} /></div><div><strong>production-api</strong><small>TCP · 443 → 8443</small></div><StatusPill status="Active" /><span className="mono">103.174.82.41</span></div></div></section></>;
}

function BillingPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="FINANCE" title="Billing & usage" description="Track payments, invoices and your monthly resource spend." action={<button className="button button-ghost" onClick={() => onToast("Billing history exported", "Your billing CSV will be ready once payment integration is enabled.")}><Download size={15} /> Export history</button>} /><div className="billing-highlight"><div><span className="eyebrow">CURRENT BALANCE</span><strong>₹3,499.00</strong><p>Payment due by December 15, 2026</p><button className="button button-primary" onClick={() => onToast("Payment gateway not connected", "Connect a payment provider before accepting payments.")}>Pay outstanding balance <ArrowUpRight size={14} /></button></div><div className="billing-art"><Wallet size={74} strokeWidth={1} /><span> AUREONE CLOUD</span></div></div><div className="metric-grid three-metrics"><MetricCard title="Monthly spend" value="₹3,499" detail="Current billing period" icon={CreditCard} /><MetricCard title="Next invoice" value="Dec 15" detail="1 invoice pending" icon={FileText} /><MetricCard title="Payment method" value="Not added" detail="Add a payment method" icon={ShieldCheck} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Invoices</h2><p>Your recent billing documents</p></div><button className="text-link" onClick={() => onToast("Invoice archive", "All invoices are shown in this prototype.")}>View archive <ArrowUpRight size={14} /></button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>INVOICE</th><th>ISSUED</th><th>DUE DATE</th><th>AMOUNT</th><th>STATUS</th><th /></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id}><td className="strong-cell">{invoice.id}</td><td>{invoice.date}</td><td>{invoice.due}</td><td className="strong-cell">{invoice.amount}</td><td><StatusPill status={invoice.status} /></td><td><IconButton label="Download invoice" onClick={() => onToast("Invoice download unavailable", "PDF generation will be connected to the billing service.")}><Download size={15} /></IconButton></td></tr>)}</tbody></table></div></section></>;
}

function SupportPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="HELP CENTRE" title="Support" description="Get help from our cloud specialists and follow your requests." action={<button className="button button-primary" onClick={() => onToast("New ticket", "Ticket creation will connect to the support service.")}><Plus size={15} /> Create ticket</button>} /><div className="support-banner"><div className="support-banner-icon"><Headphones size={25} /></div><div><strong>We're here when you need us.</strong><p>Our support team can help with infrastructure, networking and billing questions.</p></div><div className="support-availability"><i /> Average response <strong>under 2 hours</strong></div></div><div className="metric-grid three-metrics"><MetricCard title="Open tickets" value="2" detail="1 awaiting your reply" icon={Ticket} /><MetricCard title="Average response" value="1h 42m" detail="Last 30 days" icon={Clock3} /><MetricCard title="Resolved this month" value="12" detail="Great progress" icon={Check} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Your support tickets</h2><p>Recent conversations with our team</p></div><button className="button button-ghost button-small" onClick={() => onToast("Ticket filters", "All ticket statuses are currently displayed.")}><Filter size={14} /> Filter</button></div><div className="ticket-list">{tickets.map((ticket) => <div className="ticket-row" key={ticket.id}><div className="ticket-icon"><LifeBuoy size={18} /></div><div className="ticket-main"><strong>{ticket.title}</strong><span>{ticket.id} <i /> {ticket.category} <i /> Updated {ticket.updated}</span></div><span className="priority-label">{ticket.priority}</span><StatusPill status={ticket.status} /><ChevronRight size={16} className="row-arrow" /></div>)}</div></section></>;
}

function NodesPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="ADMINISTRATION" title="Infrastructure" description="Monitor compute nodes, capacity and virtualization health." action={<button className="button button-primary" onClick={() => onToast("Register node", "Node enrollment will be available after the authenticated agent is implemented.")}><Plus size={15} /> Add node</button>} /><div className="metric-grid three-metrics"><MetricCard title="Total nodes" value="03" detail="Across 3 regions" icon={Layers3} /><MetricCard title="Allocated instances" value="51 / 80" detail="63.7% fleet density" icon={Server} /><MetricCard title="Fleet availability" value="99.98%" detail="Last 30 days" icon={Gauge} change="+0.02%" /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Compute nodes</h2><p>Incus virtualization cluster overview</p></div><span className="health-tag"><i /> Cluster healthy</span></div><div className="node-list">{nodes.map((node) => <div className="node-card" key={node.name}><div className="node-title"><div className="node-icon"><Database size={18} /></div><div><strong>{node.name}</strong><small>{node.location} <i /> {node.hypervisor}</small></div><StatusPill status={node.status} /></div><div className="node-load"><div><span>CPU</span><strong>{node.cpu}%</strong><UsageBar value={node.cpu} /></div><div><span>Memory</span><strong>{node.memory}%</strong><UsageBar value={node.memory} color="green" /></div><div><span>Storage</span><strong>{node.disk}%</strong><UsageBar value={node.disk} color="orange" /></div><div className="node-capacity"><span>Instances</span><strong>{node.instances}</strong><button className="icon-button" onClick={() => onToast("Node details", "Node agent and live metrics are not connected in this prototype.")}><ArrowUpRight size={15} /></button></div></div></div>)}</div></section></>;
}

function CustomersPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  const customers = [{ name: "Rishav Yadav", email: "rishav@example.com", resources: "5 instances", balance: "₹3,499", status: "Active" }, { name: "Aarav Sharma", email: "aarav@example.com", resources: "3 instances", balance: "₹0", status: "Active" }, { name: "PixelForge Studio", email: "ops@pixelforge.example", resources: "8 instances", balance: "₹1,200", status: "Review" }];
  return <><PageHeading eyebrow="ADMINISTRATION" title="Customers" description="Manage customer accounts, allocated resources and account status." action={<button className="button button-primary" onClick={() => onToast("Invite customer", "Customer invitations will be handled by the authentication service.")}><Plus size={15} /> Invite customer</button>} /><div className="metric-grid three-metrics"><MetricCard title="Total customers" value="248" detail="18 joined this month" icon={Users} /><MetricCard title="Active accounts" value="231" detail="93.1% of all customers" icon={ShieldCheck} /><MetricCard title="Monthly recurring revenue" value="₹4.8L" detail="Across active subscriptions" icon={TrendingUp} /></div><section className="panel full-panel"><div className="panel-heading"><div><h2>Customer directory</h2><p>Accounts with recent activity</p></div><button className="button button-ghost button-small" onClick={() => onToast("Customer export", "CSV export is not connected yet.")}><Download size={14} /> Export</button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>CUSTOMER</th><th>RESOURCES</th><th>OUTSTANDING</th><th>STATUS</th><th /></tr></thead><tbody>{customers.map((customer) => <tr key={customer.email}><td><div className="customer-cell"><span>{customer.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span><div><strong>{customer.name}</strong><small>{customer.email}</small></div></div></td><td>{customer.resources}</td><td className="strong-cell">{customer.balance}</td><td><StatusPill status={customer.status} /></td><td><IconButton label="Customer options" onClick={() => onToast(customer.name, "Customer profile actions will be connected to the admin API.")}><MoreHorizontal size={16} /></IconButton></td></tr>)}</tbody></table></div></section></>;
}

function SettingsPage({ onToast }: { onToast: (title: string, message?: string) => void }) {
  return <><PageHeading eyebrow="PREFERENCES" title="Settings" description="Manage your workspace preferences and account security." /><div className="settings-layout"><section className="panel settings-panel"><div className="panel-heading"><div><h2>Workspace profile</h2><p>Basic workspace information</p></div></div><div className="settings-field"><label>Workspace name</label><input defaultValue="Aureone Cloud" /></div><div className="settings-field"><label>Primary contact</label><input defaultValue="Rishav Yadav" /></div><div className="settings-field"><label>Contact email</label><input defaultValue="rishav@example.com" /></div><button className="button button-primary" onClick={() => onToast("Settings saved", "Changes are local to this prototype.")}>Save changes <Check size={15} /></button></section><section className="panel settings-panel"><div className="panel-heading"><div><h2>Security</h2><p>Protect your Aureone account</p></div></div><div className="setting-row"><div className="setting-icon"><KeyRound size={17} /></div><div><strong>Two-factor authentication</strong><small>Add another layer of account protection</small></div><StatusPill status="Not enabled" /></div><div className="setting-row"><div className="setting-icon"><ShieldCheck size={17} /></div><div><strong>Active sessions</strong><small>Review devices signed into your account</small></div><button className="text-link" onClick={() => onToast("Session manager", "Session management will be connected to authentication.")}>Manage <ArrowUpRight size={13} /></button></div><div className="setting-row"><div className="setting-icon"><Bell size={17} /></div><div><strong>Notifications</strong><small>Billing, infrastructure and security alerts</small></div><button className="text-link" onClick={() => onToast("Notification preferences", "Notification preferences are coming soon.")}>Configure <ArrowUpRight size={13} /></button></div></section></div></>;
}
