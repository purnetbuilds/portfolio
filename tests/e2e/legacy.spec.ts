import { test, expect } from '@playwright/test';

const LEGACY_PAGES = [
  '/404.html',
];

// The legacy /work/*.html files are gone: the Astro case studies serve these paths now.
// The .html → clean redirect is a Vercel feature, checked on the deployment by scripts/check-urls.sh.
const CASE_PAGES = ['/work/auto-qa', '/work/employee-experience', '/work/wiseway', '/work/hospital-booking'];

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

test('/contact is the Astro page', async ({ request }) => {
  const res = await request.get('/contact');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('Send me a');
});

test('CV PDF is served', async ({ request }) => {
  const res = await request.get('/assets/Purnet_UX_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
});

test('old Build Lab pages forward to the live apps', async ({ request }) => {
  const apps = { calora: 'calora-ten', pca: 'pca-phi', spendsmart: 'spendsmart-pink' };
  for (const [page, site] of Object.entries(apps))
    for (const path of [`/build-lab/${page}.html`, `/build-lab/${page}`]) {
      const res = await request.get(path, { maxRedirects: 0 });
      test.skip(res.status() === 404, 'vercel.json redirects not served by the local preview');
      expect(res.status(), path).toBeGreaterThanOrEqual(300);
      expect(res.headers()['location'], path).toContain(`https://${site}.vercel.app`);
    }
});

test('old CV URL redirects to the current CV', async ({ request }) => {
  const res = await request.get('/assets/Purnet_resume.pdf', { maxRedirects: 0 });
  // The redirect lives in vercel.json, so only a Vercel-served build answers 3xx; the local preview 404s.
  test.skip(res.status() === 404, 'vercel.json redirects not served by the local preview');
  expect(res.status()).toBeGreaterThanOrEqual(300);
  expect(res.headers()['location']).toContain('/assets/Purnet_UX_resume.pdf');
});
