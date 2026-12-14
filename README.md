# Aureon Cloud

A unified Minecraft game-server and VPS hosting control panel for Aureon Cloud.

> **Project status:** Frontend prototype with local browser-based account and role management. Login passwords are SHA-256 hashed with per-account salts, but this is not production authentication. Admin Panel permissions are stored in browser localStorage and can be modified by the browser owner. Do not expose privileged real operations until authentication and authorization are enforced by a trusted backend.

## Current frontend

- Aureon Cloud PNG logo and favicon
- First-run Super Admin setup and SHA-256 password-hash verification
- Remember-me sessions in localStorage or sessionStorage
- Role templates: Super Admin, Support Moderator and Customer
- Granular permission gates: admin.access, nodes.manage, servers.manage, users.manage, billing.manage and tickets.manage
- Dedicated Admin Panel with Overview & Perms, Nodes, All Servers, Users & Perms, Billing & Invoices and Support Queue
- Combined VPS and Minecraft dashboard and separate management screens
- Minecraft console preview, player view, plugins, backups, schedules and settings
- VPS inventory and instance details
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
- Enforce all permissions on the backend API and node agent. Frontend permission checks are UX only.
- Store roles and permission changes in a trusted database, not localStorage.
- Protect VPS/Minecraft operations with server-side ownership checks, audit logs and action-specific authorization.
- Keep database, node, OAuth and payment secrets out of the browser bundle.

## License

Not specified yet.
