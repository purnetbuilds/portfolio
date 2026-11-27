import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:4321/';
const out = '.lighthouse/home.json';
mkdirSync('.lighthouse', { recursive: true });

execFileSync('npx', [
  'lighthouse', url, '--quiet',
  '--output=json', `--output-path=${out}`,
  '--only-categories=performance,accessibility,best-practices',
  '--chrome-flags=--headless=new',
], { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromium.executablePath() } });

const { categories, audits } = JSON.parse(readFileSync(out, 'utf8'));
let ok = true;
for (const [id, c] of Object.entries(categories)) {
  const score = Math.round(c.score * 100);
  console.log(`${id.padEnd(16)} ${score}${score < 90 ? '  ← below 90' : ''}`);
  if (score < 90) ok = false;
}
const cls = audits['cumulative-layout-shift'].numericValue;
console.log(`${'CLS'.padEnd(16)} ${cls.toFixed(3)}${cls >= 0.1 ? '  ← not < 0.1' : ''}`);
if (cls >= 0.1) ok = false;
process.exit(ok ? 0 : 1);
