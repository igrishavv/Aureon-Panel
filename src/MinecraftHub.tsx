import { useEffect, useMemo, useState } from "react";
import {
  Archive, ChevronLeft, ChevronRight, Circle, Clock3,
  Code2, Cpu, FileCode2, FileText, Gamepad2, HardDrive,
  MemoryStick, Play, Plus, Power, RefreshCw, Search, Settings2,
  Shield, TerminalSquare, Users, Wifi, X,
} from "lucide-react";
import {
  createServerBackup, getServerResources, getServerWebsocket, listPterodactylServers,
  listServerBackups, listServerFiles, listServerSchedules, sendPowerAction,
  sendServerCommand, type PterodactylBackup, type PterodactylFile,
  type PterodactylResources, type PterodactylSchedule, type PterodactylServer,
} from "./services/pterodactyl";
import "./minecraft.css";

type ServerStatus = "Online" | "Offline" | "Starting" | "Stopping" | "Installing" | "Suspended" | "Unknown";
type Tab = "Console" | "Overview" | "Files" | "Plugins" | "Players" | "Backups" | "Schedules" | "Settings";

type GameServer = PterodactylServer & {
  status: ServerStatus;
  cpu: number | null;
  memory: number | null;
  memoryUsedGb: number | null;
  ram: number | null;
  diskUsed: number | null;
  diskUsedGb: number | null;
  disk: number | null;
  lastUpdated: number | null;
};

function normaliseStatus(value: string): ServerStatus {
  const status = value.toLowerCase();
  if (status === "running" || status === "online") return "Online";
  if (status === "offline" || status === "stopped") return "Offline";
  if (status === "starting") return "Starting";
  if (status === "stopping") return "Stopping";
  if (status === "installing" || status === "install_failed") return "Installing";
  if (status === "suspended" || status === "is_suspended") return "Suspended";
  return "Unknown";
}

function withResources(server: PterodactylServer, resource: PterodactylResources): GameServer {
  const memoryLimit = resource.memoryLimitBytes || server.memoryLimitMb * 1024 * 1024;
  const diskLimit = resource.diskLimitBytes || server.diskLimitMb * 1024 * 1024;
  return {
    ...server,
    status: server.suspended ? "Suspended" : server.installing ? "Installing" : normaliseStatus(resource.state || server.status),
    cpu: Number.isFinite(resource.cpuPercent) ? resource.cpuPercent : null,
    memory: memoryLimit > 0 ? Math.min(100, resource.memoryBytes / memoryLimit * 100) : null,
    memoryUsedGb: resource.memoryBytes / (1024 ** 3),
    ram: memoryLimit > 0 ? memoryLimit / (1024 ** 3) : null,
    diskUsed: diskLimit > 0 ? Math.min(100, resource.diskBytes / diskLimit * 100) : null,
    diskUsedGb: resource.diskBytes / (1024 ** 3),
    disk: diskLimit > 0 ? diskLimit / (1024 ** 3) : null,
    lastUpdated: Date.now(),
  };
}

function initialServer(server: PterodactylServer): GameServer {
  return {
    ...server,
    status: server.suspended ? "Suspended" : server.installing ? "Installing" : normaliseStatus(server.status),
    cpu: null, memory: null, memoryUsedGb: null,
    ram: server.memoryLimitMb > 0 ? server.memoryLimitMb / 1024 : null,
    diskUsed: null, diskUsedGb: null,
    disk: server.diskLimitMb > 0 ? server.diskLimitMb / 1024 : null,
    lastUpdated: null,
  };
}

function Status({ value }: { value: string }) {
  return <span className={"mc-status " + value.toLowerCase()}><i />{value}</span>;
}

function Bar({ value, kind = "purple" }: { value: number | null; kind?: string }) {
  return <div className={"mc-bar " + kind}><span style={{ width: Math.max(0, Math.min(100, value ?? 0)) + "%" }} /></div>;
}

