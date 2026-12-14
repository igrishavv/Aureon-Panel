# Aureone Panel

A modern VPS hosting control-panel frontend for the Aureone Cloud platform.

> **Project status:** UI foundation / interactive prototype. The dashboard currently uses local sample data. It does not yet provision, power-cycle, resize, bill, or network real VPS instances. Those actions will be connected to a secure backend and virtualization-node agent in later phases.

## Product direction

Aureone Panel is designed as a customer and operator control plane for a VPS hosting provider. It is not limited to game servers.

### First UI pass

- Dedicated Minecraft hosting workspace alongside VPS management
- Minecraft server inventory and per-server overview
- Java server software/version selection UI (Paper, Purpur, Vanilla, Fabric, Forge, Velocity)
- Simulated power controls, console preview, player list, backups and schedules
- Minecraft server create flow with memory allocation selection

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
