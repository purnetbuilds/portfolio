import { test, expect } from '@playwright/test';

const LEGACY_PAGES = [
  '/work/auto-qa.html',
  '/work/employee-experience.html',
  '/work/wiseway.html',
  '/build-lab.html',
  '/build-lab/calora.html',
  '/build-lab/pca.html',
  '/build-lab/spendsmart.html',
  '/contact.html',
  '/404.html',
];

for (const path of LEGACY_PAGES) {
  test(`legacy page ${path} returns 200`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
  });
}

test('CV PDF is served', async ({ request }) => {
  const res = await request.get('/assets/Purnet_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
});

test('legacy case study loads its images', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/assets/') && r.status() >= 400) failed.push(r.url()); });
  await page.goto('/work/auto-qa.html');
  await page.waitForLoadState('networkidle');
  expect(failed).toEqual([]);
});
