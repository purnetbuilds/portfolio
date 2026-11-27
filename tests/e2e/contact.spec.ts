import { test, expect, type Page } from '@playwright/test';
import { collectErrors, motionReady, activeTweens } from './helpers';

const ENDPOINT = 'https://formspree.io/f/xwvyqzwa';
const EMAIL = 'subs.purnet@gmail.com';

/** Intercepts every Formspree request; never lets one leave the machine. */
async function mockFormspree(page: Page, status = 200) {
  const bodies: string[] = [];
  await page.route('https://formspree.io/**', async (route) => {
    bodies.push(route.request().postData() ?? '');
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(status === 200 ? { ok: true } : { error: 'nope' }),
    });
  });
  return bodies;
}

async function fill(page: Page) {
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace');
  await page.getByLabel('Email', { exact: true }).fill('ada@example.com');
  await page.getByLabel('Message', { exact: true }).fill('Hello there');
}

test('renders the copy, three chips, and no console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/contact');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Send me a message.');
  await expect(page.getByText("I'll get back to you within the next 48 hours.")).toBeVisible();
  await expect(page.getByText('Taking on select engagements for 2026.')).toBeVisible();
  const group = page.getByRole('group', { name: /What's it about\? \(optional\)/ });
  await expect(group.getByRole('radio')).toHaveCount(3);
  for (const n of ['Full-time role', 'Freelance project', 'Just saying hi']) {
    await expect(group.getByRole('radio', { name: n })).toBeAttached();
  }
  await expect(page.locator('main').getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('main').getByRole('link', { name: /Résumé/ })).toHaveAttribute('href', '/assets/Purnet_resume.pdf');
  await expect(page.locator('main').getByRole('link', { name: EMAIL })).toHaveAttribute('href', `mailto:${EMAIL}`);
  expect(errors).toEqual([]);
});

test('Nav Contact and homepage "Let\'s talk" go to /contact', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Let’s talk ↗' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.goto('/');
  if (info.project.name === 'desktop') {
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }).click();
  } else {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Contact' }).click();
  }
  await expect(page).toHaveURL(/\/contact$/);
});

test('empty submit shows three errors, focuses name, sets aria-invalid', async ({ page }) => {
  const bodies = await mockFormspree(page);
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Please enter your name.')).toBeVisible();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Please write a message.')).toBeVisible();
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
  for (const l of ['Name', 'Email', 'Message']) {
    const f = page.getByLabel(l, { exact: true });
    await expect(f).toHaveAttribute('aria-invalid', 'true');
    await expect(f).toHaveAttribute('aria-describedby', /.+/);
  }
  expect(bodies).toHaveLength(0);
});

test('invalid email shows the email error only', async ({ page }) => {
  await mockFormspree(page);
  await page.goto('/contact');
  await fill(page);
  await page.getByLabel('Email', { exact: true }).fill('not-an-email');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Please enter your name.')).toBeHidden();
  await expect(page.getByLabel('Email', { exact: true })).toBeFocused();
});

test('chips: arrow keys move the selection and the value is submitted', async ({ page }) => {
  const bodies = await mockFormspree(page);
  await page.goto('/contact');
  const group = page.getByRole('group', { name: /What's it about/ });
  await group.getByRole('radio', { name: 'Full-time role' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Freelance project' })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Just saying hi' })).toBeChecked();
  await fill(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Message sent.' })).toBeVisible();
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toContain('Just saying hi');
});

test('submit success posts all fields, replaces the form, focuses the heading', async ({ page }) => {
  const bodies = await mockFormspree(page);
  const reqs: string[] = [];
  page.on('request', (r) => { if (r.url().startsWith('https://formspree.io/')) reqs.push(r.url()); });
  await page.goto('/contact');
  await page.getByRole('radio', { name: 'Freelance project' }).check({ force: true });
  await fill(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const h = page.getByRole('heading', { level: 2, name: 'Message sent.' });
  await expect(h).toBeVisible();
  await expect(h).toBeFocused();
  await expect(page.getByText("Thanks for reaching out — I'll be in touch within 48 hours.")).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to work' })).toHaveAttribute('href', '/#work');
  await expect(page.getByLabel('Name', { exact: true })).toBeHidden();
  expect(reqs).toEqual([ENDPOINT]);
  for (const v of ['Ada Lovelace', 'ada@example.com', 'Hello there', 'Freelance project']) expect(bodies[0]).toContain(v);
});

test('submit failure shows an alert, keeps values, re-enables the button', async ({ page }) => {
  await mockFormspree(page, 500);
  await page.goto('/contact');
  await fill(page);
  await page.getByRole('button', { name: 'Send message' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Something went wrong. Please try again, or email me directly at');
  await expect(alert).toContainText(EMAIL);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lovelace');
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Hello there');
  await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled();
});

test('honeypot: success shown, nothing sent', async ({ page }) => {
  const bodies = await mockFormspree(page);
  await page.goto('/contact');
  await fill(page);
  await page.locator('input[name="_gotcha"]').evaluate((el: HTMLInputElement) => { el.value = 'bot'; });
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Message sent.' })).toBeVisible();
  expect(bodies).toHaveLength(0);
});

test('copy email button copies the address and says Copied', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/contact');
  const btn = page.locator('button[data-copy]');
  await btn.click();
  await expect(btn).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
  await expect(btn).toHaveText('Copy', { timeout: 4000 });
});

test('honeypot markup and native form attributes (works without JS)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/contact');
  const form = page.locator('form');
  await expect(form).toHaveAttribute('action', ENDPOINT);
  await expect(form).toHaveAttribute('method', /post/i);
  const hp = page.locator('input[name="_gotcha"]');
  await expect(hp).toHaveAttribute('tabindex', '-1');
  await expect(hp).toHaveAttribute('autocomplete', 'off');
  await expect(hp).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
  await ctx.close();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no active tweens after load', async ({ page }) => {
    await page.goto('/contact');
    await motionReady(page);
    await page.waitForTimeout(500);
    expect(await activeTweens(page)).toBe(0);
  });
});
