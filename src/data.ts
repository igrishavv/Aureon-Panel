export type InstanceStatus = "Running" | "Stopped" | "Provisioning" | "Suspended";

export type Instance = {
  id: string;
  name: string;
  hostname: string;
  ipv4: string;
  region: string;
  image: string;
  plan: string;
  vcpu: number;
  ram: number;
  disk: number;
  status: InstanceStatus;
  cpu: number;
  memory: number;
  diskUsed: number;
  uptime: string;
  created: string;
};

export const initialInstances: Instance[] = [
  {
    id: "ac-vm-2048",
    name: "production-api",
    hostname: "api-prod-01",
    ipv4: "103.174.82.41",
    region: "Mumbai, IN",
    image: "Ubuntu 24.04 LTS",
    plan: "Compute S",
    vcpu: 4,
    ram: 8,
    disk: 80,
    status: "Running",
    cpu: 28,
    memory: 61,
    diskUsed: 42,
    uptime: "18d 06h",
    created: "Nov 18, 2026",
  },
  {
    id: "ac-vm-2047",
    name: "minecraft-network",
    hostname: "game-node-02",
    ipv4: "103.174.82.42",
    region: "Mumbai, IN",
    image: "Ubuntu 24.04 LTS",
    plan: "Performance M",
    vcpu: 8,
    ram: 16,
    disk: 160,
    status: "Running",
    cpu: 74,
    memory: 72,
    diskUsed: 58,
    uptime: "7d 12h",
    created: "Nov 26, 2026",
  },
  {
    id: "ac-vm-2044",
    name: "database-primary",
    hostname: "db-primary-01",
    ipv4: "103.174.82.44",
    region: "Delhi, IN",
    image: "Debian 12",
    plan: "Compute M",
    vcpu: 4,
    ram: 16,
    disk: 240,
    status: "Running",
    cpu: 16,
    memory: 48,
    diskUsed: 66,
    uptime: "32d 02h",
    created: "Oct 31, 2026",
  },
  {
    id: "ac-vm-2039",
    name: "staging-worker",
    hostname: "worker-stg-01",
    ipv4: "103.174.82.49",
    region: "Mumbai, IN",
    image: "Ubuntu 22.04 LTS",
    plan: "Compute XS",
    vcpu: 2,
    ram: 4,
    disk: 50,
    status: "Stopped",
    cpu: 0,
    memory: 0,
    diskUsed: 18,
    uptime: "—",
    created: "Oct 14, 2026",
  },
  {
    id: "ac-vm-2037",
    name: "docs-website",
    hostname: "docs-web-01",
    ipv4: "103.174.82.52",
    region: "Bengaluru, IN",
    image: "Ubuntu 24.04 LTS",
    plan: "Compute S",
    vcpu: 2,
    ram: 8,
    disk: 80,
    status: "Provisioning",
    cpu: 0,
    memory: 0,
    diskUsed: 0,
    uptime: "—",
    created: "Dec 14, 2026",
  },
];

export const invoices = [
  { id: "INV-2026-1182", date: "Dec 01, 2026", due: "Dec 15, 2026", amount: "₹3,499.00", status: "Due" },
  { id: "INV-2026-1094", date: "Nov 01, 2026", due: "Nov 05, 2026", amount: "₹3,499.00", status: "Paid" },
  { id: "INV-2026-0971", date: "Oct 01, 2026", due: "Oct 05, 2026", amount: "₹2,899.00", status: "Paid" },
];

export const tickets = [
  { id: "AC-4821", title: "Reverse DNS request for production API", category: "Networking", updated: "12 min ago", status: "Open", priority: "Normal" },
  { id: "AC-4798", title: "Question about monthly bandwidth", category: "Billing", updated: "Yesterday", status: "Awaiting reply", priority: "Low" },
  { id: "AC-4752", title: "Upgrade storage on database-primary", category: "Technical", updated: "Dec 09, 2026", status: "Resolved", priority: "Normal" },
];

export const nodes = [
  { name: "mum-node-01", location: "Mumbai, IN", hypervisor: "Incus", cpu: 42, memory: 68, disk: 54, instances: "18 / 32", status: "Healthy" },
  { name: "del-node-02", location: "Delhi, IN", hypervisor: "Incus", cpu: 61, memory: 74, disk: 39, instances: "12 / 24", status: "Healthy" },
  { name: "blr-node-01", location: "Bengaluru, IN", hypervisor: "Incus", cpu: 88, memory: 91, disk: 82, instances: "21 / 24", status: "Attention" },
];

export const activities = [
  { title: "production-api is running normally", detail: "Instance · ac-vm-2048", time: "4 min ago", kind: "success" },
  { title: "Invoice INV-2026-1182 generated", detail: "Billing · ₹3,499.00", time: "2 hours ago", kind: "neutral" },
  { title: "SSH key added to database-primary", detail: "Security · ac-vm-2044", time: "Yesterday", kind: "info" },
  { title: "staging-worker was stopped", detail: "Instance · ac-vm-2039", time: "Yesterday", kind: "warning" },
];
