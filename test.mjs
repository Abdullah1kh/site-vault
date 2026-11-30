// Self-check for import.mjs, run in a temp folder so the real vault is untouched. Run: npm test
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { importInbox } from './import.mjs';

const root = mkdtempSync(join(tmpdir(), 'vault-'));
for (const d of ['shots', 'inbox/sections/Countdown timer', 'inbox/sites/SaaS', 'inbox/_unsorted']) mkdirSync(join(root, d), { recursive: true });
writeFileSync(join(root, 'sites.json'), '[]');
const img = 'shots/linear-app.jpg';
copyFileSync(img, join(root, 'inbox/sections/Countdown timer/My Timer.jpg'));
copyFileSync(img, join(root, 'inbox/sections/Countdown timer/my-timer.png')); // same slug -> must not overwrite
copyFileSync(img, join(root, 'inbox/sites/SaaS/linear.png'));
copyFileSync(img, join(root, 'inbox/_unsorted/private.png')); // must wait for the sorting page
writeFileSync(join(root, 'inbox/sections/Countdown timer/notes.txt'), 'not an image');

assert.equal(importInbox(root), 3);
const sites = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const timers = sites.filter((s) => s.category === 'Countdown timer');
assert.deepEqual(timers.map((s) => s.image).sort(), ['shots/countdown-timer-my-timer-2.jpg', 'shots/countdown-timer-my-timer.jpg']);
assert.ok(timers.every((s) => s.kind === 'section'));
assert.equal(sites.find((s) => s.category === 'SaaS').kind, 'site');
assert.ok(sites.every((s) => existsSync(join(root, s.image)) && 'what' in s && 'useWhen' in s));
assert.ok(existsSync(join(root, 'inbox/.imported/sections/Countdown timer/My Timer.jpg')), 'original kept');
assert.ok(existsSync(join(root, 'inbox/_unsorted/private.png')), 'unsorted not auto-published');
assert.ok(existsSync(join(root, 'inbox/sections/Countdown timer/notes.txt')), 'non-images left alone');
assert.equal(importInbox(root), 0, 'second run imports nothing');
console.log('import ok');
