import { buchoTextFields, type BuchoTypeText, type BuchoResult } from "./diagnosis";
import type { BuchoBasicInfo } from "./basic-info";

export const emptyBuchoFeedback: BuchoTypeText = {
  summary: "", strengthsAndChallenges: "", decisionMaking: "",
  reactance: "", communication: "", growth: ""
};

export type BuchoAdminResponse = {
  id: string;
  completed_at: string;
  logic_version: string;
  answers_json: Record<string, number>;
  result_json: BuchoResult;
  basic_info_json?: BuchoBasicInfo | null;
};

export type BuchoFeedbackReport = {
  response_id: string;
  comments_json: BuchoTypeText;
  version: number;
  updated_at: string;
};

export function isBuchoFeedback(value: unknown): value is BuchoTypeText {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const fields = value as Record<string, unknown>;
  return Object.keys(fields).length === buchoTextFields.length &&
    buchoTextFields.every(([key]) => typeof fields[key] === "string" && fields[key].length <= 4000);
}

export function isBuchoResponseId(value: string) {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
}
