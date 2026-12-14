import { useMemo, useState, type FormEvent } from "react";
import {
  Activity, AlertTriangle, Check, CircleDollarSign, Cloud, Cpu, Database,
  FileText, HardDrive, LifeBuoy, LockKeyhole, Plus, RefreshCw, Server,
  ShieldCheck, Ticket, Users, X, Zap,
} from "lucide-react";
import { initialInstances, nodes, tickets } from "./data";
import {
  createAccountRecord, getEffectivePermissions, hasPermission, loadAccounts,
  PERMISSIONS, ROLE_DEFINITIONS, saveAccounts, sha256Hex, updateAccountPermission,
  type AuthAccount, type Permission, type Role,
} from "./permissions";
import "./admin.css";

type AdminTab = "overview" | "nodes" | "servers" | "users" | "billing" | "support";

const tabDefinitions: { id: AdminTab; label: string; permission: Permission; icon: typeof ShieldCheck }[] = [
  { id: "overview", label: "Overview & Perms", permission: "admin.access", icon: ShieldCheck },
  { id: "nodes", label: "Nodes", permission: "nodes.manage", icon: Server },
  { id: "servers", label: "All Servers", permission: "servers.manage", icon: Cloud },
  { id: "users", label: "Users & Perms", permission: "users.manage", icon: Users },
  { id: "billing", label: "Billing & Invoices", permission: "billing.manage", icon: CircleDollarSign },
  { id: "support", label: "Support Queue", permission: "tickets.manage", icon: Ticket },
];

const permissionDescriptions: Record<Permission, string> = {
  "admin.access": "Open the dedicated administration workspace.",
  "nodes.manage": "View and operate virtualization nodes.",
  "servers.manage": "Manage all VPS and Minecraft servers.",
  "users.manage": "Create accounts and change user permissions.",
  "billing.manage": "View invoices and manage billing records.",
  "tickets.manage": "Assign, update and resolve support tickets.",
};

const allServers = [
  { id: "mc-1008", name: "Thunder SMP", type: "Minecraft", node: "mum-node-01", status: "Online", address: "play.thunderclouds.bond" },
  { id: "mc-1007", name: "Draconic SMP", type: "Minecraft", node: "mum-node-01", status: "Online", address: "draconic.aureon.cloud" },
  { id: "ac-vm-2048", name: "Aureon-Node-01", type: "VPS", node: "mum-node-01", status: "Running", address: "103.174.82.41" },
  { id: "ac-vm-2047", name: "Web-Server", type: "VPS", node: "del-node-02", status: "Running", address: "103.174.82.42" },
];

const invoices = [
  { id: "INV-7842", customer: "Rishav Yadav", service: "Minecraft Server (Pro)", amount: "₹399.00", status: "Paid" },
  { id: "INV-7691", customer: "Rishav Yadav", service: "VPS (32 GB)", amount: "₹1,299.00", status: "Paid" },
  { id: "INV-7622", customer: "Aarav Sharma", service: "Minecraft Server", amount: "₹249.00", status: "Due" },
];

type Props = {
  currentUser: AuthAccount;
  accounts: AuthAccount[];
  onAccountsChanged: (accounts: AuthAccount[]) => void;
  onToast: (title: string, message?: string) => void;
};

