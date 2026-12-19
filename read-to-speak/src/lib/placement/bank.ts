import type { Level } from "../lesson-schema";

/**
 * The placement test's item bank: 8 items per level (6 written, 2 listening).
 * Each level's items follow the specification in content/placement-test.md:
 * grammar from the English Grammar Profile / British Council core inventory for that level,
 * vocabulary from the English Vocabulary Profile, and reading and listening tasks shaped by the
 * CEFR descriptors for the level. Every item has exactly one correct option.
 */

export type Skill = "vocabulary" | "grammar" | "reading" | "listening";

export interface PlacementItem {
  id: string;
  level: Level;
  skill: Skill;
  /** The question or gapped sentence, in English. "___" marks a gap. */
  prompt: string;
  /** An Arabic instruction shown above the prompt (mainly for the lowest levels). */
  promptAr?: string;
  /** A short text to read before answering (reading items). */
  passage?: string;
  /** What the browser reads aloud (listening items). Never shown before answering. */
  audio?: string;
  options: string[];
  answer: string;
}

const GAP = "أكمل الفراغ بالكلمة الصحيحة.";
const READ = "اقرأ النص ثم أجب.";
const LISTEN = "استمع ثم أجب. يمكنك إعادة الاستماع.";

export const BANK: PlacementItem[] = [
  /* ---------------- Pre-A1 ---------------- */
  { id: "p1", level: "Pre-A1", skill: "vocabulary", promptAr: "ما معنى هذه الكلمة؟", prompt: "book", options: ["كتاب", "باب", "قلم", "بيت"], answer: "كتاب" },
  { id: "p2", level: "Pre-A1", skill: "vocabulary", promptAr: "أي رقم هذا؟", prompt: "seven", options: ["7", "11", "17", "70"], answer: "7" },
  { id: "p3", level: "Pre-A1", skill: "grammar", promptAr: GAP, prompt: "My name ___ Sara.", options: ["is", "am", "are", "have"], answer: "is" },
  { id: "p4", level: "Pre-A1", skill: "grammar", promptAr: GAP, prompt: "I ___ from Egypt.", options: ["am", "is", "are", "be"], answer: "am" },
  { id: "p5", level: "Pre-A1", skill: "reading", promptAr: READ, passage: "Hi! I am Omar. I am a doctor. I have two sisters and one brother.", prompt: "How many sisters does Omar have?", options: ["One", "Two", "Three"], answer: "Two" },
  { id: "p6", level: "Pre-A1", skill: "vocabulary", promptAr: "أي كلمة اسم لون؟", prompt: "Which word is a color?", options: ["blue", "bread", "bag", "bed"], answer: "blue" },
  { id: "p7", level: "Pre-A1", skill: "listening", promptAr: LISTEN, audio: "Hello, my name is Ali.", prompt: "What is his name?", options: ["Ali", "Adel", "Amal"], answer: "Ali" },
  { id: "p8", level: "Pre-A1", skill: "listening", promptAr: LISTEN, audio: "It is three o'clock.", prompt: "What time is it?", options: ["3:00", "8:00", "13:00"], answer: "3:00" },

  /* ---------------- A1 ---------------- */
  { id: "a1-1", level: "A1", skill: "grammar", promptAr: GAP, prompt: "She ___ in a bank.", options: ["works", "work", "working", "is work"], answer: "works" },
  { id: "a1-2", level: "A1", skill: "grammar", promptAr: GAP, prompt: "___ there a pharmacy near here?", options: ["Is", "Are", "Do", "Does"], answer: "Is" },
  { id: "a1-3", level: "A1", skill: "grammar", promptAr: GAP, prompt: "I can ___ a car.", options: ["drive", "drives", "driving", "to drive"], answer: "drive" },
  { id: "a1-4", level: "A1", skill: "vocabulary", promptAr: GAP, prompt: "I have a ___. My head hurts.", options: ["headache", "ticket", "kitchen", "jacket"], answer: "headache" },
  { id: "a1-5", level: "A1", skill: "reading", promptAr: READ, passage: "Lina gets up at six. She has breakfast at half past six, and she goes to work by bus at seven.", prompt: "How does Lina go to work?", options: ["By bus", "By car", "On foot"], answer: "By bus" },
  { id: "a1-6", level: "A1", skill: "grammar", promptAr: GAP, prompt: "Yesterday ___ Friday.", options: ["was", "is", "were", "be"], answer: "was" },
  { id: "a1-7", level: "A1", skill: "listening", promptAr: LISTEN, audio: "The bank is next to the hospital.", prompt: "Where is the bank?", options: ["Next to the hospital", "Behind the hospital", "Opposite the hospital"], answer: "Next to the hospital" },
  { id: "a1-8", level: "A1", skill: "listening", promptAr: LISTEN, audio: "I'm sorry, I can't come to work today. I'm sick.", prompt: "Why can't the speaker come to work?", options: ["The speaker is sick", "The speaker is busy", "The speaker is on holiday"], answer: "The speaker is sick" },

  /* ---------------- A2 ---------------- */
  { id: "a2-1", level: "A2", skill: "grammar", promptAr: GAP, prompt: "I ___ to Dubai last year.", options: ["went", "go", "have gone", "was go"], answer: "went" },
  { id: "a2-2", level: "A2", skill: "grammar", promptAr: GAP, prompt: "This bag is ___ than that one.", options: ["cheaper", "more cheap", "cheapest", "cheap"], answer: "cheaper" },
  { id: "a2-3", level: "A2", skill: "grammar", promptAr: GAP, prompt: "Are you ___ to visit your uncle this weekend?", options: ["going", "go", "will", "went"], answer: "going" },
  { id: "a2-4", level: "A2", skill: "vocabulary", promptAr: GAP, prompt: "I paid by card, and the shop assistant gave me a ___.", options: ["receipt", "recipe", "reason", "report"], answer: "receipt" },
  { id: "a2-5", level: "A2", skill: "reading", promptAr: READ, passage: "Dear Sami, I'm sorry I missed your call. I was at the dentist. Can we meet tomorrow at the café near the station? Ahmed", prompt: "Why didn't Ahmed answer the call?", options: ["He was at the dentist", "He was at the station", "He was asleep"], answer: "He was at the dentist" },
  { id: "a2-6", level: "A2", skill: "grammar", promptAr: GAP, prompt: "You ___ eat so much sugar. It's bad for you.", options: ["shouldn't", "mustn't to", "don't should", "aren't"], answer: "shouldn't" },
  { id: "a2-7", level: "A2", skill: "listening", promptAr: LISTEN, audio: "The flight to Cairo is delayed. The new departure time is ten fifteen.", prompt: "When does the flight leave now?", options: ["10:15", "10:50", "2:15"], answer: "10:15" },
  { id: "a2-8", level: "A2", skill: "listening", promptAr: LISTEN, audio: "Could you send me the report by Thursday? I need it for the meeting on Friday.", prompt: "When is the meeting?", options: ["On Friday", "On Thursday", "Today"], answer: "On Friday" },

  /* ---------------- B1 ---------------- */
  { id: "b1-1", level: "B1", skill: "grammar", promptAr: GAP, prompt: "I ___ here for five years, and I still love it.", options: ["have lived", "live", "am living", "lived since"], answer: "have lived" },
  { id: "b1-2", level: "B1", skill: "grammar", promptAr: GAP, prompt: "If it rains tomorrow, we ___ at home.", options: ["will stay", "would stay", "stay will", "stayed"], answer: "will stay" },
  { id: "b1-3", level: "B1", skill: "grammar", promptAr: GAP, prompt: "The man ___ car was stolen called the police.", options: ["whose", "who", "which", "that's"], answer: "whose" },
  { id: "b1-4", level: "B1", skill: "vocabulary", promptAr: GAP, prompt: "I can't ___ a new car this year. It's too expensive.", options: ["afford", "avoid", "allow", "admit"], answer: "afford" },
  { id: "b1-5", level: "B1", skill: "reading", promptAr: READ, passage: "Many people think working from home is easier, but it has its challenges. Without colleagues around, some workers feel lonely, and it can be hard to stop working in the evening.", prompt: "What is one problem the text mentions?", options: ["Feeling lonely", "Earning less money", "Long journeys to work"], answer: "Feeling lonely" },
  { id: "b1-6", level: "B1", skill: "grammar", promptAr: GAP, prompt: "When I was a child, I ___ play football every day.", options: ["used to", "use to", "was used to", "am used to"], answer: "used to" },
  { id: "b1-7", level: "B1", skill: "listening", promptAr: LISTEN, audio: "I was going to take the bus, but it was so crowded that I decided to walk instead.", prompt: "How did the speaker travel?", options: ["On foot", "By bus", "By taxi"], answer: "On foot" },
  { id: "b1-8", level: "B1", skill: "listening", promptAr: LISTEN, audio: "Unfortunately, the item you ordered is out of stock, so we have refunded your money.", prompt: "What happened to the order?", options: ["The money was returned", "It was delivered late", "It was sent twice"], answer: "The money was returned" },

  /* ---------------- B1+ ---------------- */
  { id: "b1p-1", level: "B1+", skill: "grammar", promptAr: GAP, prompt: "If I ___ more time, I would learn to play the piano.", options: ["had", "have", "would have", "will have"], answer: "had" },
  { id: "b1p-2", level: "B1+", skill: "grammar", promptAr: GAP, prompt: "He ___ be at home. His car isn't outside.", options: ["can't", "mustn't", "shouldn't", "needn't"], answer: "can't" },
  { id: "b1p-3", level: "B1+", skill: "grammar", promptAr: GAP, prompt: "The new hospital ___ next year.", options: ["will be built", "will build", "is building", "builds"], answer: "will be built" },
  { id: "b1p-4", level: "B1+", skill: "vocabulary", promptAr: GAP, prompt: "Before you buy a used car, you should ___ it carefully.", options: ["inspect", "inspire", "insist", "insert"], answer: "inspect" },
  { id: "b1p-5", level: "B1+", skill: "reading", promptAr: READ, passage: "Online reviews can be useful, but not all of them are genuine. Some companies pay people to write positive comments, so experts suggest reading several reviews and looking for detailed, balanced opinions.", prompt: "What do the experts suggest?", options: ["Reading several detailed reviews", "Ignoring all reviews", "Trusting only positive reviews"], answer: "Reading several detailed reviews" },
  { id: "b1p-6", level: "B1+", skill: "grammar", promptAr: GAP, prompt: "It's the first time I ___ sushi.", options: ["have eaten", "eat", "ate", "am eating"], answer: "have eaten" },
  { id: "b1p-7", level: "B1+", skill: "listening", promptAr: LISTEN, audio: "I'd rather not drive in the city center. Parking is a nightmare, so I usually take the metro.", prompt: "Why does the speaker take the metro?", options: ["Parking is difficult", "The metro is cheap", "Their car is broken"], answer: "Parking is difficult" },
  { id: "b1p-8", level: "B1+", skill: "listening", promptAr: LISTEN, audio: "Our profits went up slightly this year, despite the rise in costs.", prompt: "What happened to the profits?", options: ["They increased a little", "They fell", "They stayed the same"], answer: "They increased a little" },

  /* ---------------- B2 ---------------- */
  { id: "b2-1", level: "B2", skill: "grammar", promptAr: GAP, prompt: "If she had left earlier, she ___ the train.", options: ["would have caught", "would catch", "will catch", "had caught"], answer: "would have caught" },
  { id: "b2-2", level: "B2", skill: "grammar", promptAr: GAP, prompt: "By the time we arrived, the film ___.", options: ["had already started", "already started", "has already started", "was already start"], answer: "had already started" },
  { id: "b2-3", level: "B2", skill: "grammar", promptAr: GAP, prompt: "I'm looking forward ___ you next week.", options: ["to seeing", "to see", "seeing", "for seeing"], answer: "to seeing" },
  { id: "b2-4", level: "B2", skill: "vocabulary", promptAr: GAP, prompt: "After weeks of talks, the two sides finally reached a ___.", options: ["compromise", "complaint", "compliment", "component"], answer: "compromise" },
  { id: "b2-5", level: "B2", skill: "reading", promptAr: READ, passage: "While remote work has given employees more flexibility, managers report that it has become harder to build trust within teams. Informal conversations, which once happened naturally in the office, now require deliberate effort.", prompt: "According to the text, what has become more difficult?", options: ["Building trust in teams", "Hiring new staff", "Using technology"], answer: "Building trust in teams" },
  { id: "b2-6", level: "B2", skill: "grammar", promptAr: GAP, prompt: "She suggested ___ a taxi because it was raining.", options: ["taking", "to take", "take", "that take"], answer: "taking" },
  { id: "b2-7", level: "B2", skill: "listening", promptAr: LISTEN, audio: "Had I known about the traffic, I would have left an hour earlier.", prompt: "What does the speaker mean?", options: ["They didn't know about the traffic", "They left an hour early", "There was no traffic"], answer: "They didn't know about the traffic" },
  { id: "b2-8", level: "B2", skill: "listening", promptAr: LISTEN, audio: "The proposal was rejected, not because it was too expensive, but because it lacked detail.", prompt: "Why was the proposal rejected?", options: ["It wasn't detailed enough", "It cost too much", "It arrived late"], answer: "It wasn't detailed enough" },

  /* ---------------- B2+ ---------------- */
  { id: "b2p-1", level: "B2+", skill: "grammar", promptAr: GAP, prompt: "___ the bad weather, the event went ahead as planned.", options: ["Despite", "Although", "However", "Even"], answer: "Despite" },
  { id: "b2p-2", level: "B2+", skill: "grammar", promptAr: GAP, prompt: "It's high time we ___ a decision.", options: ["made", "make", "will make", "have made"], answer: "made" },
  { id: "b2p-3", level: "B2+", skill: "vocabulary", promptAr: GAP, prompt: "Her ___ manner made the difficult conversation much easier.", options: ["tactful", "tasteless", "tactical", "tiresome"], answer: "tactful" },
  { id: "b2p-4", level: "B2+", skill: "vocabulary", promptAr: GAP, prompt: "The negotiations reached a ___, and neither side was willing to move.", options: ["deadlock", "deadline", "headline", "landmark"], answer: "deadlock" },
  { id: "b2p-5", level: "B2+", skill: "reading", promptAr: READ, passage: "Critics argue that the new policy, though well-intentioned, may have unintended consequences: by raising costs for small businesses, it could end up reducing the very jobs it aims to protect.", prompt: "What is the critics' main concern?", options: ["The policy may cause job losses", "The policy is too cheap", "The policy has no clear aim"], answer: "The policy may cause job losses" },
  { id: "b2p-6", level: "B2+", skill: "grammar", promptAr: GAP, prompt: "Hardly ___ the room when the phone started ringing.", options: ["had I entered", "I had entered", "I entered", "did I entered"], answer: "had I entered" },
  { id: "b2p-7", level: "B2+", skill: "listening", promptAr: LISTEN, audio: "Frankly, the figures speak for themselves: unless we cut costs now, we'll be in serious trouble by next year.", prompt: "What is the speaker's view?", options: ["Costs must be cut soon", "The figures are wrong", "Everything is fine"], answer: "Costs must be cut soon" },
  { id: "b2p-8", level: "B2+", skill: "listening", promptAr: LISTEN, audio: "I'm not saying the plan is perfect, but on balance, the benefits clearly outweigh the risks.", prompt: "What does the speaker think of the plan?", options: ["Overall, it is worth doing", "It is too risky", "It is perfect"], answer: "Overall, it is worth doing" },

  /* ---------------- C1 ---------------- */
  { id: "c1-1", level: "C1", skill: "grammar", promptAr: GAP, prompt: "Little ___ that the decision would change her life forever.", options: ["did she know", "she knew", "she did know", "knew she"], answer: "did she know" },
  { id: "c1-2", level: "C1", skill: "grammar", promptAr: GAP, prompt: "Were the company ___ its prices, it would lose many customers.", options: ["to raise", "raising", "raise", "raised"], answer: "to raise" },
  { id: "c1-3", level: "C1", skill: "vocabulary", promptAr: GAP, prompt: "The minister's answer was ___, avoiding any clear commitment.", options: ["evasive", "invasive", "pervasive", "persuasive"], answer: "evasive" },
  { id: "c1-4", level: "C1", skill: "vocabulary", promptAr: GAP, prompt: "The two theories are not mutually ___; both may be partly true.", options: ["exclusive", "exhaustive", "extensive", "excessive"], answer: "exclusive" },
  { id: "c1-5", level: "C1", skill: "reading", promptAr: READ, passage: "The author contends that the prevailing emphasis on productivity has obscured a more fundamental question: not how much we produce, but whether what we produce genuinely improves our lives.", prompt: "What is the author's main point?", options: ["We should ask whether what we produce makes life better", "We need to produce more", "Productivity is easy to measure"], answer: "We should ask whether what we produce makes life better" },
  { id: "c1-6", level: "C1", skill: "grammar", promptAr: GAP, prompt: "It is essential that every applicant ___ the form by Friday.", options: ["submit", "submits", "will submit", "submitted"], answer: "submit" },
  { id: "c1-7", level: "C1", skill: "listening", promptAr: LISTEN, audio: "While the evidence is suggestive, it falls well short of proving a causal link.", prompt: "What does the speaker claim?", options: ["The evidence does not prove a cause", "The evidence proves a clear link", "There is no evidence at all"], answer: "The evidence does not prove a cause" },
  { id: "c1-8", level: "C1", skill: "listening", promptAr: LISTEN, audio: "Far from being a setback, the delay gave us a chance to rethink the whole approach.", prompt: "How does the speaker see the delay?", options: ["As an opportunity", "As a disaster", "As unimportant"], answer: "As an opportunity" },
];
