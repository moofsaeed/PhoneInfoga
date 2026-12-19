# Project guide for AI coding agents

Read `AGENTS.md` first. It holds the Next.js 16 rule: read the guide in `node_modules/next/dist/docs/` before you use an API.

## What this is

"اقرأ لتتكلم / Read to Speak" is an English-speaking course for Arabic-speaking adults, Pre-A1 → C1. It has 8 levels (Pre-A1 تمهيدي, A1, A2, B1, B1+, B2, B2+, C1), and each level has 2 books.

Every lesson is one study session in six steps:
- input: `listen`, `shadow`, `read`, `words`;
- output: `speak` (AI correction) and `chat` (AI study partner).

A word tracking grid sits beside the steps. It fills itself when the learner uses a target word in `speak` or `chat`.

The product's one rule: **every new word is used in speech in the same session.**

## Stack

- Next.js 16 App Router (`cacheComponents` on), React 19, TypeScript strict, Tailwind v4, zod 4.
- **AI:** only through `src/lib/ai/index.ts`. It is server-only. Its two providers are the Anthropic SDK and any OpenAI-compatible server.
- **Speech:** the browser's Web Speech API, in `src/hooks/use-tts.ts` and `src/hooks/use-speech-recognition.ts`.
- **Progress:** `src/lib/progress/store.ts`, through the hook in `src/hooks/use-progress.ts`. It is kept in localStorage behind a replaceable `ProgressStorage` adapter (`setProgressStorage`). For signed-in users, `src/lib/progress/supabase-storage.ts` replaces it (registered by `ProgressSync`): it merges local progress into the account (`merge.ts`) and upserts `lesson_progress` with a debounce. Components never talk to Supabase for progress.
- **Practice (motivation):** `src/lib/progress/practice.ts` derives points (XP), level, daily goal, streak (one missed day a week forgiven), badges and spaced word review (1, 3, 7, 16, 35 days) from the progress state. Its data (`wordReview`, `dayXp`) lives inside each lesson's record, so it syncs with no extra table. Pages: `/dashboard` (the "continue" card first, then rule-based suggestions from `src/lib/progress/next-steps.ts`, then today's practice), `/review`, `/achievements`, `/tests`, `/settings`. `/progress` redirects to `/dashboard`. The research behind it is in `content/method-review.md` and `/method`.
- **Placement test (optional):** `/placement`, in `src/lib/placement/` (item bank, adaptive routing, can-do statements) and `src/components/placement/PlacementTest.tsx`. The result stays on the device (`iqra-placement`); the lessons page marks the suggested level. Specification and sources: `content/placement-test.md`. Keep every level's bank at 6+ written and 2+ listening items (the test file checks it).
- **End-of-book tests:** `/test/[level]/[book]`, in `src/lib/book-test/build.ts` (builder and scoring, tested) and `src/components/booktest/BookTest.tsx`. Each attempt builds 20 new questions from the book's own lessons; results stay on the device (`iqra-book-tests`); pass mark 70%. Gated like the book's lessons. Specification and sources: `content/book-tests.md`.
- **Accounts (optional):** Supabase through `@supabase/ssr`, in `src/lib/supabase/`. Every feature must still work with no Supabase env (signed out, everything open). The database lives in `supabase/migrations/`; add a new migration file, never edit an applied one.
- **Access:** `src/lib/access.ts` decides who opens which lesson (free = book 1, lesson 1 of each level; `profiles.plan` or `purchases` for the rest). Check it on the server: in the lesson page and in every AI route. `profiles.plan` stays not writable from the browser.
- **Lessons source:** `src/lib/lessons.ts` merges the JSON files with published rows of the `lessons` table (admin-created in `/admin`). Read lessons only through its functions; after a write, call `updateTag(LESSONS_TAG)`.
- **Payments:** Moyasar, in `src/lib/payments/`:
  - `products.ts`: products (`level-XX`, `series`) and VAT-inclusive prices in halalas from env. Never hard-code a price in a component.
  - `moyasar.ts`: the only module that calls Moyasar. `fulfill.ts`: webhook handler and fulfilment, free of `server-only` so `fulfill.test.ts` runs it with mocks. `server.ts`: wiring with the service role key.
  - A payment counts only after it is fetched back from Moyasar and matches its checkout's amount and currency. Every sale writes a `purchases` row (`provider_ref` unique); level access comes from those rows.
  - `/books/[level]` (printable books) is for buyers only.
- **Rate limit:** `rateLimit(req, userId)` in `src/lib/api.ts`, shared through Postgres (`hit_rate_limit`).

## Conventions

- **Language and direction:** the UI is Arabic, `dir="rtl"`. English learning text uses the `.en` class (LTR, Inter font); put it on an inline span inside Arabic blocks. Headings use the display font (Plus Jakarta Sans with IBM Plex Sans Arabic). The full design system is in `content/design-system.md`.
- **Layout:** public pages live in `src/app/(site)` (header and footer); learner pages live in `src/app/(app)` (sidebar on desktop, bottom tabs on phones, `AppNav`). Route groups do not change URLs. Icons come only from `src/components/ui/Icon.tsx` (Lucide).
- **Colours:** use only the CSS variables in `src/app/globals.css`, through Tailwind:
  - `ground`, `surface`, `surface-2`, `ink`, `muted`, `line`, `line-strong`, `navy`;
  - `accent`, `accent-strong`, `accent-ink`, `accent-soft` (violet, the brand colour);
  - `highlight`, `highlight-ink`, `highlight-soft`, `highlight-text` (amber, for streaks and due items);
  - `success`, `success-soft`, `danger`, `danger-soft`.

  Every colour must work in both the light and the dark theme. Use `accent-strong` for small accent text.
- **Accessibility:** touch targets are at least 44px (`.btn`, `min-h-11`). Keep focus visible and respect `prefers-reduced-motion`.
- **Lessons:** JSON files in `content/lessons/`, checked by `LessonSchema` in `src/lib/lesson-schema.ts`. The schema also checks that every target word appears in the passage. The file name must equal the lesson `id`.
  - After you add or edit a file, run `npm run lessons:index`.
  - Never edit `src/content/lessons.generated.ts` by hand.
  - To generate a lesson: `npm run lesson:new -- --level B1 --book 1 --title "…" [--topic "…"] [--order N] [--force]`.
- **AI prompts:** all of them live in `src/lib/ai/prompts.ts`.
- **API routes:** they read input through `readJson` in `src/lib/api.ts` (zod, size cap, Arabic errors). They look lessons up on the server, and trust client text only as the learner's own answer.
- **Secrets stay on the server.** The AI module imports `server-only`. Never add `NEXT_PUBLIC_` to a key.
- **Before finishing any change:** run `npm run check` (lint, typecheck, build). For UI changes, also open the page in a browser at phone width.
