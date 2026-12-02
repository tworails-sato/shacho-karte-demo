import { buchoThemes, type BuchoAnswers } from "./diagnosis";

export const BUCHO_MOCK_STORAGE_KEY = "bucho-mock-answers";
export type BuchoMockPattern = "high" | "low" | "mixed";

export function createBuchoMockAnswers(pattern: BuchoMockPattern): BuchoAnswers {
  const mixedScores = [1, 4, 2, 3, 2, 4, 1, 2, 3, 4, 1, 3];
  return Object.fromEntries(buchoThemes.flatMap((theme, index) =>
    theme.questions.map((question) => [
      question.id, pattern === "mixed" ? mixedScores[index] : pattern === "high" ? 4 : 1
    ])
  ));
}
