# Placement test: specification

The placement test at `/placement` suggests the level a learner should start from. It is optional, needs no account, and takes about ten minutes. The result is saved on the device (`localStorage`, key `iqra-placement`). The lessons page then marks that level and links straight to its first lesson.

- Code: `src/lib/placement/` (`bank.ts` item bank, `engine.ts` routing and scoring, `levels.ts` can-do statements and self-assessment).
- Tests: `src/lib/placement/engine.test.ts`.
- UI: `src/components/placement/PlacementTest.tsx`, `src/app/placement/page.tsx`.

## 1. Purpose and limits

The test is low-stakes. It only chooses a starting point inside this course, and the learner can always move to another level. It is not a certificate. It measures receptive knowledge (vocabulary, grammar, reading, listening). It does not measure speaking or writing: the course itself trains and scores speaking in every lesson.

## 2. Levels

The test uses the eight course levels, from the CEFR Companion Volume (Council of Europe, 2020), including its Pre-A1 and "plus" levels:

| Level | Arabic name | What the learner can do (summary of the CEFR global scale) |
|---|---|---|
| Pre-A1 | تمهيدي | Understands and uses isolated words and set phrases about themself: name, age, numbers, colors, family. |
| A1 | مبتدئ | Understands familiar everyday expressions and very simple sentences. Introduces themself and answers simple personal questions if the other person speaks slowly. |
| A2 | أساسي | Understands frequent sentences about immediate topics (family, shopping, work). Communicates in simple routine tasks. |
| B1 | متوسط | Understands the main points of clear speech on familiar matters. Handles most travel situations. Describes experiences and briefly gives reasons. |
| B1+ | متوسط متقدّم | Speaks with more confidence on familiar and unexpected topics, gives reasons and details, solves practical problems. |
| B2 | فوق المتوسط | Understands the main ideas of complex texts. Interacts fluently and spontaneously. Explains and defends a view clearly. |
| B2+ | فوق المتوسط المتقدّم | Discusses and negotiates flexibly and precisely. Expresses nuanced opinions on abstract topics. |
| C1 | متقدّم | Understands long, demanding texts and implicit meaning. Expresses themself fluently and precisely in social, work and academic life. |

## 3. Content of each level (the syllabus the items sample)

Grammar follows the British Council – EAQUALS Core Inventory for General English (North, Ortega & Sheehan, 2010) and the English Grammar Profile (O'Keeffe & Mark, 2017). Vocabulary follows the English Vocabulary Profile (Capel, 2015). Reading and listening tasks follow the CEFR descriptors for the level: text length, topic familiarity and how much meaning is implicit.

| Level | Grammar sampled | Vocabulary sampled | Reading and listening |
|---|---|---|---|
| Pre-A1 | be (am/is/are), I/my, numbers | Classroom objects, numbers, colors | One-line personal texts; a name or a time, said slowly |
| A1 | Present simple (3rd person -s), there is/are, can, was/were | Everyday nouns: body, home, health | Short daily-routine texts; one simple fact (place, reason) |
| A2 | Past simple, comparatives, going to, should | Shopping and services | A short note or message; announcements with times and days |
| B1 | Present perfect, first conditional, relative clauses (whose), used to | Money and everyday problems | A short opinion paragraph; one main idea or a change of plan |
| B1+ | Second conditional, modals of deduction, future passive, present perfect for experience | Collocations for practical tasks | A paragraph with advice; reasons and slight changes (went up slightly) |
| B2 | Third conditional, past perfect, -ing after prepositions and verbs (look forward to, suggest) | Negotiation and work | A paragraph with abstract ideas; inverted conditionals; contrasts (not because … but because) |
| B2+ | despite, It's high time + past, negative inversion (Hardly had …) | Tact and negotiation (tactful, deadlock) | Argument with consequences; a speaker's stance (on balance) |
| C1 | Inversion (Little did …, Were … to), subjunctive (It is essential that … submit) | Precise and academic words (evasive, mutually exclusive) | Dense argument; hedging (suggestive, falls short of proving) |

## 4. Item bank

- 8 items per level, 64 in all: 6 written (vocabulary, grammar, reading) and 2 listening.
- Every item is multiple choice with 3 or 4 options and exactly one correct answer. Distractors are common learner errors (for example *mustn't to*, *more cheap*, *was used to*) or words with a similar form (*receipt / recipe*, *deadlock / deadline*).
- Listening items are read aloud by the browser's speech synthesis. The learner can replay them. If the learner cannot hear the audio, the item is replaced by an unused written item of the same level, and the rest of the test has no listening.
- The test file checks the bank: unique ids, the answer is one of the options, no repeated options, enough items per level, listening items have audio, reading items have a passage.

## 5. Routing and scoring

The test is a multistage adaptive test (Luecht & Nungester, 1998) with one short block per stage.

1. **Self-assessment.** The learner picks the sentence that describes their English. It chooses the starting level (Pre-A1, A1, A2, B1, B2 or C1). Self-assessment is a reasonable first estimate (Ross, 1998), and DIALANG uses it the same way to choose the first test (Alderson, 2005).
2. **Blocks.** Each block has 5 items of one level, drawn at random from that level's bank (4 written and 1 listening when audio works), with the options shuffled.
3. **Pass mark.** 4 of 5 correct (80%) means the level is mastered.
4. **Direction.** If the first block is passed, the test goes up one level after each passed block. If it is failed, the test goes down one level after each failed block.
5. **Result.** The suggested level is the first level the learner has not mastered:
   - going up: the first failed level;
   - going down: the level just above the first passed level;
   - passing C1: C1 (the result says the learner did well even at the top);
   - failing Pre-A1: Pre-A1.

So most learners answer 2 to 4 blocks (10 to 20 questions). Nobody answers more than 8 blocks. There is no feedback during the test. An "I don't know" button counts as a wrong answer and reduces guessing.

## 6. Known limits and next steps

- The bank is small. A retake can show the same items again. A larger, piloted bank would make the result more reliable.
- The items have not yet been piloted with learners. After launch, compare learners' results with how they do in their first lessons. Then adjust items that are too easy or too hard for their level.
- Browser voices differ in quality. Listening items use short, clear sentences for this reason.

## Sources

- Council of Europe (2020). *Common European Framework of Reference for Languages: Companion volume.*
- North, B., Ortega, Á., & Sheehan, S. (2010). *British Council – EAQUALS Core Inventory for General English.*
- O'Keeffe, A., & Mark, G. (2017). The English Grammar Profile of learner competence. *International Journal of Corpus Linguistics, 22*(4), 457–489.
- Capel, A. (2015). The English Vocabulary Profile. In J. Harrison & F. Barker (Eds.), *English Profile in Practice*. Cambridge University Press.
- Alderson, J. C. (2005). *Diagnosing Foreign Language Proficiency: The Interface between Learning and Assessment.* Continuum.
- Ross, S. (1998). Self-assessment in second language testing: A meta-analysis. *Language Testing, 15*(1), 1–20.
- Luecht, R. M., & Nungester, R. J. (1998). Some practical examples of computer-adaptive sequential testing. *Journal of Educational Measurement, 35*(3), 229–249.
