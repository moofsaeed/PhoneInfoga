# البرومبتات الجاهزة لتطوير المشروع

انسخ البرومبت المناسب والصقه في أداة برمجة بالذكاء الاصطناعي.

أفضل أداة لهذا المشروع هي **Claude Code**، لأنها تقرأ `CLAUDE.md` و`AGENTS.md` تلقائيًا. ويمكنك أيضًا استخدام Cursor أو Lovable أو Replit.

البرومبتات مكتوبة بالإنجليزي لأن أدوات البرمجة تفهمها بدقة أعلى.

| البرومبت | متى تستخدمه |
|---|---|
| **0** | تريد بناء المشروع كاملًا من الصفر في أي أداة، بدون هذا الكود. هذا هو الوصف الذي بُني منه الكود الحالي. |
| **1** | المرحلة الثانية: الحسابات والمزامنة ولوحة الإدارة، فوق هذا الكود. |
| **2** | المرحلة الثالثة: الدفع وبيع المستويات. |
| **3** | كتابة محتوى الكتب الـ 12. |
| **4** | أصوات أفضل وتقييم النطق وتطبيق الجوال. |

---

## البرومبت 0: المشروع كامل من الصفر

```text
Build a production-ready web app called "اقرأ لتتكلم" (Read to Speak): a structured English-speaking course for
Arabic-speaking adults, CEFR A2 → C1, organised as 6 levels (A2, B1, B1+, B2, B2+, C1) × 2 books, each book split
into lessons. The product's one rule: every new word the learner meets must be used in speech in the same session.

STACK
- Next.js (App Router, latest) + React + TypeScript strict + Tailwind CSS + zod. Read the framework docs that ship in
  node_modules before using any API; do not rely on memory for Next.js conventions.
- AI through ONE server-only module with two providers chosen by env: Anthropic Claude API (default model
  claude-haiku-5-5) or any OpenAI-compatible endpoint (Ollama with an open-source model such as qwen3:8b).
- Speech: browser Web Speech API. speechSynthesis for TTS (pick a natural en-US voice, rate control) and
  SpeechRecognition for STT (continuous, interim results). Hide mic controls where unsupported and fall back to typing.
- Progress in localStorage behind a small hook so it can later sync to Supabase.

UI
- Arabic interface, dir="rtl", font IBM Plex Sans Arabic; English learning text LTR in Inter; headings Space Grotesk.
- Palette: ice #dff1f7 ground, ink #06222e text, hot pink #ff2e7e as the single accent, success green #0b7a5a;
  a matching dark theme. Mobile-first: most learners use phones. 44px touch targets, visible focus, reduced motion.
- Home: headline "اللي تتعلمه اليوم، تتكلم فيه اليوم.", the 6-step method, and a level grid listing available lessons.

LESSON CONTENT (JSON files validated with zod at build time)
{ id, level, book (1|2), order, title, titleAr, text (passage), words: [5 × {word, forms[], meaningAr, example}],
  quiz: [{question, options[], answer}], prompts: [3 open speaking questions] }
Ship 3 original sample lessons (A2 "A New Morning Routine", B1 "Moving to a New City", B2 "The Hidden Cost of Working
From Home") and a CLI script that generates a new lesson with the AI, validates it, checks every target word appears
in the passage, writes the JSON and regenerates the lessons index.

LESSON PAGE /lesson/[id] (statically generated)
Stepper with 6 steps, each marked done when the learner presses "أنهيت هذه الخطوة":
1. Listening: play the whole passage (slow / normal), text hidden behind "أظهر النص", comprehension quiz with
   right/wrong feedback.
2. Shadowing: passage split into sentences; per sentence: listen, "repeat with your voice" (STT then % of sentence
   words matched), manual "done" toggle.
3. Reading: passage with target words (all forms) highlighted; tapping one shows Arabic meaning + example and speaks it.
4. New words: 5 cards (word, Arabic meaning, example, listen).
5. Speaking: pick one of 3 prompts, answer by mic or typing, POST /api/correct →
   JSON {corrected, mistakes[{wrong,right,why(Arabic)}], good(Arabic), tip(Arabic), score 1-10, followup}.
   Show the corrected version, mistakes as strikethrough → fix, score and tip.
6. AI study partner: streaming chat (POST /api/chat returns a plain-text stream). System prompt knows the level,
   passage and target words, replies in 2-4 simple sentences, adds a "Correction:" line for mistakes, and always
   ends with a question that pushes the learner to use a target word they have not used enough. Optional "read
   replies aloud".
Sidebar (sticky on desktop): WORD TRACKING GRID: each target word has 5 squares filled automatically whenever the
learner uses any of its forms in steps 5-6, also tappable by hand; a progress bar; "restart lesson".
When all steps are done, link to the next lesson.

QUALITY
- API routes validate input with zod, cap lengths, keep the last 20 chat turns, never expose keys.
- All AI prompts in one file. README in Arabic with setup, Ollama zero-cost setup, adding lessons, deploy.
- Finish only when lint, typecheck and production build all pass, and you have opened the lesson page in a
  browser at phone width and tested every step.
```

---

## البرومبت 1: الحسابات والمزامنة ولوحة الإدارة (فوق هذا الكود)

