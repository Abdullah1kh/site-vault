// Screenshots every site in sites.json that doesn't have one yet. Run: npm run shots
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';

const sites = JSON.parse(readFileSync('sites.json', 'utf8'));
export const slug = (url) => new URL(url).hostname.replace(/^www\./, '').replace(/\W+/g, '-');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 },
  // some hosts (e.g. Shopify) stall headless user agents
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
for (const s of sites) {
  if (s.image || !s.url) continue; // imported images already have a file
  const file = `shots/${slug(s.url)}.jpg`;
  if (existsSync(file)) continue;
  try {
    await page.goto(s.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(4000); // let hero animations settle
    await page.screenshot({ path: file, type: 'jpeg', quality: 60 });
    console.log('saved', file);
  } catch (e) {
    console.log('FAILED', s.url, '-', e.message.split('\n')[0]);
  }
}
await browser.close();
