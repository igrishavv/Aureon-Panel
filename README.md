# Aureon Cloud

A Minecraft-only hosting control panel for Minecraft Java, modded servers and Velocity proxies.

## Current capabilities

- Aureon Cloud branded React + TypeScript + Vite panel with responsive dark UI, collapsible animated sidebar and slow ambient purple background.
- Dashboard server inventory and resource snapshots from the Pterodactyl Client API.
- Minecraft server inventory, current state, CPU, memory, disk and network resource telemetry.
- Live console output and console command dispatch through the short-lived Pterodactyl/Wings WebSocket token.
- Start, stop and restart controls.
- Server file/directory listing and plugin/mod directory browsing.
- Backup listing and backup creation.
- Schedule listing.
- Pterodactyl connection state and manual refresh.
- Permission-filtered Admin Panel with fleet list, node identifiers visible to the API account, local user/role controls, billing and ticket sections.

## Pterodactyl integration setup (VPS)

The API bridge runs on the Aureon VPS and keeps the Pterodactyl Client API key on the server. The browser never receives the Pterodactyl API key.

1. Install Node.js 22 or newer on the Aureon VPS. The API process uses Node's built-in fetch and environment-file support.
2. Pull the latest repository and install dependencies:

```bash
git pull origin main
npm install
cp .env.example .env
```

3. In Pterodactyl, create a **Client API key** for the account whose assigned Minecraft servers should appear in Aureon Cloud. Give it only the read and control permissions needed for inventory, console, power, file listing and backups.
4. Generate a separate Aureon bridge token:

```bash
openssl rand -hex 32
```

5. Edit `.env` on the VPS:

```dotenv
PTERODACTYL_URL=https://your-pterodactyl-panel.example
PTERODACTYL_CLIENT_API_KEY=ptlc_your_client_api_key
AUREON_BRIDGE_TOKEN=your_generated_random_token
AUREON_API_HOST=127.0.0.1
AUREON_API_PORT=3010
```

Never use a `VITE_` prefix for either secret. Do not commit `.env`.

6. Start the API bridge:

```bash
npm run api
```

Keep that process running with your VPS service manager (systemd or PM2). The bridge listens on localhost only.

7. Build and publish the frontend:

```bash
npm run build
```

Serve the contents of `dist/` through Nginx. Add an API reverse-proxy location to the same site:

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3010;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Reload Nginx after validating its configuration. Do not expose port 3010 directly to the public internet.

8. Sign in as the first administrator in Aureon Cloud. Open **Settings → Pterodactyl Integration**, paste the same `AUREON_BRIDGE_TOKEN` from the VPS `.env`, and select **Save & Connect**. The dashboard and Minecraft Hosting page will then load the servers visible to that Pterodactyl Client API account.

For local development, run `npm run api` in one terminal and `npm run dev` in another. Vite proxies `/api` to the local bridge.

## What is and is not real-time

| Panel area | Data source / current status |
|---|---|
| Server inventory and state | Live Pterodactyl Client API |
| CPU, memory, disk and network | Pterodactyl/Wings resource data; refreshed every 10 seconds and streamed for an open server |
| Console and command dispatch | Pterodactyl server WebSocket and Client API |
| Start / stop / restart | Pterodactyl Client API power endpoint |
| File list and plugin/mod folder list | Pterodactyl Client API |
| Backups | Live list and create request through Pterodactyl |
| Schedules | Live read-only list |
| Players and TPS | Not supplied by the standard Pterodactyl resource endpoint; requires a Minecraft query or plugin metrics integration |
| Physical node CPU/RAM/disk health | Requires the Pterodactyl Application API or a trusted node agent; the current Nodes tab only groups node identifiers reported by the visible servers |
| Create new server | Not wired yet; requires Pterodactyl Application API plus configured egg, Docker image, allocation and resource templates |
| Plugin installation/removal, file editing, schedule creation | Not wired yet; current plugin/mod view browses directory contents only |
| Billing, payments, tickets | Sample/local UI data until a billing/support backend is connected |

## Important security limitation before public launch

The current login, user roles and permission overrides are browser-local prototype features. The bridge token is kept in the current browser session, but anyone with access to that browser session can inspect it. The frontend role checks are not a server-side authorization boundary.

This is suitable only for a controlled single-admin test environment. Before offering the panel to customers or staff, implement backend sessions, server-side role/permission checks, per-user Pterodactyl identity/server mapping, token rotation, audit logging and CSRF/origin protections. Do not give customers a shared administrator bridge token.

## Build

```bash
npm install
npm run build
```

## License

Not specified.
