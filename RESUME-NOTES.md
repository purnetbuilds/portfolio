# Resume notes — portfolio · 13 Dec 2026

_Pushed on **Sunday, 13 December 2026** from a cloud session (no Mac attached). Add new notes as new dated sections so you can see which note came from which day._

## Where `main` stands

- **Last commit:** `ac7e303`, Dec 9, 20:47 IST: *Clip the Wiseway tile's hover zoom to the phone screen*
  - `src/components/WorkTile.astro`: phone-media tiles now wrap the `<Image>` in a `.tile__glass` span (rounded, `overflow: hidden`), so the hover zoom stays inside the bezel. The frame itself stays `overflow: visible` because of the side buttons.
- `v3-astro` points at the same commit as `main` (`ac7e303`), so they are in sync.

## What Dec 9 covered (newest first)

1. Wiseway tile hover zoom clipped to the phone screen (`ac7e303`)
2. Pixel-style phone frame on the Wiseway tile and case visuals (`594fe02`): `WorkTile.astro`, `case/DecisionVisual.astro`, `tests/e2e/owner-bugs.spec.ts`
3. `v3-astro` merged into main (`4fdd306`)
4. OG card v4: white role chips and a Pixel-style phone frame (`f3803a6`)
5. LinkedIn URL changed to the custom profile link (`562387d` / `6b7af44`, the same change committed twice)
6. Copy: Auto QA described as a redesign, not 0-to-1; Framer line toned down (`20cfdef`)
7. Case hero: light 20% crop with a diagonal pan and a Pixel frame (`e4ad9e3`)
8. White chips on the hero and work tiles, with warm gray chip text at 7.7:1 contrast (`5cd00ce`, `b218746`)

## Unmerged work: check this first

- **`cursor-dog`**: 3 commits from **Dec 11**, newer than main and not merged:
  - Adds the cursor dog, ported from the PMM site: `src/components/CursorDog.astro` (about 316 lines), sprites in `public/dog/*.svg`, a paw toggle in `Nav.astro`, wired into `layouts/Base.astro`
  - Its last change: a subtle paw tooltip kept inside the nav, with the dog kept below the nav
  - **To do:** run it locally, check the tooltip, reduced-motion and mobile behaviour, then merge into main if it looks right.

## Old branches (probably safe to clean up)

- `v3` (last commit Oct 31), `figma/snack-feast-ae92` (Oct 31) and `vercel/install-vercel-web-analytics-8xn04v` (Sep 23) are all 60 to 70 commits off main and stale. Check whether the Vercel Web Analytics change made it into main another way, then delete what you no longer need.

## On the Mac

```sh
git checkout main && git pull
git fetch origin cursor-dog && git checkout cursor-dog
npm run dev                 # look at the dog and the paw toggle
npm run check && npm test && npm run test:e2e -- --trace off
```

- Since the Pixel frame changes, make sure `tests/e2e/owner-bugs.spec.ts` still passes.
- Optionally run `npm run lighthouse` after merging the dog, because it adds a script to every page.

## Idea: reposition Post Call Analysis (added 13 Dec 2026)

**The idea:** reframe Post Call Analysis as the **revamp of a vibe-coded project**.

**Why:** PMs and developers can now vibe-code prototypes quickly on their own. What agencies are starting to look for is designers who can take those vibe-coded projects and turn them into real products. Showing that skill should make this case study stronger.

**Where it lives now:** it's only a Build Lab card ("Between the Builds"), not a full case study:
- `src/data/builds.ts` (id `pca`): "No-code dashboard builder for call insights", linking to `/build-lab/pca.html`
- The v3 brainstorm notes group it with Auto QA under "100% workflow adoption": `docs/superpowers/specs/2026-11-26-portfolio-v3-brainstorm-notes.md`

**To think through when you pick this up:**
- Promote it to a full case study, or reframe it inside the Build Lab?
- Story structure: the vibe-coded starting point → what was wrong with it (UX, information architecture, consistency, edge cases, accessibility) → what you changed and why → the result
- Gather before and after material: screenshots or recordings of the vibe-coded version next to the revamped one
- Was the original built by a PM or dev, or by you? Be honest about who built what.
- Update the card description and image alt text in `builds.ts` to match the new framing
- Avoid overlap with the Auto QA copy, which was just reframed as a redesign on 9 Dec

## Progress · 14 Dec 2026

_Checked from the cloud session. `main` hasn't changed since 13 Dec; it is still at `ac7e303`._

**`cursor-dog`: tested and ready to merge**
- Merged with the current `main` in a scratch copy: no conflicts. `astro check` passes, the build passes, and all 108 unit tests pass with the fix below.
- Browser tests: 375 pass. The only 2 failures also fail on `main` without the dog (see below).
- Checked by hand in a browser:
  - The dog follows the pointer and sits beside it.
  - The "Hide doggo" tooltip stays inside the nav.
  - The paw toggle hides the dog, saves the choice and switches its label to "Show doggo".
  - The dog and toggle are hidden with reduced motion and on phones.
  - No console errors.
