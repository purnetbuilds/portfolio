# Portfolio v3 — Contact page

**Date:** 2026-11-28
**Branch:** `v3-astro`
**Status:** Approved by owner (with topic chips)
**Builds on:** Phase 1 and Phase 2 specs. The tokens, Base layout, Nav, Footer and motion rules all carry over.

## Goal

Rebuild the legacy `public/contact.html` as an Astro page in the v3 look. The UX and functions stay the same, with a handful of small improvements.

## Layout

There are two columns on desktop (≥1024). On tablet and mobile they stack, with the text first. The page uses the shared `Base` layout, Nav and Footer.

**Left column**
- Eyebrow label: `Contact`.
- H1: "Send me a message." This uses the hero name scale. "message." may be set in the Instrument Serif italic accent, matching the homepage *effortless* treatment.
- Lines, in this exact copy:
  - "I'll get back to you within the next 48 hours."
  - "Taking on select engagements for 2026."
- Direct links:
  - **Email:** shows the address from `SITE.emailHref` (with the `mailto:` stripped) as selectable text, plus a **Copy** button. On click, the button copies the address via `navigator.clipboard.writeText`, changes its label to "Copied" for about 2s and announces this through an `aria-live="polite"` region. If the clipboard call fails, it selects the text instead. The address is also a `mailto:` link.
  - **LinkedIn:** opens `SITE.linkedin` in a new tab, with `rel="noopener noreferrer"`.
  - **Résumé:** links to `SITE.cvPath`.

**Right column: the form card**
- A white `--surface` card with the 24px radius and `--line` border, matching CaseSummary.
- Topic chips sit above the fields, labelled "What's it about? (optional)". There are three single-select chips:
  - Full-time role
  - Freelance project
  - Just saying hi

  They are built as a radio group (`<fieldset>` + `<legend>` + visually styled radio inputs, `name="topic"`) and look like the site's `.chip`. The selected chip uses an ink fill with bg-coloured text. They are keyboard operable with the native radio arrow-key behaviour. A selection is optional, and selecting the same chip again does not deselect it, which is standard radio behaviour.
- The fields are the same as the legacy form: Name (`name`, autocomplete name), Email (`email`, type email, autocomplete email) and Message (`message`, textarea). All three are required. Each has a visible `<label>`.
- The hidden honeypot is kept exactly: `<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">`, visually hidden.
- Submit button label: "Send message". It uses the primary button style (ink fill) and is magnetic-free.

## Behaviour

- **Endpoint:** `https://formspree.io/f/xwvyqzwa`, the same endpoint as legacy, sent as a `fetch` POST with `Accept: application/json` and FormData that includes `topic` when one is selected.
  - The CSP already allows `connect-src` and `form-action` to formspree.io.
- **Without JS:** the form posts natively, with `action` set to the endpoint and `method` POST.
- **With JS:** submit is intercepted.
  - **Inline validation, on submit and on blur after the first submit:**
    - "Please enter your name."
    - "Please enter a valid email address."
    - "Please write a message."

    Each error sits under its field and is linked through `aria-describedby`, with `aria-invalid="true"` set on the field. Focus moves to the first invalid field.
  - **Sending:** the button is disabled, its label becomes "Sending…" and the form gets `aria-busy`.
  - **Success:** the form card is replaced with:
    - H2: "Message sent."
    - Line: "Thanks for reaching out — I'll be in touch within 48 hours."
    - A "Back to work" link to `/#work`.

    Focus moves to the H2, which has `tabindex="-1"`. The success state is announced.
  - **Failure** (network error or a non-OK response): an inline alert (`role="alert"`) reads "Something went wrong. Please try again, or email me directly at <address>." The fields keep their values and the button re-enables.
  - **Honeypot:** if `_gotcha` has a value, the form shows the success state without sending.
- **Motion:** a light entrance only, following the motion rules. With reduced motion it is instant, and nothing is hidden without JS. No new GSAP module is needed beyond a small `contact.ts` registered in `MODULES`, which no-ops elsewhere, or none at all.

