# Aureone Panel

A unified Minecraft game-server and VPS hosting control panel for Aureone Cloud.

> **Project status:** UI prototype. The login, dashboard, Minecraft, VPS, billing, affiliate and infrastructure screens use sample data. Authentication, provisioning, console, player actions, payments, files, backups and node operations are not live until the backend and node agents are implemented.

## Product direction

Aureone Panel is designed as a unified customer and operator control plane for Minecraft hosting and VPS infrastructure.

### Current UI screens

- Reference-aligned purple Aureone emblem and dark login screen with preview-mode sign-in
- Combined dashboard with Minecraft and VPS service summary
- Hosting navigation for Minecraft, VPS and game-server templates
- Billing wallet, renewal, plan and invoice tabs
- Affiliate referral overview
- Responsive dark dashboard with a collapsible navigation rail
- Overview cards for instances, resource usage, invoices, and node health
- Searchable VPS inventory with status filters
- Instance detail view with power-action UI and resource summaries
- Network inventory for IPv4 addresses and port allocations
- Billing and invoice overview
- Support ticket overview
- Admin-oriented node and customer navigation
- Create-instance dialog with local demo feedback
- Toast feedback and responsive layouts

## Reference direction

The visual direction takes inspiration from the information hierarchy and operational workflows found in:
- [Pelican Panel](https://pelican.dev/) — server fleet, console, backups, and customer workflows
- [Pterodactyl](https://pterodactyl.io/) — server controls and clear resource boundaries
- [1Panel](https://1panel.pro/) — compact infrastructure navigation and operational overview

Aureone Panel uses its own layout, component styling, product naming, and visual identity.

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

1. Authentication, sessions, roles, and MFA
2. API service and PostgreSQL data model
3. Incus provider adapter and node agent with authenticated operations
4. VPS lifecycle: create, start, stop, restart, rebuild, resize, console
5. IP inventory, reservations, port allocations, and NAT integration
6. Plans, invoices, payment-provider integration, renewals, and expiry
7. Backups, snapshots, metrics, audit logs, and notifications

## Security requirements before production

- Never call Incus or host shell commands directly from browser code.
- Route all operations through an authenticated backend with role and ownership checks.
- Use short-lived, scoped credentials for node communication.
- Validate resource limits and allocation availability server-side.
- Keep provider secrets, database credentials, and payment secrets outside the frontend.
- Add audit records for privileged actions.
- Require confirmation for destructive operations.

## License

Not specified yet. Add a license before distributing the project.
