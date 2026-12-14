import { useMemo, useState } from "react";
import {
  Activity, ArrowDown, ArrowUpRight, Archive, Check, ChevronLeft, ChevronRight,
  Circle, Clock3, CloudDownload, Code2, Copy, Cpu, Database, Download,
  FileCode2, FileText, Gamepad2, HardDrive, ListChecks, MemoryStick, MoreHorizontal,
  Play, Plus, Power, RefreshCw, Search, Server, Settings2, Shield, Sparkles,
  TerminalSquare, Users, Wifi, X, Zap
} from "lucide-react";
import "./minecraft.css";

type GameServer = {
  id: string;
  name: string;
  address: string;
  port: number;
  software: string;
  version: string;
  status: "Online" | "Offline" | "Installing" | "Suspended";
  players: number;
  maxPlayers: number;
  cpu: number;
  memory: number;
  ram: number;
  disk: number;
  diskUsed: number;
  node: string;
  uptime: string;
};

type Tab = "Overview" | "Console" | "Players" | "Software" | "Backups" | "Schedules" | "Files" | "Settings";

const initialServers: GameServer[] = [
  { id: "mc-1008", name: "thunder-smp", address: "play.thunderclouds.bond", port: 25565, software: "Paper", version: "1.21.4", status: "Online", players: 18, maxPlayers: 100, cpu: 34, memory: 71, ram: 8, disk: 40, diskUsed: 23, node: "mum-node-01", uptime: "12d 08h" },
  { id: "mc-1007", name: "practice-network", address: "practice.aureone.cloud", port: 25566, software: "Purpur", version: "1.20.4", status: "Online", players: 42, maxPlayers: 120, cpu: 68, memory: 82, ram: 12, disk: 60, diskUsed: 41, node: "mum-node-01", uptime: "4d 19h" },
  { id: "mc-1005", name: "modded-survival", address: "modded.aureone.cloud", port: 25567, software: "Fabric", version: "1.21.1", status: "Offline", players: 0, maxPlayers: 40, cpu: 0, memory: 0, ram: 8, disk: 80, diskUsed: 36, node: "del-node-02", uptime: "—" },
  { id: "mc-1002", name: "proxy-lobby", address: "lobby.aureone.cloud", port: 25577, software: "Velocity", version: "3.4.0", status: "Online", players: 7, maxPlayers: 500, cpu: 12, memory: 28, ram: 4, disk: 20, diskUsed: 5, node: "blr-node-01", uptime: "28d 02h" },
];

const players = [
  { name: "Notch", uuid: "069a79f4-44e9-4726-a5be-fca90e38aaf5", joined: "12 min ago", ping: 34 },
  { name: "Dream", uuid: "ec70bcaf-702f-4bb8-b48d-276fa52a780c", joined: "28 min ago", ping: 51 },
  { name: "Technoblade", uuid: "c06f8906-4c8a-4c8e-9c4a-6b3b2d1f1a21", joined: "1 hour ago", ping: 42 },
  { name: "Alex", uuid: "853c80ef-3c37-49fd-aa49-938b674adae6", joined: "2 hours ago", ping: 68 },
];

const consoleSeed = [
  "[12:41:08] [Server thread/INFO]: Starting minecraft server version 1.21.4",
  "[12:41:09] [Server thread/INFO]: Loading properties",
  "[12:41:10] [Server thread/INFO]: Default game type: SURVIVAL",
  "[12:41:11] [Server thread/INFO]: Preparing level \"world\"",
  "[12:41:15] [Server thread/INFO]: Done (4.812s)! For help, type \"help\"",
  "[12:42:02] [Server thread/INFO]: ThunderSMP joined the game",
  "[12:42:16] [Server thread/INFO]: Saving the game (this may take a moment!)",
];

const softwareOptions = ["Paper", "Purpur", "Vanilla", "Fabric", "Forge", "Velocity"];
const versionOptions = ["1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.19.4", "1.16.5", "1.12.2", "1.8.8"];