## URLs and links

- The page is `src/pages/contact.astro` and is served at `/contact`. Delete `public/contact.html`.
- `vercel.json`: add a permanent redirect `/contact.html` → `/contact`, matching the work-page redirects. `cleanUrls` alone is not relied on.
- Update `scripts/check-urls.sh`: `/contact.html` must end at a 200 on `/contact`.
- Repoint every internal link to `/contact`:
  - the Nav (desktop and mobile menu);
  - the homepage ContactCta "Let's talk";
  - the Footer, if it links there;
  - legacy `public/build-lab*.html`, where links to `contact.html` / `../contact.html` change to `/contact`. That href edit is the only change allowed in those legacy files.
- The legacy contact page's dead footer links (Privacy Policy, Cookies, Terms) are removed by virtue of the new shared footer.
- The e2e test in `tests/e2e/legacy.spec.ts` that read case links from `/contact.html` is retired or rewritten. Its purpose (old case links reach new pages) is already covered by `check-urls.sh` and the tile tests.

## Build Lab back link and old index (owner decision, same batch)

**Back link**
- On `public/build-lab/{calora,pca,spendsmart}.html`, change the top-left `a.nav-back`:
  - `href="../build-lab.html"` becomes `href="/#builds"`;
  - visible text "Build Lab" becomes "Back", keeping the arrow svg;
  - add `aria-label="Back to Purnet's portfolio"`.
- Those are the only edits allowed in those legacy files.

**Old index**
- Delete `public/build-lab.html`.
- In `vercel.json`, add permanent redirects for `/build-lab` and `/build-lab.html` → `/#builds`. If Vercel drops a fragment in a redirect destination, use `/` and note it.
- In `scripts/check-urls.sh`, `/build-lab` and `/build-lab.html` must end at a 200 on `/`. Keep the `/build-lab/<app>` and `.html` app checks.
- Update `tests/e2e/legacy.spec.ts`:
  - drop `/build-lab.html` from the 200 list;
  - add a test that each app page's back link has `href="/#builds"`, reads "Back", and has the aria-label.

## Accessibility

- One H1. The landmarks are the shared nav, main and footer.
- Labels for every field.
- The chips are a real radio group with a legend.
- Errors are tied to their fields.
- A live region covers the copy confirmation and the form status.
- Contrast follows the token rules (`--ink-muted` only on `--bg` / `--surface`).
- Visible focus rings, including on the chips.

## Testing

- **Unit:** none required, unless pure helpers are extracted (e.g. an email validator), in which case test those.
- **E2E (both viewports unless noted):**
  - The page renders the copy above and the three chips. Nav "Contact" and the homepage "Let's talk" go to `/contact`.
  - Validation: submitting empty shows all three errors, focuses the name field and sets `aria-invalid`. An invalid email shows the email error.
  - Chips: arrow keys move the selection. The selected chip is the checked radio, and its value is included in the submitted payload.
  - Submit success: intercept `https://formspree.io/**` with `page.route`, return `{ ok: true }` / 200, and assert:
    - the request body has name, email, message and topic;
    - the success state replaces the form;
    - focus is on "Message sent.".
  - Submit failure: route a 500 response, then assert the alert text includes the email address, the values are kept and the button is re-enabled.
  - Honeypot: fill `_gotcha`. Success shows and no request is sent.
  - Copy email: grant clipboard permissions (desktop Chromium) and assert the label changes to "Copied" and the clipboard holds the address.
  - No-JS: the form has `action` = the Formspree URL and `method` = post, and all content is visible.
  - Reduced motion: no active tweens after load.
  - Console: zero errors.
- **Deployed preview:**
  - `check-urls.sh`: `/contact` returns 200 and `/contact.html` redirects to `/contact`.
  - Lighthouse (mobile) on `/contact`: Performance, Accessibility and Best Practices each ≥ 90 (best practices excluding the preview-only Vercel toolbar), CLS < 0.1.
