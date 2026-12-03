# FlowCore — Business OS (v2)

A responsive small-business dashboard built with plain HTML, CSS and JavaScript. No framework or installation needed.

## What's new in v2
- **Fixed:** the syntax error that stopped the app from loading
- **Fixed:** mobile bottom navigation (the sidebar is hidden on phones)
- **Fixed:** Cancel / × buttons now always close the form
- **Security:** all user input is escaped (no XSS); corrupted storage no longer crashes the app
- **Sales linked to stock:** pick a product, the amount auto-fills and stock is deducted (blocked if you oversell)
- **Edit & delete** for sales, expenses, products and customers (deleting a sale restores stock)
- **Search** on every list page
- **Real dashboard chart** built from your monthly sales and expenses
- **Backup & restore** (JSON) from the Reports page
- **Installable PWA** that works offline (`manifest.webmanifest`, `sw.js`, `icon.svg`)

## Run locally
Open `index.html` in a browser. Offline/install features need https or localhost.

## Deploy on GitHub Pages
Upload **all files** (`index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `README.md`) to a repository, then enable Pages in Settings.
When you change files later, bump `CACHE` in `sw.js` (e.g. `flowcore-v3`) so users get the update.

## Limitations
- Data is stored only in this browser. Use the backup button regularly.
- No login, multi-user or cloud sync yet. Not production-ready financial software.

## Next (Phase 3)
1. Login + cloud database (e.g. Supabase) with per-business workspaces and roles
2. Supplier management and customer purchase history
3. Ghana payment integrations (MoMo) after security and compliance planning
