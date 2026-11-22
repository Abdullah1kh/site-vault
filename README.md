# Site Vault

Websites I've built, and websites that inspire me.

## Add a site
1. Add a block to `sites.json`:
   ```json
   { "type": "inspiration", "name": "Example", "url": "https://example.com",
     "tags": ["minimal"], "likes": "What I like about it.", "added": "2026-11-22" }
   ```
   `type` is `"mine"` (My Work) or `"inspiration"`.
2. Run `npm run shots`. It only screenshots sites that don't have one yet.
   To redo a screenshot, delete its file in `shots/` and run again.
   If a site blocks it, save your own screenshot as `shots/<domain-with-dashes>.jpg` (e.g. `shots/linear-app.jpg`).

## Preview locally
`python3 -m http.server 4321` then open http://localhost:4321

## Publish
It's a static site: push to GitHub and turn on GitHub Pages, or drag the folder into Vercel/Netlify.
