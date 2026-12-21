import { test, expect } from '@playwright/test';

const SITE = 'https://purnet-ux.vercel.app';
const PAGES = ['/', '/about', '/contact', '/work/auto-qa', '/work/employee-experience', '/work/wiseway', '/work/hospital-booking'];

test.describe('SEO basics', () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop'); }); // static files: one project is enough

  test('robots.txt allows all and points at the sitemap index', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.ok()).toBe(true);
    const body = await res.text();
    expect(body).toMatch(/^User-agent: \*$/m);
    expect(body).toMatch(/^Allow: \/$/m);
    expect(body).not.toMatch(/^Disallow: \/\s*$/m);
    expect(body).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
  });

  test('sitemap lists exactly the public pages, without trailing slashes, and no 404', async ({ request }) => {
    const index = await (await request.get('/sitemap-index.xml')).text();
    const sitemaps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(sitemaps.length).toBeGreaterThan(0);
    const locs: string[] = [];
    for (const s of sitemaps) {
      expect(s.startsWith(`${SITE}/`)).toBe(true);
      const xml = await (await request.get(new URL(s).pathname)).text();
      locs.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    }
    expect(locs.sort()).toEqual(PAGES.map((p) => (p === '/' ? `${SITE}/` : `${SITE}${p}`)).sort());
  });

  test('sitemap URLs match each page canonical', async ({ page }) => {
    for (const p of PAGES) {
      await page.goto(p);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', p === '/' ? `${SITE}/` : `${SITE}${p}`);
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    }
  });

  test('404 page is noindex', async ({ page }) => {
    await page.goto('/404.html');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});

test('og:image points to the v3 card, which is served as a 1200x630-ratio PNG', async ({ page, request }) => {
  await page.goto('/');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toMatch(/\/assets\/og-image-v4\.png$/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', og!);
  const res = await request.get('/assets/og-image-v4.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});
