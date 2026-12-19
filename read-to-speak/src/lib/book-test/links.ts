import type { Level } from "../lesson-schema";

/** Shared by server and client components. */
export const bookName = (book: 1 | 2) => (book === 1 ? "الكتاب الأول" : "الكتاب الثاني");
export const testHref = (level: Level, book: 1 | 2) => `/test/${encodeURIComponent(level)}/${book}`;
