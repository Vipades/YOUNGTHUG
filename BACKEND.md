# YOUNGTHUG backend

A small Node.js server for the existing static storefront. It adds **server-side
catalogue and stock**, **admin login**, and **real orders** without changing the
look or the WhatsApp checkout flow.

## What changed

| Before | Now |
| --- | --- |
| `data/site-data.js` edited by hand after each admin export | Generated from SQLite at `/data/site-data.js`; admin edits publish instantly |
| Admin PIN `2727` in `js/admin.js` (public) | PIN checked server-side, hashed with scrypt, httpOnly session cookie |
| Stock and orders in each customer's `localStorage` | One SQLite database; stock decremented atomically when an order is recorded |
| No order visibility | Admin → **Commandes** view with confirm / complete / cancel (cancel restores stock) |

The static site still works: open `index.html` directly and the old localStorage
flow remains. The new features activate only when the data file has `"api": true`,
which the server adds automatically.

## Run locally

Requires **Node.js 24+** (uses the built-in `node:sqlite`).

```bash
npm install
npm start
# open http://localhost:3000
```

On first start the catalogue is imported from `data/site-data.js` into
`data/youngthug.db`. After that, the database is the source of truth.

Admin is at `http://localhost:3000/admin.html`. The initial code is `2727`.
**Change it before going online:**

```bash
npm run admin:password
```

Optional environment variables (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Listen port |
| `YT_ADMIN_PIN` | `2727` | PIN used only on the very first start |
| `COOKIE_SECURE` | `0` | Set to `1` when serving over HTTPS |
| `YT_DB_PATH` | `data/youngthug.db` | Move the database file |

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/data/site-data.js` | public | Catalogue in the exact legacy shape |
| GET | `/api/health` | public | Health check |
| GET | `/api/session` | public | Whether the current browser has an admin session |
| POST | `/api/login` | public | `{ pin }` → sets session cookie |
| POST | `/api/logout` | admin | Clears the session |
| POST | `/api/admin/password` | admin | `{ pin }` → change admin code |
| PUT | `/api/data` | admin | Full catalogue payload (used by `js/core.js`) |
| GET | `/api/backup` | admin | Full JSON backup |
| GET | `/api/orders` | admin | All orders, newest first |
| POST | `/api/orders` | public | Order + stock reservation |
| PATCH | `/api/orders/:ref` | admin | `{ status: pending\|confirmed\|completed\|cancelled }` |

Order POST body:

```json
{
  "ref": "YT-ABC12XYZ",
  "customer": { "name": "Amadou", "phone": "90000000" },
  "lines": [{ "id": 4, "size": "M", "model": null, "qty": 2 }]
}
```

Prices, shipping and totals are recalculated by the server from the catalogue —
client-supplied totals are ignored. Repeated refs are idempotent (no double
decrement). If stock is insufficient, the server returns `409` with the missing
lines and nothing is reserved.

## Deploying

Any host that can run a long-lived Node process works. Two common options:

**VPS (simplest, recommended)** — copy the repo, run `npm install`, then use a
process manager and a reverse proxy:

```ini
# /etc/systemd/system/youngthug.service
[Service]
WorkingDirectory=/srv/youngthug
ExecStart=/usr/bin/node server/app.js
Restart=always
Environment=NODE_ENV=production
Environment=COOKIE_SECURE=1
Environment=YT_ADMIN_PIN=CHANGE_ME
```

Put Caddy or nginx in front for HTTPS. The SQLite file lives at
`data/youngthug.db`; keep it on persistent disk and back it up.

**Managed platform (Render, Fly, Railway)** — set the start command to
`npm start` and attach a persistent volume at the path given by `YT_DB_PATH`.
Without a volume, SQLite data is lost on redeploy. Set `COOKIE_SECURE=1`.

## Backups

```bash
npm run backup > youngthug-backup-$(date +%F).json
```

Or simply copy `data/youngthug.db` while the server is stopped (or use the
SQLite backup API for a hot copy). The admin **Exporter** button now downloads
the same JSON backup instead of `site-data.js`.

## Current limits

- WhatsApp is still the checkout. The order is recorded when the button is
  clicked, **before** the customer sends the WhatsApp message. If they never
  send it, an admin can cancel the order to restore stock.
- No payment provider yet. Payment is still "à confirmer" in the WhatsApp text.
- Customer accounts remain local to the device; only orders are server-side.
- Order status changes are not yet emailed/WhatsApp-notified to the customer.