function Status({ value }: { value: string }) {
  return <span className={"mc-status " + value.toLowerCase()}><i />{value}</span>;
}

function Bar({ value, kind = "purple" }: { value: number; kind?: string }) {
  return <div className={"mc-bar " + kind}><span style={{ width: Math.min(100, value) + "%" }} /></div>;
}

function Metric({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof Cpu }) {
  return <div className="mc-metric"><div className="mc-metric-top"><span>{label}</span><i><Icon size={16} /></i></div><strong>{value}</strong><small>{detail}</small></div>;
}

function PageTitle({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <div className="mc-page-title"><div><span className="mc-eyebrow">GAME HOSTING</span><h1>{title}</h1><p>{detail}</p></div>{action}</div>;
}

function McButton({ children, onClick, tone = "normal" }: { children: React.ReactNode; onClick: () => void; tone?: "normal" | "primary" | "danger" }) {
  return <button className={"mc-button " + tone} onClick={onClick}>{children}</button>;
}

export default function MinecraftHub({ onToast }: { onToast: (title: string, message?: string) => void }) {
  const [servers, setServers] = useState(initialServers);
  const [selectedId, setSelectedId] = useState(initialServers[0].id);
  const [tab, setTab] = useState<Tab>("Overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [software, setSoftware] = useState("Paper");
  const [version, setVersion] = useState("1.21.4");
  const [ram, setRam] = useState("8");
  const [consoleLines, setConsoleLines] = useState(consoleSeed);
  const [command, setCommand] = useState("");
  const [playersFilter, setPlayersFilter] = useState("");
  const [backupNotice, setBackupNotice] = useState(false);

  const selected = servers.find((server) => server.id === selectedId) ?? servers[0];
  const filtered = useMemo(() => servers.filter((server) => {
    const matchesSearch = [server.name, server.id, server.address, server.software].some((value) => value.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (filter === "All" || server.status === filter);
  }), [servers, search, filter]);

  function announce(action: string, server = selected) {
    onToast(action, server.name + " · Demo only — no real Minecraft process was changed.");
  }

  function power(action: "Start" | "Stop" | "Restart") {
    if (!selected) return;
    setServers((current) => current.map((server) => server.id === selected.id
      ? { ...server, status: action === "Stop" ? "Offline" : "Online", players: action === "Stop" ? 0 : server.players }
      : server));
    announce(action + " request queued");
  }

  function createServer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const safeName = name.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
    const server: GameServer = {
      id: "mc-" + (1010 + servers.length),
      name: safeName,
      address: safeName + ".aureone.cloud",
      port: 25565 + servers.length,
      software,
      version,
      status: "Installing",
      players: 0,
      maxPlayers: 100,
      cpu: 0,
      memory: 0,
      ram: Number(ram),
      disk: 40,
      diskUsed: 0,
      node: "mum-node-01",
      uptime: "—",
    };
    setServers((current) => [server, ...current]);
    setSelectedId(server.id);
    setTab("Overview");
    setCreating(false);
    setName("");
    onToast("Minecraft server added", "Prototype record only. A game-server deployment service is not connected yet.");
  }

  function sendConsole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = command.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString("en-GB", { hour12: false });
    setConsoleLines((current) => [...current, "[" + now + "] [Server thread/INFO]: > " + clean, "[" + now + "] [Panel/INFO]: Demo console — command was not sent to a live server."]);
    setCommand("");
  }

  if (!selected) return null;

  return <div className="minecraft-hub">
    {!tab || tab === "Overview" && selectedId === "" ? null : null}
    <PageTitle title="Minecraft hosting" detail="Deploy and manage Minecraft Java servers, game proxies and player communities." action={<McButton tone="primary" onClick={() => setCreating(true)}><Plus size={15} /> Create game server</McButton>} />

    <div className="mc-summary-grid">
      <Metric label="Game servers" value={String(servers.length).padStart(2, "0")} detail="Across your cloud nodes" icon={Gamepad2} />
      <Metric label="Online players" value={String(servers.reduce((sum, server) => sum + (server.status === "Online" ? server.players : 0), 0))} detail="Across running instances" icon={Users} />
      <Metric label="Allocated memory" value={servers.reduce((sum, server) => sum + server.ram, 0) + " GB"} detail="Game server allocations" icon={MemoryStick} />
      <Metric label="Online servers" value={String(servers.filter((server) => server.status === "Online").length)} detail="Live status from demo data" icon={Activity} />
    </div>

    <div className="mc-main-grid">
      <section className="mc-card mc-server-list">
        <div className="mc-section-head"><div><h2>Your game servers</h2><p>Manage your Minecraft instances</p></div><span className="mc-count">{servers.length} total</span></div>
        <div className="mc-toolbar"><label className="mc-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search servers..." /></label><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Online</option><option>Offline</option><option>Installing</option><option>Suspended</option></select></div>
        <div className="mc-server-items">{filtered.map((server) => <button key={server.id} className={"mc-server-row " + (selectedId === server.id ? "selected" : "")} onClick={() => { setSelectedId(server.id); setTab("Overview"); }}>
          <span className="mc-cube"><Gamepad2 size={18} /></span><span className="mc-server-copy"><strong>{server.name}</strong><small>{server.software} {server.version} <i /> {server.address}</small><span className="mc-server-meta"><Status value={server.status} /> <span><Users size={12} /> {server.players}/{server.maxPlayers}</span></span></span><ChevronRight size={16} className="mc-row-arrow" />
        </button>)}{filtered.length === 0 && <div className="mc-empty">No servers match this search.</div>}</div>
        <div className="mc-list-foot"><span>Showing {filtered.length} of {servers.length} servers</span><span><i /> Demo data</span></div>
      </section>

      <section className="mc-card mc-selected-card">
        <div className="mc-selected-head"><div><span className="mc-eyebrow">SELECTED SERVER</span><h2>{selected.name}</h2><span className="mc-address">{selected.address}:{selected.port}</span></div><Status value={selected.status} /></div>
        <div className="mc-server-art"><div className="mc-world-grid" /><div className="mc-pickaxe"><Gamepad2 size={43} /></div><div className="mc-art-label"><span>{selected.software.toUpperCase()}</span><strong>{selected.version}</strong></div></div>
        <div className="mc-selected-stats"><div><span>Players online</span><strong>{selected.players} <small>/ {selected.maxPlayers}</small></strong></div><div><span>Uptime</span><strong>{selected.uptime}</strong></div><div><span>Node</span><strong>{selected.node}</strong></div></div>
        <div className="mc-control-row">
          <McButton tone="primary" onClick={() => power("Start")}><Play size={14} /> Start</McButton>
          <McButton onClick={() => power("Restart")}><RefreshCw size={14} /> Restart</McButton>
          <McButton tone="danger" onClick={() => power("Stop")}><Power size={14} /> Stop</McButton>
        </div>
        <div className="mc-address-row"><span>Server address</span><button onClick={() => onToast("Server address copied", selected.address + ":" + selected.port)}><Copy size={13} /> Copy address</button></div>
      </section>
    </div>

    <section className="mc-card mc-detail-card">
      <div className="mc-tabs">{(["Overview", "Console", "Players", "Software", "Backups", "Schedules", "Files", "Settings"] as Tab[]).map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item === "Console" && <TerminalSquare size={14} />}{item === "Players" && <Users size={14} />}{item === "Software" && <Code2 size={14} />}{item === "Backups" && <Archive size={14} />}{item === "Schedules" && <Clock3 size={14} />}{item === "Files" && <FileText size={14} />}{item === "Settings" && <Settings2 size={14} />}{item}</button>)}</div>
      {tab === "Overview" && <div className="mc-tab-content">
        <div className="mc-resource-grid"><div className="mc-resource"><div><span><Cpu size={15} /> CPU usage</span><strong>{selected.cpu}%</strong></div><Bar value={selected.cpu} /></div><div className="mc-resource"><div><span><MemoryStick size={15} /> Memory usage</span><strong>{selected.memory}% <small>of {selected.ram} GB</small></strong></div><Bar value={selected.memory} kind="green" /></div><div className="mc-resource"><div><span><HardDrive size={15} /> Disk usage</span><strong>{selected.diskUsed}% <small>of {selected.disk} GB</small></strong></div><Bar value={selected.diskUsed} kind="orange" /></div></div>
        <div className="mc-info-grid"><div><span>Server ID</span><strong>{selected.id}</strong></div><div><span>Server software</span><strong>{selected.software} {selected.version}</strong></div><div><span>Allocation</span><strong>{selected.port}/TCP</strong></div><div><span>Node location</span><strong>{selected.node}</strong></div></div>
      </div>}
      {tab === "Console" && <div className="mc-tab-content"><div className="mc-console-top"><span><i /> LIVE CONSOLE PREVIEW</span><button onClick={() => setConsoleLines(consoleSeed)}><RefreshCw size={13} /> Clear view</button></div><div className="mc-console-output">{consoleLines.map((line, index) => <div key={index} className={line.includes("Demo console") ? "dim-line" : ""}>{line}</div>)}</div><form className="mc-console-input" onSubmit={sendConsole}><span>&gt;</span><input value={command} onChange={(event) => setCommand(event.target.value)} placeholder="Enter a Minecraft console command..." /><button type="submit"><Play size={14} /> Send</button></form><p className="mc-demo-note"><Shield size={13} /> Console is simulated. Commands are not sent to a real server.</p></div>}
      {tab === "Players" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Online players</h2><p>{selected.players} of {selected.maxPlayers} player slots in use</p></div><label className="mc-search narrow"><Search size={14} /><input value={playersFilter} onChange={(event) => setPlayersFilter(event.target.value)} placeholder="Find player..." /></label></div><div className="mc-player-list">{players.filter((player) => player.name.toLowerCase().includes(playersFilter.toLowerCase())).map((player) => <div className="mc-player-row" key={player.uuid}><div className="mc-player-avatar">{player.name.slice(0, 1)}</div><div className="mc-player-name"><strong>{player.name}</strong><small>{player.uuid}</small></div><span className="mc-ping"><Wifi size={13} /> {player.ping} ms</span><span className="mc-player-time">{player.joined}</span><button className="mc-mini-btn" onClick={() => onToast("Player action unavailable", "Kick and moderation controls require an authenticated RCON/API connection.")}>Manage</button></div>)}</div></div>}
      {tab === "Software" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Server software</h2><p>Runtime configuration for this game server</p></div><span className="mc-tag"><Check size={12} /> Installed profile</span></div><div className="mc-software-grid"><div className="mc-software-icon"><Code2 size={25} /></div><div><strong>{selected.software}</strong><p>Minecraft Java server · {selected.version}</p><small>Software replacement and version changes will be applied through a controlled reinstall workflow.</small></div><McButton onClick={() => onToast("Software manager", "The installer and version catalog will be connected in the deployment backend.")}>Change software <ArrowUpRight size={13} /></McButton></div><div className="mc-info-grid"><div><span>Java runtime</span><strong>Java 21 (sample)</strong></div><div><span>Startup profile</span><strong>Managed by panel</strong></div><div><span>Server type</span><strong>Java Edition</strong></div><div><span>Auto-restart</span><strong>Enabled (sample)</strong></div></div></div>}
      {tab === "Backups" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Backups & snapshots</h2><p>Protect worlds and server configuration</p></div><McButton tone="primary" onClick={() => { setBackupNotice(true); onToast("Backup queued", "A real backup requires storage and node-agent integration."); }}><Plus size={14} /> Create backup</McButton></div><div className="mc-backup-list"><div className="mc-backup-row"><span className="mc-backup-icon"><Archive size={16} /></span><div><strong>automatic-world-backup</strong><small>Today · 09:30 · 2.4 GB</small></div><Status value="Completed" /><button className="mc-mini-btn" onClick={() => onToast("Restore unavailable", "Restore will be enabled after snapshot integration.")}>Restore</button></div><div className="mc-backup-row"><span className="mc-backup-icon"><Archive size={16} /></span><div><strong>pre-plugin-update</strong><small>Yesterday · 21:10 · 2.1 GB</small></div><Status value="Completed" /><button className="mc-mini-btn" onClick={() => onToast("Download unavailable", "Backup storage integration is not configured.")}>Download</button></div>{backupNotice && <div className="mc-inline-notice"><Check size={13} /> Backup request added to the local demo state.</div>}</div></div>}
      {tab === "Schedules" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Scheduled tasks</h2><p>Automate routine server maintenance</p></div><McButton tone="primary" onClick={() => onToast("New schedule", "Task scheduler will connect to a trusted job runner.")}><Plus size={14} /> Add schedule</McButton></div><div className="mc-schedule-list"><div><span className="mc-schedule-icon"><Clock3 size={16} /></span><div><strong>Daily world backup</strong><small>Every day at 03:00 · Asia/Kolkata</small></div><span className="mc-tag"><Circle size={7} /> Active</span><button className="mc-mini-btn" onClick={() => onToast("Schedule editor", "Schedule configuration is a prototype.")}>Edit</button></div><div><span className="mc-schedule-icon"><RefreshCw size={16} /></span><div><strong>Daily restart</strong><small>Every day at 05:00 · Asia/Kolkata</small></div><span className="mc-tag"><Circle size={7} /> Active</span><button className="mc-mini-btn" onClick={() => onToast("Schedule editor", "Schedule configuration is a prototype.")}>Edit</button></div></div></div>}
      {tab === "Files" && <div className="mc-tab-content"><div className="mc-placeholder"><FileCode2 size={25} /><h3>Server file manager</h3><p>Browse worlds, plugins, mods, configs and logs. Secure file operations will be provided by the node agent.</p><McButton onClick={() => onToast("File manager not connected", "No server filesystem is exposed by this frontend prototype.")}>File manager roadmap <ArrowUpRight size={13} /></McButton></div></div>}
      {tab === "Settings" && <div className="mc-tab-content"><div className="mc-info-grid"><div><span>Server name</span><strong>{selected.name}</strong></div><div><span>Player slots</span><strong>{selected.maxPlayers}</strong></div><div><span>Memory limit</span><strong>{selected.ram} GB</strong></div><div><span>Port allocation</span><strong>{selected.port}/TCP</strong></div></div><div className="mc-setting-warning"><Shield size={16} /><span>Destructive actions such as reinstall, world deletion and server removal will require confirmation and backend authorization.</span></div></div>}
    </section>

    {creating && <div className="mc-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreating(false); }}><form className="mc-modal" onSubmit={createServer}><div className="mc-modal-head"><div><h2>Create Minecraft server</h2><p>Choose the game runtime and resources for a new server.</p></div><button type="button" onClick={() => setCreating(false)}><X size={17} /></button></div><label>Server name<input required minLength={3} maxLength={32} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. survival-smp" /></label><div className="mc-form-two"><label>Software<select value={software} onChange={(event) => setSoftware(event.target.value)}>{softwareOptions.map((item) => <option key={item}>{item}</option>)}</select></label><label>Game version<select value={version} onChange={(event) => setVersion(event.target.value)}>{versionOptions.map((item) => <option key={item}>{item}</option>)}</select></label></div><label>Memory allocation<select value={ram} onChange={(event) => setRam(event.target.value)}><option value="2">2 GB</option><option value="4">4 GB</option><option value="6">6 GB</option><option value="8">8 GB</option><option value="12">12 GB</option><option value="16">16 GB</option><option value="24">24 GB</option></select></label><div className="mc-modal-note"><Sparkles size={14} /> Paper and Purpur are great general-purpose choices. Fabric and Forge support modded servers.</div><div className="mc-modal-actions"><McButton onClick={() => setCreating(false)}>Cancel</McButton><button className="mc-button primary" type="submit"><Plus size={14} /> Create server</button></div><p className="mc-demo-note"><Shield size={13} /> Demo UI only: this does not provision a real Minecraft server.</p></form></div>}
  </div>;
}
