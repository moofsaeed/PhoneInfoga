# Read to Speak 2.0: audit and plan

Date: 2026-12-19. Scope: the live code on `master` (merge of PR #8), every page at phone width (390px) and desktop, the database and access rules, and the brief "Read to Speak 2.0".

## How the audit was done

- Crawled every page linked from the site at 390px with Playwright: status, title, h1, horizontal overflow, buttons without a name, console errors.
- Ran `npm test` (51 tests), `npm run check` (lint, typecheck, build) and `npm run curriculum:check` (160/160 lessons, no repeated target word).
- Read the code of the layout, navigation, home page, dashboard, lesson player, speech hooks, progress store, practice engine, access and payments.
- Checked the production database earlier today: migrations applied, row-level security on every table, advisors clean except two intended INFO items.

## What already works (kept as is)

- 8 levels, 16 books, 160 lessons, the six-step lesson and the word tracking grid.
- Progress in localStorage, synced to the account when signed in. Points, daily goal, streak with a weekly freeze, badges, spaced review.
- Placement test, end-of-book tests, printable books for buyers.
- Accounts with an emailed code, server-side access checks, Moyasar payments with server verification, a shared rate limit.
- No broken links, no overflow at 390px, every button has a name, no console errors on public pages.

## Issues found

Priority: P1 hurts learning or trust now; P2 is a clear gap in the product; P3 is polish.

| # | Issue | Cause | Priority | Fix |
|---|---|---|---|---|
| 1 | "Your browser does not support audio" appears in some browsers (seen in the review of lesson 1). | All audio is the browser's own speech engine (Web Speech API). In-app browsers (WhatsApp, Instagram), some Android builds and automated browsers have no voices, so there is no sound at all. | P1 | An audio provider layer: recorded audio files first, browser voice as a fallback. Record American and British voices from public-domain voice models (LJSpeech, Cori). Phase 3. |
| 2 | Only one accent, chosen automatically. | The voice picker prefers en-US. | P2 | Accent choice (American / British) in settings, used by every player. Phase 3, with #1. |
| 3 | Shadowing shows "% of words matched", which a learner can read as a pronunciation score. | The check compares recognised text with the sentence. | P2 | Rename it "words recognised" and explain that it is speech recognition, not pronunciation scoring. Real pronunciation scoring needs a specialised service. Phase 3. |
| 4 | Visual identity: hot pink on pale cyan, a Latin display font (Space Grotesk) used for Arabic headings, heavy glows and gradients. | First design pass. | P2 | New identity "Read to Speak 2.0": violet primary, navy, amber highlight, IBM Plex Sans Arabic + Inter + Plus Jakarta Sans, tokens for light and dark, Lucide icons, quieter surfaces. Phase 1. |
| 5 | Navigation mixes the public site and the learner's app: the same header for visitors and learners, placement and pricing next to the learner tabs, three copies of the same links (header, bottom bar, footer). | One shared layout. | P2 | Two shells: a public header and footer for the marketing pages, and a learner app with a sidebar on desktop and a bottom bar on phones. Phase 1. |
| 6 | The home page swaps between the welcome page and the dashboard on the device. A returning learner never sees the landing page, and the dashboard has no address of its own. | `HomeSwitch`. | P2 | A real landing page at `/` and a dashboard at `/dashboard`. The landing page sends learners with progress to their dashboard with one tap. Phase 1. |
| 7 | No FAQ, no help page, no free-lessons page. | Not built yet. | P2 | `/faq`, `/help`, `/free`. Phase 1. |
| 8 | The lessons page lists all 160 lessons in folded boxes: no map, no search, no filter, no "you are here". | First version of the list. | P2 | A learning journey: level map with progress rings, current lesson picked automatically, search and filters, grid or list. Phase 2. |
| 9 | The dashboard has no study minutes, no tests summary, no recommendations, no monthly view. | The data for minutes is not recorded. | P2 | Phase 1: tests summary, rules-based recommendations, words learned and mastered. Phase 2: record study minutes from now on (no invented history). |
| 10 | Lesson page: dev warning "params accessed outside Suspense may prevent instant navigation". | `LessonPage` awaits `params` before the Suspense boundary. | P3 | Move the param read inside Suspense. Phase 2, with the lesson redesign. |
| 11 | A wrong level in `/test/X/2` returns status 200 with the not-found page. | `notFound()` runs inside a streamed Suspense boundary, after the status is sent. | P3 | Accept (the page says "not found" and is `noindex`), or validate the params before streaming. |
| 12 | No Open Graph image, no `sitemap.xml`, no `robots.txt`. | Not built yet. | P3 | Add them with the new landing page. Phase 1. |
| 13 | Speaking Lab, AI coach modes, real-life simulator, vocabulary notebook and FSRS are missing. | New scope in the 2.0 brief. | P2 | Phases 3 to 5. |
| 14 | Content of the 160 lessons has not been re-read end to end since the beginner levels were added. | — | P2 | Phase 6: spelling, grammar, Arabic translation, level fit and answer keys, lesson by lesson, with a script for the mechanical checks. |

## Phases

1. **Identity and structure** (this phase): design system and tokens, Lucide icons, new logo; public site shell and learner app shell; new landing page; `/dashboard`; `/faq`, `/help`, `/free`; achievements, tests and settings pages; sitemap, robots, Open Graph.
2. **Learning journey and lessons**: level map, search and filters, lesson time and objectives, lesson completion screen, study minutes, lesson step upgrades that need no new service.
3. **Audio and speaking**: audio provider layer, recorded American and British audio for all lessons, record and replay in shadowing, Speaking Lab with exercises for common errors of Arabic speakers.
4. **AI coach and real-life simulator**: conversation modes, branching scenarios, end-of-chat report, rate and cost limits, all through the server-side AI module.
5. **Vocabulary system**: FSRS-style scheduler that keeps the existing review history, word states, notebook, favourites, new exercise types.
6. **Content review** of the 160 lessons and 16 books.

Each phase ends with tests, a build, a phone-width browser check, and a branch push. Nothing reaches production without the owner's approval.

## Rules followed

- No working feature removed, no progress lost, lesson ids and links unchanged, prices unchanged.
- No fake reviews, testimonials or numbers; no promised results.
- No button for a feature that does not work yet.
- Keys stay on the server.
