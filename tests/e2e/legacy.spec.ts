import { test, expect } from '@playwright/test';

const LEGACY_PAGES = [
  '/build-lab.html',
  '/build-lab/calora.html',
  '/build-lab/pca.html',
  '/build-lab/spendsmart.html',
  '/contact.html',
  '/404.html',
];

// The legacy /work/*.html files are gone: the Astro case studies serve these paths now.
// The .html → clean redirect is a Vercel feature, checked on the deployment by scripts/check-urls.sh.
const CASE_PAGES = ['/work/auto-qa', '/work/employee-experience', '/work/wiseway'];

for (const path of LEGACY_PAGES) {
  test(`legacy page ${path} returns 200`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
  });
}

for (const path of CASE_PAGES) {
  test(`case study ${path} is the new template, with or without a trailing slash`, async ({ request }) => {
    for (const p of [path, `${path}/`]) {
      const res = await request.get(p);
      expect(res.status(), p).toBe(200);
      expect(res.headers()['content-type']).toContain('text/html');
      expect(await res.text(), p).toContain('data-motion="case-hero"');
    }
  });
}

test('contact page case-study links resolve to the new case pages', async ({ page, request }) => {
  await page.goto('/contact.html');
  const hrefs = await page.locator('a[href*="work/"]').evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).href));
  expect(hrefs.map((h) => new URL(h).pathname)).toEqual(['/work/employee-experience', '/work/auto-qa', '/work/wiseway']);
  const titles = ['Employee Experience Platform', 'Auto QA', 'WiseWay'];
  for (const [i, href] of hrefs.entries()) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
    expect(await res.text(), href).toContain('data-motion="case-hero"');
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 }), href).toHaveText(new RegExp(titles[i]));
  }
});

test('CV PDF is served', async ({ request }) => {
  const res = await request.get('/assets/Purnet_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
});
