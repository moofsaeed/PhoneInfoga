# End-of-book tests

Every book (8 levels × 2 books = 16) ends with a short achievement test over its ten lessons. It is optional and can be retaken as often as the learner likes.

- Page: `/test/[level]/[book]`, for example `/test/B1%2B/2`.
- Code: `src/lib/book-test/build.ts` (pure functions, tested in `build.test.ts`) and `src/components/booktest/BookTest.tsx`.
- Results: kept on the device in localStorage (`iqra-book-tests`): best score, last score, attempts, and the date of the first pass.

## What it measures

It is an **achievement test**, not a proficiency test (Hughes 2003). It samples only what the book taught: its target words, their example sentences, and its passages. So a score says "how much of this book do you remember", not "what is your level". The placement test answers the second question.

Each attempt builds a new random test of 20 items from the book's lessons:

| Section | Items | Task | What it shows |
|---|---|---|---|
| Word meanings | 7 | English word → choose the Arabic meaning | Form → meaning, recognition |
| Word in a sentence | 5 | Lesson example with the word blanked → choose the word | Form and use in context |
| Listening | 3 | Hear the example sentence → choose the word in it | Spoken form |
| Recall | 2 | Arabic meaning → type the English word | Meaning → form, productive recall |
| Comprehension | 3 | A question from a lesson's quiz | Understanding the passages |

The sections run from easier to harder knowledge of a word: recognising its meaning, then using it in context, then recalling its form from the meaning (Nation 2013; Laufer & Goldstein 2004 found active recall the hardest level of vocabulary knowledge).

Rules of the builder:
- Words are taken one per lesson in turn, so every lesson gets questions. Comprehension items go to the lessons with the fewest questions.
- Gap and listening items need an example sentence that contains the word (or one of its forms); the word is found with the same matcher as the word tracker.
- Distractors are other target words or meanings from the same book.
- Recall accepts the base word or any listed form, in any case, ignoring punctuation (the same matcher as `/review`).
- If the browser cannot speak, listening items become gap items. If the learner says they cannot hear, the remaining listening items are swapped for gap items with the same answer.

## Scoring and feedback

- No feedback during the test. At the end the learner sees the percent, a breakdown by section, the lessons with the most mistakes (with links), and every wrong answer next to the right one. Showing the correct answer after a test keeps the gain of testing and removes the harm of remembering a wrong option (Butler & Roediger 2008).
- Pass mark: **70%**. Below it, the learner is sent to review the weak lessons and retake a fresh test: the corrective loop of mastery learning (Guskey 2007).
- Taking the test is itself practice: retrieval strengthens memory more than rereading (Roediger & Karpicke 2006).

## Where it appears

- The lessons page: a "اختبار نهاية الكتاب" row at the end of each book, with the best score.
- The last lesson of a book: a button to the test when the lesson is done.
- `/progress`: every book's test with the best score.
- `/method#book-tests`: a short explanation for learners.

## Access

The test sends the book's words and quiz answers to the browser, so with accounts on it is open only to learners who may open every lesson of that book (the level or the series). Without Supabase everything is open.

## Sources

- Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. *Memory & Cognition*, 36(3), 604–616.
- Guskey, T. R. (2007). Closing achievement gaps: Revisiting Benjamin S. Bloom's "Learning for Mastery". *Journal of Advanced Academics*, 19(1), 8–31.
- Hughes, A. (2003). *Testing for Language Teachers* (2nd ed.). Cambridge University Press.
- Laufer, B., & Goldstein, Z. (2004). Testing vocabulary knowledge: Size, strength, and computer adaptiveness. *Language Learning*, 54(3), 399–436.
- Nation, I. S. P. (2013). *Learning Vocabulary in Another Language* (2nd ed.). Cambridge University Press.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science*, 17(3), 249–255.