export default function AdminPanel({ currentUser, accounts, onAccountsChanged, onToast }: Props) {
  const [requestedTab, setRequestedTab] = useState<AdminTab>("overview");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState<Role>("support_moderator");
  const [formError, setFormError] = useState("");

  const visibleTabs = useMemo(
    () => tabDefinitions.filter((tab) => hasPermission(currentUser, tab.permission)),
    [currentUser],
  );
  const activeTab = visibleTabs.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : visibleTabs[0]?.id ?? "overview";
  const permissions = getEffectivePermissions(currentUser);

  function refreshAccounts() {
    const updated = loadAccounts();
    onAccountsChanged(updated);
  }

  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const email = userEmail.trim().toLowerCase();
    if (userName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email) || userPassword.length < 10) {
      setFormError("Enter a name, valid email and password with at least 10 characters.");
      return;
    }
    if (accounts.some((account) => account.email === email)) {
      setFormError("An account with this email already exists.");
      return;
    }
    const created = createAccountRecord(userName, email, sha256Hex(userPassword), userRole);
    const next = [...accounts, created];
    saveAccounts(next);
    onAccountsChanged(next);
    setUserName("");
    setUserEmail("");
    setUserPassword("");
    onToast("Account created", ROLE_DEFINITIONS[userRole].label + " account added on this browser.");
  }

  function changePermission(account: AuthAccount, permission: Permission, enabled: boolean) {
    if (account.role === "super_admin") {
      onToast("Protected role", "Super Admin permissions cannot be changed from this local panel.");
      return;
    }
    const next = updateAccountPermission(accounts, account.id, permission, enabled);
    saveAccounts(next);
    onAccountsChanged(next);
  }

  function demoAction(action: string, item: string) {
    onToast(action, item + " · Admin UI prototype; connect the backend to perform this operation.");
  }

  if (!hasPermission(currentUser, "admin.access")) {
    return <section className="admin-denied"><LockKeyhole size={24}/><h2>Admin access required</h2><p>Your account does not have permission to view this area.</p></section>;
  }

  return <div className="admin-panel">
    <div className="admin-page-heading">
      <div><span className="admin-eyebrow">AUREON CLOUD / ADMINISTRATION</span><h1>Admin Panel</h1><p>Manage your hosting platform, users, nodes, services and operations.</p></div>
      <div className="admin-current-user"><span className="admin-avatar">{currentUser.name.split(/\s+/).map((part) => part[0]).slice(0,2).join("").toUpperCase()}</span><div><strong>{currentUser.name}</strong><small>{ROLE_DEFINITIONS[currentUser.role].label}</small></div></div>
    </div>

    <nav className="admin-tabs" aria-label="Administration sections">
      {visibleTabs.map((tab) => {
        const Icon = tab.icon;
        return <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setRequestedTab(tab.id)}><Icon size={15}/>{tab.label}</button>;
      })}
    </nav>

    {activeTab === "overview" && <div className="admin-content">
      <div className="admin-stat-grid">
        <div className="admin-stat"><span><Server size={16}/> Total VPS</span><strong>{initialInstances.length}</strong><small>Sample inventory</small></div>
        <div className="admin-stat"><span><Cloud size={16}/> Game servers</span><strong>3</strong><small>Minecraft and proxy services</small></div>
        <div className="admin-stat"><span><Users size={16}/> Accounts</span><strong>{accounts.length}</strong><small>Browser-local account directory</small></div>
        <div className="admin-stat"><span><Activity size={16}/> Nodes</span><strong>{nodes.length}</strong><small>Sample node inventory</small></div>
      </div>
      <div className="admin-columns">
        <section className="admin-card">
          <div className="admin-card-heading"><div><h2>Your role</h2><p>{ROLE_DEFINITIONS[currentUser.role].description}</p></div><span className="admin-role-pill">{ROLE_DEFINITIONS[currentUser.role].label}</span></div>
          <div className="admin-permission-list">{PERMISSIONS.map((permission) => <div key={permission} className="admin-permission-row"><span><strong>{permission}</strong><small>{permissionDescriptions[permission]}</small></span><span className={permissions[permission] ? "permission-state granted" : "permission-state denied"}>{permissions[permission] ? <Check size={12}/> : <X size={12}/>} {permissions[permission] ? "Granted" : "Denied"}</span></div>)}</div>
        </section>
        <section className="admin-card">
          <div className="admin-card-heading"><div><h2>Role templates</h2><p>Default permission sets used for new accounts.</p></div><ShieldCheck size={19}/></div>
          {Object.entries(ROLE_DEFINITIONS).map(([key, role]) => <div className="admin-role-row" key={key}><div><strong>{role.label}</strong><small>{role.description}</small></div><span>{role.permissions.length} permissions</span></div>)}
          <div className="admin-inline-note"><AlertTriangle size={14}/> This is browser-local access control for the prototype, not a production security boundary.</div>
        </section>
      </div>
    </div>}

    {activeTab === "nodes" && hasPermission(currentUser, "nodes.manage") && <div className="admin-content">
      <div className="admin-section-heading"><div><h2>Virtualization nodes</h2><p>Node health and capacity overview.</p></div><button className="admin-action primary" onClick={() => demoAction("Register node", "New virtualization node")}><Plus size={14}/> Register node</button></div>
      <div className="admin-node-grid">{nodes.map((node) => <article className="admin-card admin-node" key={node.name}><div className="admin-card-heading"><div><h2>{node.name}</h2><p>{node.location} · {node.hypervisor}</p></div><span className={node.status === "Healthy" ? "admin-status good" : "admin-status warning"}>{node.status}</span></div><div className="admin-node-meters"><label>CPU <strong>{node.cpu}%</strong><i><b style={{width: node.cpu + "%"}}/></i></label><label>Memory <strong>{node.memory}%</strong><i><b style={{width: node.memory + "%"}}/></i></label><label>Storage <strong>{node.disk}%</strong><i><b style={{width: node.disk + "%"}}/></i></label></div><div className="admin-node-actions"><span>{node.instances} instances</span><button onClick={() => demoAction("Node details", node.name)}>Details</button><button onClick={() => demoAction("Drain node", node.name)}>Drain</button></div></article>)}</div>
    </div>}

    {activeTab === "servers" && hasPermission(currentUser, "servers.manage") && <div className="admin-content"><div className="admin-section-heading"><div><h2>All servers</h2><p>Combined VPS and Minecraft service inventory.</p></div><button className="admin-action primary" onClick={() => demoAction("Create service", "New VPS or Minecraft server")}><Plus size={14}/> Create service</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>SERVER</th><th>TYPE</th><th>NODE</th><th>ADDRESS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{allServers.map((server) => <tr key={server.id}><td><strong>{server.name}</strong><small>{server.id}</small></td><td>{server.type}</td><td>{server.node}</td><td className="admin-mono">{server.address}</td><td><span className="admin-status good">{server.status}</span></td><td><button onClick={() => demoAction("Restart", server.name)}>Restart</button><button onClick={() => demoAction("Suspend", server.name)}>Suspend</button></td></tr>)}</tbody></table></div></div>}

    {activeTab === "users" && hasPermission(currentUser, "users.manage") && <div className="admin-content">
      <div className="admin-section-heading"><div><h2>Users & permissions</h2><p>Create role accounts and override individual permissions.</p></div><span className="admin-role-pill">{accounts.length} accounts</span></div>
      <section className="admin-card admin-create-user"><div className="admin-card-heading"><div><h2>Create account</h2><p>Passwords are SHA-256 hashed before being stored in this browser.</p></div><Plus size={18}/></div><form onSubmit={submitAccount} className="admin-user-form"><label>Display name<input value={userName} onChange={(event) => setUserName(event.target.value)} required minLength={2} placeholder="Team member"/></label><label>Email address<input type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} required placeholder="name@aureon.cloud"/></label><label>Role<select value={userRole} onChange={(event) => setUserRole(event.target.value as Role)}>{Object.entries(ROLE_DEFINITIONS).map(([key, role]) => <option key={key} value={key}>{role.label}</option>)}</select></label><label>Temporary password<input type="password" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} minLength={10} required placeholder="At least 10 characters"/></label><button type="submit" className="admin-action primary"><Plus size={14}/> Add account</button></form>{formError && <p className="admin-form-error">{formError}</p>}</section>
      <section className="admin-card"><div className="admin-card-heading"><div><h2>Account permission matrix</h2><p>Changes persist to localStorage on this browser.</p></div><LockKeyhole size={18}/></div><div className="admin-table-wrap"><table className="admin-table permissions-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th>{PERMISSIONS.map((permission) => <th key={permission}>{permission}</th>)}</tr></thead><tbody>{accounts.map((account) => <tr key={account.id}><td><strong>{account.name}</strong><small>{account.email}</small></td><td>{ROLE_DEFINITIONS[account.role].label}</td>{PERMISSIONS.map((permission) => <td key={permission}><input type="checkbox" aria-label={account.email + " " + permission} checked={getEffectivePermissions(account)[permission]} disabled={account.role === "super_admin"} onChange={(event) => changePermission(account, permission, event.target.checked)}/></td>)}</tr>)}</tbody></table></div></section>
    </div>}

    {activeTab === "billing" && hasPermission(currentUser, "billing.manage") && <div className="admin-content"><div className="admin-section-heading"><div><h2>Billing & invoices</h2><p>Platform invoice overview and payment status.</p></div><button className="admin-action primary" onClick={() => demoAction("Create invoice", "New customer invoice")}><Plus size={14}/> Create invoice</button></div><div className="admin-stat-grid"><div className="admin-stat"><span><CircleDollarSign size={16}/> Monthly revenue</span><strong>₹4.8L</strong><small>Sample figure</small></div><div className="admin-stat"><span><FileText size={16}/> Paid invoices</span><strong>2</strong><small>Shown in sample records</small></div><div className="admin-stat"><span><AlertTriangle size={16}/> Outstanding</span><strong>₹249</strong><small>One due invoice</small></div></div><section className="admin-card"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>INVOICE</th><th>CUSTOMER</th><th>DESCRIPTION</th><th>AMOUNT</th><th>STATUS</th><th/></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.id}</strong></td><td>{invoice.customer}</td><td>{invoice.service}</td><td>{invoice.amount}</td><td><span className={invoice.status === "Paid" ? "admin-status good" : "admin-status warning"}>{invoice.status}</span></td><td><button onClick={() => demoAction("Open invoice", invoice.id)}>View</button><button onClick={() => demoAction("Mark as paid", invoice.id)}>Update</button></td></tr>)}</tbody></table></div></section></div>}

    {activeTab === "support" && hasPermission(currentUser, "tickets.manage") && <div className="admin-content"><div className="admin-section-heading"><div><h2>Support queue</h2><p>Review customer requests and ticket status.</p></div><span className="admin-role-pill">{tickets.filter((ticket) => ticket.status !== "Resolved").length} open tickets</span></div><div className="admin-ticket-list">{tickets.map((ticket) => <article className="admin-card admin-ticket" key={ticket.id}><div className="admin-ticket-icon"><LifeBuoy size={17}/></div><div className="admin-ticket-main"><strong>{ticket.title}</strong><small>{ticket.id} · {ticket.category} · {ticket.updated}</small></div><span className={ticket.status === "Resolved" ? "admin-status good" : "admin-status warning"}>{ticket.status}</span><button onClick={() => demoAction("Assign ticket", ticket.id)}>Assign</button><button onClick={() => demoAction("Resolve ticket", ticket.id)}><Check size={13}/> Resolve</button></article>)}</div></div>}
  </div>;
}
