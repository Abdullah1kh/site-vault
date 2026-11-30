# AK's Archive

My personal design library: websites I've built, plus full sites and individual sections
(headers, footers, countdown timers…) that inspire me, with notes on what each one is and when to use it.

- **Live (Cloudflare):** https://aks-archive.coverwall-9d5562.workers.dev
- **Code:** https://github.com/Abdullah1kh/site-vault

---

## Everyday use

### 1. Save something
**Option A: a quick screenshot**
1. Take a screenshot (⌘⇧4 to drag over just the part you like).
2. Drop it into `inbox/_unsorted/`.
3. Run `npm run sort`, then open http://localhost:4322.

**Option B: you already know what it is**
1. Drop the image straight into its folder, e.g. `inbox/sections/Footer/` or `inbox/sites/Ecommerce/`.
2. Run `npm run add`.
3. Optionally, run `npm run sort` afterwards to write notes for it.

**Option C: a whole website by URL**
1. Add a block to `sites.json` (template below).
2. Run `npm run add`. It screenshots any new URLs.

### 2. Label it on the sorting page (`npm run sort`)
For each item you set:
- **Section** or **Full site**
- **Type**: Footer, Hero, Countdown timer… Type a new name to create a new type.
- **What it is**: "Countdown with flip-card digits"
- **Use it when**: "a launch or sale needs urgency"
- **Why I like it**, **Industry**, **Source URL**, **Style tags**

Then use one of the buttons:
- **Save & next** (⌘↵)
- **Not for the vault**: moves the file to `inbox/.skipped/`
- **Later**

The sorting page also shows older items that have no "What it is" note yet.

Only items you save here go public, so personal screenshots in `_unsorted` never get published by accident.

### 3. Publish
Run `npm run publish`. It commits, pushes to GitHub, and deploys to Cloudflare Pages.

### 4. Find something
On the site, the filters work in layers:
1. **All / Sections / Full sites**
2. **Type** (Footer, Hero…)
3. **Industry** and **Style** dropdowns

The search box looks through the names *and* your notes. Searching for what you need ("urgency", "social proof", "launch")
finds things even if you forgot what they look like.

### 5. Use it with Codex / Claude Code
Open a card → **Copy prompt** → paste it. The prompt includes the screenshot link, what it is, why it fits, what you like, and your style tags.

---

## Folders

```
inbox/                      ← local only, never published
  _unsorted/                ← drop anything here, label it with npm run sort
  sections/<Type>/          ← Header & nav, Hero, Footer, Pricing, Countdown timer, Testimonials,
                              FAQ, CTA, Forms, Cards, Features, Gallery, 404 page, Loading states
  sites/<Type>/             ← Landing pages, Ecommerce, Portfolios, SaaS, Dashboards, Mobile apps, Blogs, Agencies
  .imported/                ← originals after import (kept, never deleted)
  .skipped/                 ← "Not for the vault"
shots/                      ← compressed images (~50KB each), published
sites.json                  ← all entries
```
To add a new type, create a new folder, e.g. `inbox/sections/Login/`. You can also just type a new name on the sorting page.

## Entry template (`sites.json`)
```json
{
  "type": "inspiration",
  "kind": "section",
  "category": "Countdown timer",
  "name": "Nike launch timer",
  "url": "https://example.com",
  "industry": "Fashion",
  "tags": ["dark", "bold"],
  "what": "Countdown with flip-card digits",
  "useWhen": "a launch or sale needs urgency",
  "likes": "The digits flip with a tiny shadow",
  "added": "2026-11-30"
}
```
- `type`: `"mine"` (My Work) or `"inspiration"`
- `kind`: `"site"` or `"section"`
- `image`: only needed for imported images (`"shots/…jpg"`). Website entries use `url` instead.

## Commands
| Command | What it does |
|---|---|
| `npm run sort` | Opens the local sorting page at http://localhost:4322 |
| `npm run add` | Imports images from `inbox/sections/*` and `inbox/sites/*`, and screenshots new URLs |
| `npm run publish` | Commits, pushes to GitHub, deploys to Cloudflare |
| `npm run deploy` | Deploys to Cloudflare only |
| `npm test` | Self-test for the importer |
| `python3 -m http.server 4321` | Preview the site locally at http://localhost:4321 |

## Storage (free)
Cloudflare free plan (Pages is now part of Workers): up to 20,000 files per site, 25 MB per file, unlimited bandwidth.

| Item | Size each | Roughly fits |
|---|---|---|
| Section crop | 20–40 KB | 19,000+ (file-count limit) |
| Screen-sized screenshot | ~50 KB | 19,000+ |
| Full-page screenshot | 200–500 KB | still fine, but the repo grows fast |

Realistically that's about **10,000–15,000 items**. The GitHub repo (the backup of everything) should stay under about 1–2 GB.
Deleted images still count in git history, so curate before importing rather than after.
Check size with `du -sh shots`.

---

## Changelog

### 2026-11-30: Named "AK's Archive"
- **New address:** https://aks-archive.coverwall-9d5562.workers.dev. The old `site-vault.…workers.dev` link permanently redirects here (see `old-url-redirect/`).
- New name everywhere, with an **AK** logo mark.
- **Favicon** (`favicon.svg`), **iPhone home-screen icon** (`apple-touch-icon.png`) and a dark browser theme colour.
- **Link previews:** sharing the URL in iMessage, WhatsApp, LinkedIn, X or Slack shows a card (`og.png`) with the name and tagline.
- Proper page title and search description.

### 2026-11-30: New look
- **Dark theme** with a fixed left sidebar: search (press `/` to jump to it), views (Inspiration, Sections, Full sites, My Work) and Industry/Style filters.
- **Chip bar** across the top for types (Footer, Hero, Ecommerce…), biggest first, plus a Newest / Oldest / A–Z sort.
- **Masonry grid:** images keep their real shape, so tall sections and wide sites mix naturally. 3 columns on desktop, 2 on phones.
- **Cards** show the type as a badge. Hovering shows the name and "What it is".
- The site always loads the latest `sites.json`, so new items appear right after publishing.
- Sorting page: dark theme, and it now hides the empty form when there's nothing left to sort.

### 2026-11-30: Section library + Cloudflare
- **Full sites vs Sections.** Every item is now either a whole website or a single section (footer, header, countdown timer…).
- **Layered filters.** Kind → Type → Industry → Style, with counts on each button.
- **New notes:** "What it is" and "Use it when", shown in the detail view and covered by search.
- **Industry field**, with its own filter.
- **Sorting page** (`npm run sort`): label new screenshots one by one and fill missing notes. It runs locally only.
- **`inbox/_unsorted/`** for quick screenshots. These are never published until you label them.
- **New inbox layout:** `inbox/sections/<Type>/` and `inbox/sites/<Type>/` (22 starter types).
- **Copy prompt** now includes "What it is" and "Why it fits".
- **Moved hosting to Cloudflare Pages** (`npm run publish` / `npm run deploy`). GitHub keeps the code.

### 2026-11-30: Categories
- Category filter, image inbox (`npm run add`), Copy prompt button, "Show more" paging (60 at a time).

### 2026-11-22: First version
- My Work / Inspiration tabs, tags, search, detail view, automatic website screenshots, GitHub Pages.
