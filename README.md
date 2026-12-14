# Aureon Cloud

A Minecraft-only hosting control panel for Java, modded and proxy servers.

> **Project status:** Frontend prototype with local browser-based account and role management. Login passwords use salted SHA-256 hashes in the browser, while role permissions are stored in localStorage. This is not production authentication or a server-side security boundary. Do not connect privileged real operations until authentication and authorization are enforced by a trusted backend.

## Product scope

Aureon Cloud is focused exclusively on Minecraft hosting. It does not offer VPS hosting or general-purpose virtual machine management.

## Current frontend

- Aureon Cloud PNG logo, favicon and branded login
- First-run Super Admin setup and salted SHA-256 password-hash verification
- Remember-me sessions in localStorage or sessionStorage
- Role templates: Super Admin, Support Moderator and Customer
- Granular permissions: admin.access, nodes.manage, servers.manage, users.manage, billing.manage and tickets.manage
- Dedicated Admin Panel: Overview & Perms, Minecraft Nodes, All Minecraft Servers, Users & Perms, Billing & Invoices and Support Queue
- Minecraft dashboard with player, RAM, TPS and node utilization summaries
- Minecraft server inventory and details
- Console preview, software/version selection, plugins, players, files, backups, schedules and settings
- Minecraft Java/proxy/modded server type catalogue
- Minecraft port allocations and connection information
- Customer billing, subscriptions, invoices, support tickets and affiliate pages
- Responsive dark-purple design with Plus Jakarta Sans, Inter and JetBrains Mono

## First run

On a browser with no local Aureon Cloud accounts, the login screen prompts you to create the first Super Admin account. Accounts and permission overrides are saved in that browser's localStorage. Super Admin can create Support Moderator and Customer accounts from Admin Panel → Users & Perms.

## Run locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

## Production security requirements

- Move login, password verification, account storage and sessions to a backend identity service.
- Use a slow password KDF such as Argon2id or bcrypt on the server. SHA-256 is not a production password-storage KDF.
- Enforce all permissions on the backend API and Minecraft node agent. Frontend permission checks are UX only.
- Store roles and permission changes in a trusted database, not localStorage.
- Protect server operations with server-side ownership checks, audit logs and action-specific authorization.
- Keep database, node, OAuth and payment secrets out of the browser bundle.

## License

Not specified yet.
