/** Shape returned by POST /api/correct (shared by the route and the UI). */
export interface CorrectionResult {
  corrected: string;
  mistakes: { wrong: string; right: string; why: string }[];
  good: string;
  tip: string;
  score: number;
  followup: string;
}
