# Site Vault

Websites I've built, and websites that inspire me.
Live: https://abdullah1kh.github.io/site-vault/

## Save inspiration images (screenshots, Dribbble shots, Pinterest saves…)
1. Drop images into the matching folder in `inbox/` (e.g. `inbox/hero-sections/`).
   Make a new folder to create a new category: `inbox/login-pages/` → "Login pages".
2. Run `npm run add`
   - compresses each image to ~50KB (1200px JPEG) into `shots/`
   - adds it to `sites.json` with its category
   - moves the original to `inbox/.imported/` (never deleted, never published)
3. Publish: `git add -A && git commit -m "Add inspiration" && git push`

Optional: open `sites.json` and fill in `likes` (your notes) and `tags` for the new entries.

## Save a whole website
Add a block to `sites.json`, then `npm run add` (it screenshots new URLs):
```json
{ "type": "inspiration", "name": "Example", "url": "https://example.com",
  "category": "Landing pages", "tags": ["minimal"], "likes": "What I like about it.", "added": "2026-11-30" }
```
`type` is `"mine"` (My Work) or `"inspiration"`.

## Use it with Codex / Claude Code
Open any card → **Copy prompt** → paste. The prompt includes the screenshot link, your notes and tags.

## Storage (free)
GitHub Pages allows ~1GB. At ~50KB per image that's roughly 15,000–20,000 images.
Check size any time: `du -sh shots`

## Other
- Preview locally: `python3 -m http.server 4321` → http://localhost:4321
- Redo a website screenshot: delete its file in `shots/`, run `npm run add`
- Self-test the importer: `npm test`