function PageTitle({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <div className="mc-page-title"><div><span className="mc-eyebrow">MINECRAFT HOSTING</span><h1>{title}</h1><p>{detail}</p></div>{action}</div>;
}

function McButton({ children, onClick, tone = "normal" }: { children: React.ReactNode; onClick: () => void; tone?: "normal" | "primary" | "danger" }) {
  return <button type="button" className={"mc-button " + tone} onClick={onClick}>{children}</button>;
}

function bytes(value: number): string {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)));
  return (value / Math.pow(1024, index)).toFixed(index > 1 ? 2 : 0) + " " + units[index];
}

function displayNumber(value: number | null, suffix = ""): string {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(1) + suffix;
}

function unwrapAttributes<T>(items: T[]): T[] {
  return items.map((item) => {
    if (item && typeof item === "object" && "attributes" in (item as object)) {
      return (item as unknown as { attributes: T }).attributes;
    }
    return item;
  });
}

export default function MinecraftHub({
  onToast,
  canUseLiveBridge,
}: {
  onToast: (title: string, message?: string) => void;
  canUseLiveBridge: boolean;
}) {
  const [servers, setServers] = useState<GameServer[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("Console");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [connection, setConnection] = useState<"connecting" | "connected" | "disconnected">("connecting");
  const [connectionMessage, setConnectionMessage] = useState("Checking the Pterodactyl bridge…");
  const [loading, setLoading] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [consoleLines, setConsoleLines] = useState<string[]>([]);
  const [command, setCommand] = useState("");
  const [socketState, setSocketState] = useState<"connecting" | "connected" | "disconnected">("disconnected");
  const [files, setFiles] = useState<PterodactylFile[]>([]);
  const [filePath, setFilePath] = useState("/");
  const [backups, setBackups] = useState<PterodactylBackup[]>([]);
  const [schedules, setSchedules] = useState<PterodactylSchedule[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState("");
  const [busyAction, setBusyAction] = useState("");

  const selected = servers.find((server) => server.identifier === selectedId) ?? null;
  const filtered = useMemo(() => servers.filter((server) => {
    const matchesSearch = [server.name, server.identifier, server.address, server.node, server.software]
      .some((value) => value.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (filter === "All" || server.status === filter);
  }), [servers, search, filter]);

  async function refreshServers(showSpinner = true) {
    if (!canUseLiveBridge) {
      setConnection("disconnected");
      setConnectionMessage("Live server access is available to administrators only.");
      setServers([]);
      return;
    }
    if (showSpinner) setLoading(true);
    try {
      const sourceServers = await listPterodactylServers();
      const hydrated = await Promise.all(sourceServers.map(async (server) => {
        try {
          const stats = await getServerResources(server.identifier);
          return withResources(server, stats);
        } catch {
          return initialServer(server);
        }
      }));
      setServers(hydrated);
      setSelectedId((current) => hydrated.some((server) => server.identifier === current)
        ? current
        : hydrated[0]?.identifier ?? "");
      setConnection("connected");
      setConnectionMessage("Connected to Pterodactyl · resource data refreshes every 10 seconds.");
    } catch (error) {
      setConnection("disconnected");
      setConnectionMessage(error instanceof Error ? error.message : "Could not connect to Pterodactyl.");
      setServers([]);
      setSelectedId("");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (!active) return;
      await refreshServers(false);
    };
    setLoading(true);
    void refreshServers(true);
    const interval = window.setInterval(refresh, 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [canUseLiveBridge, refreshCounter]);

  useEffect(() => {
    if (!detailsOpen || !selected || !canUseLiveBridge) {
      setSocketState("disconnected");
      return;
    }
    const activeServer = selected;

    let disposed = false;
    let socket: WebSocket | null = null;

    const sendSocketEvent = (event: string, args: unknown[] = [null]) => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event, args }));
    };

    const applySocketStats = (raw: string) => {
      try {
        const value = JSON.parse(raw) as Record<string, unknown>;
        const network = (value.network || {}) as Record<string, unknown>;
        const resources: PterodactylResources = {
          state: String(value.state || "unknown"),
          cpuPercent: Number(value.cpu_absolute || 0),
          memoryBytes: Number(value.memory_bytes || 0),
          memoryLimitBytes: Number(value.memory_limit_bytes || 0),
          diskBytes: Number(value.disk_bytes || 0),
          diskLimitBytes: Number(value.disk_limit_bytes || 0),
          networkRxBytes: Number(network.rx_bytes || 0),
          networkTxBytes: Number(network.tx_bytes || 0),
        };
        setServers((current) => current.map((server) => server.identifier === activeServer.identifier
          ? withResources(server, resources)
          : server));
      } catch {
        // Ignore malformed or partial stats frames; the next WebSocket frame will resync.
      }
    };

    async function renewSocketToken() {
      try {
        const credentials = await getServerWebsocket(activeServer.identifier);
        if (!disposed) sendSocketEvent("auth", [credentials.token]);
      } catch (error) {
        if (!disposed) {
          setSocketState("disconnected");
          onToast("Console authentication failed", error instanceof Error ? error.message : "Could not refresh the console token.");
        }
      }
    }

    async function connect() {
      try {
        const credentials = await getServerWebsocket(activeServer.identifier);
        if (disposed) return;
        socket = new WebSocket(credentials.socket);
        setSocketState("connecting");
        socket.onopen = () => {
          if (disposed || !socket) return;
          socket.send(JSON.stringify({ event: "auth", args: [credentials.token] }));
        };
        socket.onmessage = (message) => {
          if (disposed) return;
          try {
            const event = JSON.parse(String(message.data)) as { event?: string; args?: unknown[] };
            const first = event.args?.[0];
            if (event.event === "auth success") {
              setSocketState("connected");
              sendSocketEvent("send stats");
              sendSocketEvent("send logs");
            } else if (event.event === "console output" && typeof first === "string") {
              setConsoleLines((current) => [...current, first].slice(-500));
            } else if (event.event === "stats" && typeof first === "string") {
              applySocketStats(first);
            } else if (event.event === "status" && typeof first === "string") {
              setServers((current) => current.map((server) => server.identifier === activeServer.identifier
                ? { ...server, status: normaliseStatus(first) }
                : server));
            } else if (event.event === "token expiring" || event.event === "token expired") {
              void renewSocketToken();
            }
          } catch {
            // Ignore non-JSON messages from the upstream socket.
          }
        };
        socket.onerror = () => setSocketState("disconnected");
        socket.onclose = () => {
          if (!disposed) setSocketState("disconnected");
        };
      } catch (error) {
        setSocketState("disconnected");
        setConsoleLines((current) => [...current, "Console unavailable: " + (error instanceof Error ? error.message : "connection failed")]);
      }
    }

    void connect();
    return () => {
      disposed = true;
      if (socket && socket.readyState < WebSocket.CLOSING) socket.close(1000, "Server view changed");
    };
  }, [selected?.identifier, detailsOpen, canUseLiveBridge]);

  useEffect(() => {
    if (!selected || !detailsOpen) return;
    const activeServer = selected;
    let cancelled = false;
    setTabError("");
    setTabLoading(false);

    async function loadTab() {
      setTabLoading(true);
      try {
        if (tab === "Files") {
          const payload = await listServerFiles(activeServer.identifier, filePath);
          if (!cancelled) setFiles(unwrapAttributes(payload));
        } else if (tab === "Plugins") {
          const directory = /fabric|forge/i.test(activeServer.software) ? "/mods" : "/plugins";
          const payload = await listServerFiles(activeServer.identifier, directory);
          if (!cancelled) {
            setFiles(unwrapAttributes(payload));
            setFilePath(directory);
          }
        } else if (tab === "Backups") {
          const payload = await listServerBackups(activeServer.identifier);
          if (!cancelled) setBackups(unwrapAttributes(payload));
        } else if (tab === "Schedules") {
          const payload = await listServerSchedules(activeServer.identifier);
          if (!cancelled) setSchedules(unwrapAttributes(payload));
        }
      } catch (error) {
        if (!cancelled) setTabError(error instanceof Error ? error.message : "Unable to load this server section.");
      } finally {
        if (!cancelled) setTabLoading(false);
      }
    }

    void loadTab();
    return () => { cancelled = true; };
  }, [selected?.identifier, tab, filePath, refreshCounter]);

  async function powerServer(identifier: string, serverName: string, signal: "start" | "stop" | "restart") {
    setBusyAction(signal);
    try {
      await sendPowerAction(identifier, signal);
      onToast("Power action sent", serverName + " · " + signal.toUpperCase());
      window.setTimeout(() => setRefreshCounter((value) => value + 1), 1800);
    } catch (error) {
      onToast("Power action failed", error instanceof Error ? error.message : "Pterodactyl rejected the request.");
    } finally {
      setBusyAction("");
    }
  }

  async function power(signal: "start" | "stop" | "restart") {
    if (!selected) return;
    await powerServer(selected.identifier, selected.name, signal);
  }

  async function sendConsole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = command.trim();
    if (!selected || !clean) return;
    const activeServer = selected;
    try {
      await sendServerCommand(activeServer.identifier, clean);
      setCommand("");
    } catch (error) {
      onToast("Command failed", error instanceof Error ? error.message : "The command was not accepted.");
    }
  }

  async function makeBackup() {
    if (!selected) return;
    const activeServer = selected;
    setBusyAction("backup");
    try {
      await createServerBackup(activeServer.identifier, "Aureon manual backup");
      onToast("Backup requested", "Pterodactyl accepted the backup request.");
      setRefreshCounter((value) => value + 1);
    } catch (error) {
      onToast("Backup request failed", error instanceof Error ? error.message : "Pterodactyl rejected the request.");
    } finally {
      setBusyAction("");
    }
  }

  function openServer(server: GameServer, nextTab: Tab = "Console") {
    setSelectedId(server.identifier);
    setTab(nextTab);
    setDetailsOpen(true);
    setConsoleLines([]);
    setFilePath("/");
    setTabError("");
  }

  function openDirectory(file: PterodactylFile) {
    if (file.is_file) return;
    setFilePath((current) => (current === "/" ? "" : current) + "/" + file.name);
  }

  function parentDirectory() {
    const parts = filePath.split("/").filter(Boolean);
    parts.pop();
    setFilePath(parts.length ? "/" + parts.join("/") : "/");
  }

  if (!canUseLiveBridge) {
    return <div className="minecraft-hub">
      <PageTitle title="Minecraft Hosting" detail="Real server data is restricted to an administrator-connected Pterodactyl account." />
      <section className="mc-card mc-placeholder">
        <Shield size={28}/><h3>Server integration not assigned</h3>
        <p>Your customer account does not yet have a server mapping. Ask the administrator to connect your Pterodactyl user and assign your Minecraft servers.</p>
      </section>
    </div>;
  }

  return <div className="minecraft-hub">
    {!detailsOpen ? <>
      <PageTitle title="Minecraft Hosting" detail="Live server inventory, resources and management through Pterodactyl." action={<McButton tone="primary" onClick={() => onToast("Server provisioning", "Server creation requires the Pterodactyl Application API and configured egg/allocation templates.")}><Plus size={15}/> Create Minecraft Server</McButton>} />
      <section className={"mc-connection-banner " + connection}>
        <span className="mc-connection-led"/>
        <div className="mc-connection-copy"><strong>{connection === "connected" ? "Pterodactyl connected" : connection === "connecting" ? "Connecting to Pterodactyl" : "Pterodactyl disconnected"}</strong><small>{connectionMessage}</small></div>
        <button onClick={() => setRefreshCounter((value) => value + 1)} disabled={loading}><RefreshCw size={14}/> {loading ? "Refreshing" : "Refresh"}</button>
      </section>
      {connection !== "connected" && <section className="mc-card mc-connect-help"><div className="mc-connect-icon"><Shield size={19}/></div><div><strong>Connect your Pterodactyl account</strong><p>Configure the server-side Panel URL and Client API key, then paste the Aureon bridge token under Settings → Pterodactyl Integration. API keys stay on the VPS; the browser receives only live server data.</p></div></section>}
      <section className="mc-card mc-inventory-card">
        <div className="mc-section-head"><div><h2>Your game servers</h2><p>Server inventory returned by your Pterodactyl Client API account</p></div><span className="mc-count">{servers.length} servers</span></div>
        <div className="mc-toolbar"><label className="mc-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search servers..."/></label><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Online</option><option>Offline</option><option>Starting</option><option>Stopping</option><option>Installing</option><option>Suspended</option><option>Unknown</option></select></div>
        <div className="mc-list-head"><span>SERVER</span><span>STATUS</span><span>CPU</span><span>RAM</span><span>DISK</span><span>ACTIONS</span></div>
        <div className="mc-server-items">
          {filtered.map((server) => <article className="mc-server-list-row" key={server.identifier}>
            <button className="mc-server-identity" onClick={() => openServer(server)}>
              <span className="mc-cube"><Gamepad2 size={18}/></span>
              <span className="mc-server-copy"><strong>{server.name}</strong><small>{server.software}{server.version ? " · " + server.version : ""} <i/> {server.address ? server.address + (server.port ? ":" + server.port : "") : server.node}</small><span className="mc-server-meta"><Users size={12}/> Player count unavailable from the standard resource API</span></span>
            </button>
            <Status value={server.status}/>
            <div className="mc-row-resource"><span>{displayNumber(server.cpu, "%")}</span><Bar value={server.cpu}/></div>
            <div className="mc-row-resource"><span>{server.memoryUsedGb === null ? "—" : server.memoryUsedGb.toFixed(2) + " / " + displayNumber(server.ram) + " GB"}</span><Bar value={server.memory} kind="green"/></div>
            <div className="mc-row-resource"><span>{server.diskUsedGb === null ? "—" : server.diskUsedGb.toFixed(2) + " / " + displayNumber(server.disk) + " GB"}</span><Bar value={server.diskUsed} kind="orange"/></div>
            <div className="mc-row-actions"><button title="Open live console" onClick={() => openServer(server)}><TerminalSquare size={14}/></button><button title="Restart server" disabled={server.status !== "Online"} onClick={() => void powerServer(server.identifier, server.name, "restart")}><RefreshCw size={14}/></button><button title="More server controls" onClick={() => openServer(server, "Overview")}><span>•••</span></button></div>
          </article>)}
        </div>
        {!loading && filtered.length === 0 && <div className="mc-empty">{connection === "connected" ? "No Minecraft servers are assigned to this Pterodactyl account." : "No live inventory is available. Check the API bridge connection above."}</div>}
        <div className="mc-list-foot"><span>{loading ? "Refreshing inventory…" : "Showing " + filtered.length + " of " + servers.length + " servers"}</span><span className={connection === "connected" ? "mc-live-note" : ""}><i/> {connection === "connected" ? "LIVE PTERODACTYL DATA" : "NOT CONNECTED"}</span></div>
      </section>
    </> : <>
      <button className="mc-back-link" onClick={() => setDetailsOpen(false)}><ChevronLeft size={15}/> Minecraft Hosting</button>
      {selected && <>
        <div className="mc-detail-top">
          <div className="mc-detail-identity"><span className="mc-cube"><Gamepad2 size={20}/></span><div><span className="mc-eyebrow">{selected.software.toUpperCase()} SERVER · {selected.identifier}</span><h1>{selected.name}</h1><p>{selected.address ? selected.address + (selected.port ? ":" + selected.port : "") : selected.node} <i/> {selected.node}</p></div></div>
          <div className="mc-detail-actions"><Status value={selected.status}/><McButton onClick={() => void power("start")}><Play size={13}/> Start</McButton><McButton tone="primary" onClick={() => void power("restart")}><RefreshCw size={13}/> Restart</McButton><McButton tone="danger" onClick={() => void power("stop")}><Power size={13}/> Stop</McButton></div>
        </div>
        <section className="mc-card mc-detail-card">
          <div className="mc-tabs">{(["Console", "Overview", "Files", "Plugins", "Players", "Backups", "Schedules", "Settings"] as Tab[]).map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item === "Console" && <TerminalSquare size={14}/ >}{item === "Overview" && <Cpu size={14}/ >}{item === "Files" && <FileText size={14}/ >}{item === "Plugins" && <Code2 size={14}/ >}{item === "Players" && <Users size={14}/ >}{item === "Backups" && <Archive size={14}/ >}{item === "Schedules" && <Clock3 size={14}/ >}{item === "Settings" && <Settings2 size={14}/ >}{item}</button>)}</div>
          {tab === "Overview" && <div className="mc-tab-content">
            <div className="mc-resource-grid">
              <div className="mc-resource"><div><span><Cpu size={15}/> CPU usage</span><strong>{displayNumber(selected.cpu, "%")}</strong></div><Bar value={selected.cpu}/></div>
              <div className="mc-resource"><div><span><MemoryStick size={15}/> Memory usage</span><strong>{selected.memory === null ? "—" : displayNumber(selected.memory, "%")}</strong></div><Bar value={selected.memory} kind="green"/></div>
              <div className="mc-resource"><div><span><HardDrive size={15}/> Disk usage</span><strong>{selected.diskUsed === null ? "—" : displayNumber(selected.diskUsed, "%")}</strong></div><Bar value={selected.diskUsed} kind="orange"/></div>
            </div>
            <div className="mc-info-grid"><div><span>Server identifier</span><strong>{selected.identifier}</strong></div><div><span>UUID</span><strong>{selected.uuid}</strong></div><div><span>Node</span><strong>{selected.node}</strong></div><div><span>Memory limit</span><strong>{displayNumber(selected.ram)} GB</strong></div><div><span>Disk limit</span><strong>{displayNumber(selected.disk)} GB</strong></div><div><span>Last stats update</span><strong>{selected.lastUpdated ? new Date(selected.lastUpdated).toLocaleTimeString() : "Waiting for stats"}</strong></div></div>
            <div className="mc-inline-note"><Wifi size={14}/> Resource values come from Pterodactyl/Wings. Player count is not included in the standard resource endpoint.</div>
          </div>}
          {tab === "Console" && <div className="mc-tab-content">
            <div className="mc-console-top"><span className={socketState === "connected" ? "connected" : ""}><i/> {socketState === "connected" ? "LIVE WINGS CONSOLE" : "CONNECTING TO WINGS"}</span><button onClick={() => setConsoleLines([])}><X size={13}/> Clear view</button></div>
            <div className="mc-console-output">{consoleLines.length ? consoleLines.map((line,index)=><div key={index}>{line}</div>) : <div className="dim-line">{socketState === "connected" ? "Authenticated. Waiting for console output…" : "Waiting for a secure WebSocket connection to Wings…"}</div>}</div>
            <form className="mc-console-input" onSubmit={sendConsole}><span>&gt;</span><input value={command} onChange={(event)=>setCommand(event.target.value)} placeholder={socketState === "connected" ? "Send a server command…" : "Connect to console to send commands…"} disabled={selected.status !== "Online"}/><button type="submit" disabled={!command.trim() || selected.status !== "Online"}><Play size={14}/></button></form>
            <p className="mc-demo-note"><Shield size={13}/> Console data and commands are streamed through a short-lived Pterodactyl WebSocket token.</p>
          </div>}
          {tab === "Files" && <div className="mc-tab-content">
            <div className="mc-section-head"><div><h2>Server files</h2><p className="mc-path">{filePath}</p></div><div className="mc-file-toolbar"><button className="mc-mini-btn" onClick={parentDirectory} disabled={filePath === "/"}><ChevronLeft size={13}/> Parent</button><button className="mc-mini-btn" onClick={() => setRefreshCounter((value) => value + 1)}><RefreshCw size={13}/> Refresh</button></div></div>
            {tabLoading ? <div className="mc-empty">Loading directory…</div> : tabError ? <div className="mc-empty error">{tabError}</div> : <div className="mc-file-list">{files.map((file) => <button className="mc-file-row" key={file.name} onClick={() => openDirectory(file)} disabled={file.is_file}><span>{file.is_file ? <FileText size={15}/> : <FileCode2 size={15}/>}</span><strong>{file.name}</strong><small>{file.is_file ? bytes(file.size) : "Folder"}</small><ChevronRight size={14}/></button>)}</div>}
          </div>}
          {tab === "Plugins" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Plugin / mod files</h2><p>{/fabric|forge/i.test(selected.software) ? "/mods" : "/plugins"} · Read from the live server filesystem</p></div><McButton onClick={() => setRefreshCounter((value) => value + 1)}><RefreshCw size={13}/> Refresh</McButton></div>{tabLoading ? <div className="mc-empty">Loading plugin directory…</div> : tabError ? <div className="mc-empty error">{tabError}</div> : <div className="mc-file-list">{files.filter((file) => file.is_file).map((file) => <div className="mc-file-row static" key={file.name}><span><Code2 size={15}/></span><strong>{file.name}</strong><small>{bytes(file.size)}</small></div>)}{files.filter((file) => file.is_file).length === 0 && <div className="mc-empty">No files found in this server's plugin/mod directory.</div>}</div>}<p className="mc-demo-note"><Shield size={13}/> Installation and removal are not enabled until a controlled upload/permission workflow is configured.</p></div>}
          {tab === "Players" && <div className="mc-tab-content"><div className="mc-placeholder"><Users size={25}/><h3>Player list needs a Minecraft query source</h3><p>Pterodactyl's standard resource API provides CPU, memory, disk and network stats, but not online player names or ping. Add a server query/status integration to populate this section with real players.</p></div></div>}
          {tab === "Backups" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Backups</h2><p>Live backup inventory from Pterodactyl</p></div><McButton tone="primary" onClick={() => void makeBackup()}><Plus size={14}/> Create backup</McButton></div>{tabLoading ? <div className="mc-empty">Loading backups…</div> : tabError ? <div className="mc-empty error">{tabError}</div> : <div className="mc-backup-list">{backups.map((backup) => <div className="mc-backup-row" key={backup.uuid}><span className="mc-backup-icon"><Archive size={16}/></span><div><strong>{backup.name || backup.uuid}</strong><small>{backup.created_at ? new Date(backup.created_at).toLocaleString() : "Date unavailable"} · {bytes(backup.bytes)}</small></div><Status value={backup.is_successful ? "Completed" : "Pending"}/><span className="mc-backup-lock">{backup.is_locked ? "Locked" : ""}</span></div>)}{!backups.length && <div className="mc-empty">No backups are registered for this server.</div>}</div>}</div>}
          {tab === "Schedules" && <div className="mc-tab-content"><div className="mc-section-head"><div><h2>Scheduled tasks</h2><p>Schedules returned by Pterodactyl</p></div><McButton onClick={() => setRefreshCounter((value) => value + 1)}><RefreshCw size={13}/> Refresh</McButton></div>{tabLoading ? <div className="mc-empty">Loading schedules…</div> : tabError ? <div className="mc-empty error">{tabError}</div> : <div className="mc-schedule-list">{schedules.map((schedule) => <div key={schedule.id}><span className="mc-schedule-icon"><Clock3 size={16}/></span><div><strong>{schedule.name}</strong><small>{schedule.cron?.minute} {schedule.cron?.hour} {schedule.cron?.day_of_month} {schedule.cron?.month} {schedule.cron?.day_of_week} · {schedule.cron?.timezone}</small></div><span className={"mc-tag " + (schedule.is_active ? "" : "inactive")}><Circle size={7}/> {schedule.is_active ? "Active" : "Disabled"}</span></div>)}{!schedules.length && <div className="mc-empty">No schedules configured.</div>}</div>}</div>}
          {tab === "Settings" && <div className="mc-tab-content"><div className="mc-info-grid"><div><span>Server name</span><strong>{selected.name}</strong></div><div><span>Identifier</span><strong>{selected.identifier}</strong></div><div><span>Primary address</span><strong>{selected.address || "Not assigned"}</strong></div><div><span>Port</span><strong>{selected.port ?? "Not assigned"}</strong></div><div><span>Node</span><strong>{selected.node}</strong></div><div><span>Software source</span><strong>{selected.software}</strong></div></div><div className="mc-setting-warning"><Shield size={16}/><span>Reinstall, deletion, startup-variable changes and user permission changes require the corresponding Pterodactyl permissions and have not been enabled in this UI yet.</span></div></div>}
        </section>
      </>}
    </>}
    {busyAction && <div className="mc-action-busy"><RefreshCw size={14}/> {busyAction === "backup" ? "Requesting backup…" : "Sending " + busyAction + " request…"}</div>}
  </div>;
}