- **Still to do:** merge into `main` (waiting on your OK).

**Fixed: a unit test failing on `main`**
- `tests/unit/about.test.ts` failed because the Framer line was toned down in `src/data/about.ts` on 9 Dec, but `docs/copy/2026-11-28-about-copy.md` still had the old line. I updated the doc to "Customised templates for freelance client sites." The fix is on the `claude/stoic-volta-t9b5hk` branch, not `main` yet.

**Open: 2 browser tests failing on the Auto QA case page (desktop)**
- `tests/e2e/case-motion.spec.ts:230`: the case index never marks "Outcome" as active after scrolling to `#outcome`
- `tests/e2e/case-motion.spec.ts:542`: with reduced motion, clicking the index doesn't jump in one step
- They were already failing on 8 Dec, so the 9 Dec work didn't cause them. The cloud container runs a different Chromium build than the project expects, so **re-run them on the Mac first**. If they pass there, ignore them. If they fail there too, the likely cause is that `#outcome` sits too close to the bottom of the page to scroll to the top.

**Post Call Analysis: what exists today**
- `public/build-lab/pca.html` is only a wrapper that embeds the live prototype at `https://pca-phi.vercel.app`. There's no case study file.
- Full case studies are Markdown in `src/content/work/` (`auto-qa.md`, `employee-experience.md`, `wiseway.md`). A repositioned Post Call Analysis would be a new `src/content/work/` entry, using one of those as the template.
- **Needs your input before drafting:**
  - Is `pca-phi.vercel.app` the vibe-coded original or your revamp?
  - Who built the original?
  - Do you have screenshots of the "before" state?

**Resume PDF is out of date (checked 14 Dec 2026)**
- The live site (`/assets/Purnet_resume.pdf`) serves exactly the same file as `main`. It was last committed on 27 Nov and generated on 1 Jun 2026. None of the 9 Dec corrections are in it.
- It doesn't match the site in these places:
  - **Auto QA:** says "Designed and shipped a QA platform from 0-to-1". The site now calls it a redesign.
  - **Framer:** says "built portfolio and marketing sites in Framer … improving client conversion rates by ~20%". The site toned this down to "Customised templates for freelance client sites."
  - **LinkedIn link:** goes to the old `/in/purnet-moirangthem-460a63b3/` URL. The site uses `/in/purnet-moirangthem`.
  - **Email:** `purnet.92@gmail.com`. The site's contact link uses a different address. Decide which one you want.
  - **Portfolio link:** goes to `purnet-portfolio.vercel.app`. Check that this still works or should point to the current site.
  - **Post Call Analysis bullet:** if the case study is repositioned as a vibe-coded revamp, consider updating this bullet too.
- The PDF was made with ReportLab, but there's no generator script in the repo. Find the source on the Mac, regenerate it, and replace `public/assets/Purnet_resume.pdf`.

**Resume vs site: full comparison (14 Dec 2026)**

Must fix (the resume contradicts the site):
1. **Auto QA:** the resume says "from 0-to-1". The site says redesign.
2. **"0-to-1" in the summary:** the summary says "track record of shipping 0-to-1 … products". This also contradicts the redesign correction.
3. **Framer:** the resume claims "built portfolio and marketing sites … improving client conversion rates by ~20%". The site says "Customised templates for freelance client sites."
4. **Links:** the LinkedIn link is the old URL, the email may differ from the site's, and the portfolio link goes to `purnet-portfolio.vercel.app`.

Decide which side is right:
5. **The ~25% project:** the resume calls it an "agentic AI platform adopted across video and operations teams" (LLM model selection, chat-to-to-do feature). The site calls it the Employee Experience Platform, for four personas (agents, team leads, HR, leadership), with an HR hub and an automation builder.
6. **Kapture dates:** the resume says "Jul 2024 – May 2026", which reads as a past job. The site hero chip says "UI/UX Designer @ Kapture CX", which reads as current.
7. **Seniority:** the resume says "Associate Product Designer", but the homepage meta description in `src/pages/index.astro` says "Senior product designer". The meta description is probably the one to fix.
8. **Shija Hospitals:** the resume says "task completion rates by ~18%". The 26 Nov brainstorm notes refined this to drop-off reduction, and the site now shows no metric.

Worth adding:
9. **WiseWay** (2024 academic case study, WCAG AA, tested with people aged 65–82) isn't on the resume.
10. **The ~30% handoff figure:** the site ties it to the 60+ component Figma system. Mention that number.
11. **Tools:** the resume is missing GitHub and Vercel, which back the "Systems Prototyper" pitch.
12. **Minor:** the resume says "Bengaluru" and the site says "Bangalore". The freelance/internship role (Sep 2023 – Jan 2025) overlaps the Kapture role (Jul 2024 onward), which may confuse a reader.