```text
Read CLAUDE.md and AGENTS.md. Add phase 2 to this project:
1. Supabase auth (email magic link + Google) with @supabase/ssr. Apply supabase/schema.sql. Sign-in page in Arabic.
   The app must still work signed-out with localStorage. Implement a Supabase ProgressStorage adapter and register
   it with setProgressStorage (src/lib/progress/store.ts) instead of changing the components. On sign-in, merge
   local progress into the account (take the higher count per word, the union of done steps and shadowed sentences,
   the newer chat) and from then on sync each LessonProgress to lesson_progress.state with a debounced upsert.
2. Save every /api/correct result to speaking_attempts for signed-in users. Add /me: lessons completed per level,
   words mastered (5/5), average speaking score over time, last 10 attempts.
3. Free plan: the first lesson of each level. Other lessons show a locked state with a call to action.
   Gate on the server (profiles.plan and purchases), not only in the UI: the lesson pages are static, so return the
   locked lesson content from the server only for allowed users, and refuse /api/correct and /api/chat for lessons
   the user cannot open. profiles.plan is not writable from the browser (see the grants in schema.sql); keep it so.
4. Replace the in-memory rate limiter in src/lib/api.ts with a shared one (Postgres or Redis) keyed by user id, or by
   IP when signed out (e.g. 60 requests/hour), so limits hold across server instances and protect AI cost.
5. /admin (allow-list of admin emails, checked on the server): list lessons, preview any lesson, run the lesson
   generator from the browser for a level/book/title/topic, edit the JSON in a form, and publish. Store admin-created
   lessons in a lessons table, validate them with LessonSchema (src/lib/lesson-schema.ts), and merge them with the
   JSON files in src/lib/lessons.ts.
Keep the existing look, palette variables and RTL conventions. Finish with npm run check and a browser test at phone
width of sign-in, sync, merge and the locked state.
```

## البرومبت 2: الدفع وبيع المستويات

```text
Read CLAUDE.md. Add payments for Saudi customers using Moyasar (mada, Apple Pay, credit cards; amounts in halalas).
Products: one level (2 books) and the full series (12 books). Pricing page in Arabic with clear VAT-inclusive prices
taken from an env/config file (no hard-coded prices in components). Server-side checkout creation, a webhook route
that verifies the signature, writes to purchases (provider_ref is unique, so a repeated webhook is a no-op) and
updates profiles.plan with the service role key ('level' or 'series'). Lesson access for a 'level' buyer comes from
their purchases rows. Success and failure pages.
Offer a printable PDF of each purchased level's books, generated from the lesson JSON (cover, passages, word lists,
word tracking grids, speaking prompts, answer key), downloadable only by buyers.
Finish with tests for the webhook handler and a full sandbox purchase.
```

## البرومبت 3: كتابة محتوى الكتب الـ 12

```text
Read CLAUDE.md. Plan and generate the curriculum with the lesson generator (scripts/generate-lesson.ts).
1. First write content/curriculum.md: for each of the 6 levels and 2 books, 10 lessons with a title, a topic, the
   grammar point it quietly recycles, and the 5 target words. Topics: everyday adult life in the Gulf and abroad:
   work, travel, family, health, money, shopping, technology, city life, study, customer service, meetings,
   negotiation (B2+), opinions and debate (C1). No target word repeats across the series unless revisited on
   purpose at a higher level.
2. Generate lessons book by book:
   npm run lesson:new -- --level B1 --book 1 --order 2 --title "A Job Interview" --topic "…"
   The script validates each lesson, checks every target word appears in the passage, avoids target words already
   used, and regenerates the index. After each book, review every lesson: level-appropriate vocabulary, quiz
   answers correct, prompts open and personal, Arabic meanings accurate. Fix by hand (then npm run lessons:index)
   or regenerate with --force.
3. Every passage must be original. Do not copy or paraphrase any published course or book.
Run npm run check after each book. Report progress as a table: level, book, lessons done, lessons needing human review.
```

## البرومبت 4: أصوات أفضل وتقييم النطق وتطبيق جوال

```text
Read CLAUDE.md. 1) Add an optional server TTS route backed by Kokoro-82M (open source, Apache-2.0) running in a
small Python service (FastAPI, Docker), and cache generated audio per sentence. Use it from src/hooks/use-tts.ts
behind the same speak/stop interface, and fall back to Web Speech when the service is down.
2) Add pronunciation scoring in the Shadowing step: record audio with MediaRecorder, transcribe with faster-whisper
(word timestamps), compare to the sentence and highlight missed or mispronounced words. Keep the current Web Speech
match percentage as the fallback.
3) Wrap the app with Capacitor for Android and iOS, with microphone permissions and offline caching of purchased
lessons. Provide docker-compose for the whole stack so it can be self-hosted with Coolify.
```

---

## الترتيب المقترح

1. شغّل الكود الحالي، وجرّب الدروس الثلاثة بنفسك يومًا أو يومين، بمفتاح Claude أو مع Ollama.
2. ابدأ بالبرومبت 3 (المحتوى)، لأن المحتوى هو المنتج.
3. بعده البرومبت 1، ثم البرومبت 2، ثم ابدأ التسويق بفيديوهات قصيرة.
4. البرومبت 4 عندما يصير عندك مستخدمون يدفعون.
