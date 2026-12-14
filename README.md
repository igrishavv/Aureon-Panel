# Aureone Panel

A unified Minecraft game-server and VPS hosting control panel for Aureone Cloud.

> **Project status:** Reference-aligned frontend prototype. Login, account values, infrastructure metrics, Minecraft servers, VPS instances and billing data are sample/demo data. Authentication, real server provisioning, console commands, player moderation, payments, file operations, backups and node controls are not live until the backend and node agents are implemented.

## Product direction

Aureone Panel is designed as a unified customer and operator control plane for Minecraft hosting and VPS infrastructure. Its visual direction follows the approved Aureone reference: near-black surfaces, a violet/purple gradient brand mark, compact navigation, rounded resource cards and a premium dark dashboard.

## Current UI screens

- **Brand and login:** Custom Aureone “A” emblem, matching favicon, dark login screen, password visibility toggle and Discord/Google sign-in presentation.
- **Dashboard:** Combined Minecraft + VPS overview, resource trend chart, active service cards, player count and create-server shortcut.
- **Minecraft hosting inventory:** Search/filter, per-server status, player slots, CPU/RAM/disk meters and quick actions.
- **Minecraft server details:** Separate server view with console preview, overview, files, plugins, players, backups, schedules and settings.
- **Create Minecraft server:** Server name, software, game version, RAM and storage controls.
- **VPS hosting:** Searchable instance inventory with status, IP, region, CPU/RAM/disk usage and quick power-action controls.
- **VPS details:** Instance overview, resource allocation, networking, backups and settings areas.
- **Game servers:** Catalog-style entry point for Minecraft Java, proxy and modded Minecraft templates.
- **Billing:** Wallet balance, next renewal, active plan, invoices, transactions and subscriptions.
- **Management:** Tickets, affiliates, networking, infrastructure, customer and account settings views.
- Responsive layouts for desktop and mobile.

## Reference direction

The visual direction takes inspiration from the information hierarchy and operational workflows found in:
- [Pelican Panel](https://pelican.dev/) — server fleet, console, backups and customer workflows
- [Pterodactyl](https://pterodactyl.io/) — game-server controls and resource boundaries
- [1Panel](https://1panel.pro/) — compact infrastructure navigation and operational overview

Aureone Panel uses its own layout, component styling, product naming and visual identity.

## Stack

- React
- TypeScript
- Vite
- Lucide React icons
- Custom CSS design system

## Run locally

```bash
npm install
npm run dev
```

Build the production bundle:

```bash
npm run build
npm run preview
```

## Backend integration roadmap

1. Authentication, account registration, sessions, roles and MFA
2. API service and PostgreSQL data model
3. Incus provider adapter and authenticated node agent
4. VPS lifecycle: create, start, stop, restart, rebuild, resize and console
5. Minecraft lifecycle: install templates, start, stop, restart, console, file access and plugin/mod operations
6. IP inventory, reservations, game ports, TCP/UDP allocations and NAT integration
7. Plans, invoices, payment-provider integration, renewals and expiry
8. Backups, snapshots, metrics, audit logs and notifications

## Security requirements before production

- Never call Incus or host shell commands directly from browser code.
- Route all operations through an authenticated backend with role and ownership checks.
- Use short-lived, scoped credentials for node communication.
- Validate resource limits and allocations server-side.
- Keep provider secrets, database credentials, OAuth secrets and payment secrets outside the frontend.
- Add audit records for privileged and destructive actions.
- Require confirmation for world deletion, rebuilds, reinstallations and server removal.
- Treat web-console access as sensitive; enforce session expiry and authorization.

## License

Not specified yet. Add a license before distributing the project.
