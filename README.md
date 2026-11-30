# AK's Archive

My personal design library: websites I've built, plus full sites and individual sections
(headers, footers, countdown timers…) that inspire me, with notes on what each one is and when to use it.

- **Live:** https://aks-archive.coverwall-9d5562.workers.dev
- **Code:** https://github.com/Abdullah1kh/site-vault

---

## Everyday use: all in the browser

1. Open the site → **Log in** (bottom-left) with your admin password. You stay logged in for 30 days.
2. Add things any of these ways:
   - **Paste:** copy a screenshot (⌘⌃⇧4 copies a selection to the clipboard) and press **⌘V** anywhere on the page.
   - **Drop:** drag one or many images onto the page.
   - **＋ Add to archive** button, or press **N**.
   - **Website by link:** in the Add window, paste the URL → **Grab screenshot**.
3. Fill in what you like. Everything is optional except the image (or link):
   - **Inspiration / My Work**, **Section / Full site**
   - **Type**: pick one, or type a new name to create it
   - **Title**, **What it is**, **Use it when**, **Why I like it**, **Industry**, **Style tags**
4. **Save.** It's live instantly. Nothing to run, nothing to publish.

Several images at once become one item each. They share the details you type, and each gets its title from its file name.

**Edit or delete:** open any item → **Edit** → change anything, replace the image, or **Delete**.

**Settings** (bottom-left):
- Add, rename or delete section types and full-site types. Renaming moves every item along with it. Deleting a type keeps its items; they just lose the type.
- **Download backup**: all titles, notes and tags as a JSON file.

Images are compressed automatically in your browser before upload (max 1200px wide JPEG, ~50–150 KB).

## Finding things
- **Sidebar views:** Inspiration · Sections · Full sites · My Work
- **Chip bar:** types, biggest first · **Sort:** Newest / Oldest / A–Z
- **Filters:** Industry and Style
- **Search** (press `/`) covers titles *and* notes. Try "urgency" or "social proof".
- **Copy prompt** on any item gives a ready-made brief for Codex / Claude Code.

## Free-plan limits (Cloudflare)
| What | Free limit | In practice |
|---|---|---|
| Database (D1) | 5 GB | ~50,000+ images at ~80 KB |
| Requests | 100,000 / day | each image view counts once per visitor (then browser-cached); fine for a personal site |
| Website screenshots | ~10 browser-minutes / day | roughly 30–60 "Grab screenshot"s a day |

Deleting items really frees the space. Nothing piles up in git anymore, because images live only in the database.

## How it's built
```
public/              the site (HTML, CSS, JS, icons)
src/worker.js        API: items, images, login, types, screenshots, backup
schema.sql           database tables
seed-categories.sql  starter types
smoke.mjs            security/smoke test: npm test (local) or node smoke.mjs <live-url>
old-url-redirect/    keeps the old site-vault address redirecting here
```
- Data: Cloudflare D1 database `aks-archive` (free).
- Login: one password, stored as the Cloudflare secret `ADMIN_PASSWORD`. Change it any time with
  `npx wrangler secret put ADMIN_PASSWORD`, which also logs out every device.
- Code changes: `npm run deploy` (or `npm run publish` to also push to GitHub). Adding content never needs this.
- Local development: `npm run dev` (uses a local copy of the database and a test password in `.dev.vars`).

---

## Changelog

### 2026-11-30: Polish pass (unslop)
- **Catalogue numbers:** every item has a number like `No. 042`, on its card, in the detail view and in Copy prompt.
- One graphite colour scale. White is used only for the main action in each view (Add, Save, Copy prompt); selected chips and toggles are a lifted grey with a thin outline.
- Everything on a 4px spacing grid, 36px nav rows, 40px controls.
- Five text sizes (12/13/14/16/24), weights 400–500, monospaced meta and counts, no uppercase labels.
- Line icons instead of text symbols, a flat AK mark instead of a gradient tile, solid card badges instead of frosted glass.
- One easing curve, 160ms hovers, a small press effect on buttons. Keyboard hints hidden on phones.

### 2026-11-30: Admin mode (no more terminal)
- **Log in on the site** and manage everything there: add, edit, delete, replace images.
- **Paste (⌘V) or drop** images anywhere. Bulk adds work.
- **Grab screenshot** of any website from its link.
- **Settings:** manage section and full-site types (add, rename, delete) and download a backup.
- Moved from `sites.json` + image files to the free **Cloudflare D1 database**. Your 4 existing items were migrated.
- Removed the old terminal tools (`npm run add`, `npm run sort`, inbox folders).
- **Favicon now works in Safari** (added `.ico` and PNG versions).

### 2026-11-30: Named "AK's Archive"
- New address https://aks-archive.coverwall-9d5562.workers.dev. The old `site-vault.…workers.dev` link permanently redirects here.
- AK logo, favicon, iPhone home-screen icon, link-preview card (`og.png`), page title and description.

### 2026-11-30: New look
- Dark theme, fixed sidebar, chip bar, masonry grid, hover details, `/` to search.

### 2026-11-30: Section library + Cloudflare
- Full sites vs Sections, layered filters, "What it is" / "Use it when" notes, industry field, hosting on Cloudflare.

### 2026-11-30: Categories
- Category filter, Copy prompt button, "Show more" paging.

### 2026-11-22: First version
- My Work / Inspiration tabs, tags, search, detail view, automatic website screenshots.