**Your answers on the resume (14 Dec 2026)**
1. **Auto QA:** you want to show full 0-to-1 ownership. Still open: was the old QA a manual process or an existing software tool? That decides the wording (see the chat).
2. **"0-to-1" in the summary:** agreed to fix.
3. **Framer:** use the "customised templates" wording and drop the ~20% conversion claim. Only mention clients if real client sites were built.
4. **LinkedIn:** https://www.linkedin.com/in/purnet-moirangthem
5. **Employee Experience:** Kapture has about 400 employees. The marketing team was the main, long-term user during your time there. The resume's "video and operations teams" is wrong and should say marketing. Still open: does ~25% measure an efficiency gain, or the share of employees using it?
- **Still to answer:** whether you're still at Kapture, Associate vs Senior, the Shija ~18% figure, and which email to use.
- **Update (14 Dec):** Auto QA keeps "0-to-1" (the old QA was a fully manual process), you left Kapture in May 2026, your title was "UI/UX Designer", and the resume email is purnet.92@gmail.com. Full draft: `docs/copy/2026-12-14-resume-draft.md`. Still open: what the ~25% measures, whether WiseWay goes in its own section, and the Shija number.

**Review of the Gemini resume (Design_Master_Resume.pdf, 14 Dec 2026)**
- Correct: the Auto QA 0-to-1 bullet, the 60+ component system, the Shija bullet, WiseWay under Designerrs, the LinkedIn and portfolio links, the email, the UI/UX title and the end date.
- Must fix:
  - The Post Call Analysis bullet was dropped.
  - The Framer bullet adds "for SaaS, finance, and eCommerce clients".
  - "4+ years" reads as 4 years of UX; it's about 2.5.
  - GitHub and Vercel appear twice in the tools.
  - "lIDE" starts with a lowercase L; it should be "IIDE".
  - The email isn't clickable.
- Check: new claims you need to confirm are true:
  - "real-time streaming states" in the Employee Experience bullet
  - the ~25% figure, which is still unconfirmed
  - "component libraries for independent clients"
  - the Dentsu art-direction bullet
- Check: the Kapture internship is gone and the freelance end date is now Jun 2024.
- Format: the resume is now 2 pages instead of 1. The Prime Focus bullets are indented further than the rest, and "June" should be "Jun".

## Resume v2 check · 15 Dec 2026
- All the changes from the Gemini prompt are in, and nothing else in the text changed. The email, portfolio and LinkedIn links all work.
- You chose to describe the ~25% as "used by roughly a quarter of the company's ~400 employees". **The site still says "~25% team efficiency"**, on the homepage tile (`src/data/projects.ts`) and in the Employee Experience case study (`src/content/work/employee-experience.md`). Both need to change.
- Small layout issues remain: a Dentsu bullet splits across the page break, and there's an extra blank line before the Prime Focus bullets.
- **Site changes still to make:**
  - the Employee Experience metric
  - Auto QA back to "0-to-1"
  - the Kapture hero chip, so it doesn't read as a current job
  - "Senior" removed from the homepage meta description
  - the contact email
  - replace `public/assets/Purnet_resume.pdf` with the new resume
- **15 Dec:** the summary will say "5+ years of experience across UX, brand and creative strategy". The dates add up to about 5.75 years: about 2.75 in UX and about 3 in brand and creative. The earlier "4 years in brand" was a miscount.
- **15 Dec, v4 resume:** the text is final. You chose Lovable on purpose and removed WiseWay. It's 2 pages, and all 3 links work. Small leftovers: the Shija bullet splits across the page break, the bullet sizes are mixed, and the Horus and Prime Focus headings sit slightly further right than the others. Next: put it on the site and make the site edits.

## Site updated to match the resume · 15 Dec 2026 (on `claude/stoic-volta-t9b5hk`, not on `main` yet)
- **Resume file:** `public/assets/Purnet_UX_resume.pdf` is the v4 PDF from the chat (sha256 `2be78721…`). The old `Purnet_resume.pdf` is removed, and `vercel.json` redirects the old URL to the new file.
- **Email:** purnet.92@gmail.com on the contact page, footer and every other mailto link.
- **Hero chip:** "Ex-UI/UX Designer @ Kapture CX". The homepage meta description now starts "Product designer" instead of "Senior".
- **Auto QA:** "0-to-1" restored in the case study and in the copy doc.
- **Employee Experience:** the tile reads "~25% EMPLOYEE ADOPTION". The case study says it was adopted by about a quarter of ~400 employees, led by marketing.
- **Tests:** updated to match. 108 unit tests pass and 375 browser tests pass; the only 2 failures are the case-index tests that were already failing.
