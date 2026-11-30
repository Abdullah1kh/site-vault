// Imports images dropped into inbox/<category>/ : compresses them into shots/ and adds entries to sites.json.
// Run: npm run import        Originals are moved to inbox/.imported/ (never deleted).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname, basename } from 'node:path';

const IMG = /\.(png|jpe?g|webp|heic|gif|tiff?|bmp)$/i;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
const title = (s) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ');

export function importInbox(root = '.') {
  const sitesPath = join(root, 'sites.json'), inbox = join(root, 'inbox'), done = join(inbox, '.imported');
  const sites = JSON.parse(readFileSync(sitesPath, 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  let added = 0;

  for (const folder of existsSync(inbox) ? readdirSync(inbox) : []) {
    const dir = join(inbox, folder);
    if (folder.startsWith('.') || !statSync(dir).isDirectory()) continue;
    for (const file of readdirSync(dir).filter((f) => IMG.test(f))) {
      const base = slugify(basename(file, extname(file)));
      let out = `shots/${folder}-${base}.jpg`;
      for (let i = 2; existsSync(join(root, out)); i++) out = `shots/${folder}-${base}-${i}.jpg`;
      try {
        // 1200px wide, quality 60: ~50KB each, so ~10k images fit GitHub Pages' free 1GB.
        execFileSync('sips', ['-Z', '1200', '-s', 'format', 'jpeg', '-s', 'formatOptions', '60',
          join(dir, file), '--out', join(root, out)], { stdio: 'ignore' });
      } catch {
        console.log('SKIPPED (could not convert)', join(folder, file));
        continue;
      }
      sites.push({ type: 'inspiration', name: title(base), image: out, likes: '', added: today, category: title(folder), tags: [] });
      mkdirSync(join(done, folder), { recursive: true });
      renameSync(join(dir, file), join(done, folder, file));
      added++;
      console.log('added', out);
    }
  }
  writeFileSync(sitesPath, JSON.stringify(sites, null, 2) + '\n');
  return added;
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(`${importInbox()} image(s) imported.`);
