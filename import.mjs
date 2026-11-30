// Imports images from inbox/sections/<Type>/ and inbox/sites/<Type>/ into the vault.
// inbox/_unsorted/ is NOT imported here: use the sorting page (npm run sort) so nothing goes public unreviewed.
// Run: npm run import        Originals are moved to inbox/.imported/ (never deleted).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, extname, basename, dirname, relative } from 'node:path';

export const IMG = /\.(png|jpe?g|webp|heic|gif|tiff?|bmp)$/i;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
const KINDS = { sections: 'section', sites: 'site' };

export const readSites = (root) => JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
export const writeSites = (root, sites) => writeFileSync(join(root, 'sites.json'), JSON.stringify(sites, null, 2) + '\n');

// Compresses one image into shots/ (1200px wide JPEG, quality 60, ~50KB), moves the original to inbox/.imported/,
// and returns the new entry. Throws if the file can't be converted.
export function addImage(root, src, meta) {
  const prefix = slugify(meta.category || meta.kind || 'misc');
  const base = slugify(basename(src, extname(src)));
  let out = `shots/${prefix}-${base}.jpg`;
  for (let i = 2; existsSync(join(root, out)); i++) out = `shots/${prefix}-${base}-${i}.jpg`;
  execFileSync('sips', ['-Z', '1200', '-s', 'format', 'jpeg', '-s', 'formatOptions', '60', src, '--out', join(root, out)],
    { stdio: 'ignore' });
  const done = join(root, 'inbox/.imported', relative(join(root, 'inbox'), dirname(src)));
  mkdirSync(done, { recursive: true });
  renameSync(src, join(done, basename(src)));
  return {
    type: 'inspiration', kind: meta.kind || 'section', category: meta.category || '',
    name: meta.name || basename(src, extname(src)).replace(/[-_]+/g, ' '),
    url: meta.url || undefined, image: out, industry: meta.industry || '', tags: meta.tags || [],
    what: meta.what || '', useWhen: meta.useWhen || '', likes: meta.likes || '',
    added: new Date().toISOString().slice(0, 10),
  };
}

export function importInbox(root = '.') {
  const sites = readSites(root);
  let added = 0;
  for (const [folder, kind] of Object.entries(KINDS)) {
    const top = join(root, 'inbox', folder);
    if (!existsSync(top)) continue;
    for (const category of readdirSync(top)) {
      const dir = join(top, category);
      if (category.startsWith('.') || !statSync(dir).isDirectory()) continue;
      for (const file of readdirSync(dir).filter((f) => IMG.test(f))) {
        try {
          const entry = addImage(root, join(dir, file), { kind, category });
          sites.push(entry);
          added++;
          console.log('added', entry.image);
        } catch {
          console.log('SKIPPED (could not convert)', join(folder, category, file));
        }
      }
    }
  }
  writeSites(root, sites);
  return added;
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(`${importInbox()} image(s) imported.`);
