// Self-check for import.mjs, run in a temp folder so the real vault is untouched. Run: npm test
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { importInbox } from './import.mjs';

const root = mkdtempSync(join(tmpdir(), 'vault-'));
mkdirSync(join(root, 'shots'));
mkdirSync(join(root, 'inbox/hero-sections'), { recursive: true });
writeFileSync(join(root, 'sites.json'), '[]');
copyFileSync('shots/linear-app.jpg', join(root, 'inbox/hero-sections/My Hero.jpg'));
copyFileSync('shots/linear-app.jpg', join(root, 'inbox/hero-sections/my-hero.png')); // same slug -> must not overwrite
writeFileSync(join(root, 'inbox/hero-sections/notes.txt'), 'not an image');

assert.equal(importInbox(root), 2);
const sites = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
assert.deepEqual(sites.map((s) => s.image).sort(), ['shots/hero-sections-my-hero-2.jpg', 'shots/hero-sections-my-hero.jpg']);
assert.equal(sites[0].category, 'Hero sections');
assert.ok(sites.every((s) => existsSync(join(root, s.image))));
assert.ok(existsSync(join(root, 'inbox/.imported/hero-sections/My Hero.jpg')), 'original kept');
assert.ok(existsSync(join(root, 'inbox/hero-sections/notes.txt')), 'non-images left alone');
assert.equal(importInbox(root), 0, 'second run imports nothing');
console.log('import ok');
