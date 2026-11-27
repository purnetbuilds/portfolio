import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APPS = {
  calora: 'https://calora-ten.vercel.app/',
  pca: 'https://pca-phi.vercel.app/',
  spendsmart: 'https://spendsmart-pink.vercel.app/',
};

mkdirSync('src/assets/builds', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
for (const [id, url] of Object.entries(APPS)) {
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  } catch {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `src/assets/builds/${id}.png` });
  console.log(`saved src/assets/builds/${id}.png`);
}
await browser.close();
