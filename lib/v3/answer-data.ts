import revision from "./revision-questions.json";
import { commonQuestions, attributeOptions, semanticOptions, type Answers, type Attributes, type Question } from "./questions";
export const emptyAttributes: Attributes = { employees: "", revenue: "", years: "" };
export const USAGE_TERMS_VERSION="shacho_karte_usage_1";
export type Draft = { version: string; answers: Answers; attributes: Attributes; step: number; updatedAt: string; termsVersion?:string };
const ids=["hire-load","sales-repeat","one-on-one","right-hand","staff-motivation","numbers-recheck","venture-active","venture-resources","price-review","investment-fallback","decision-axis","strategy-told"];
export const additionalDefinitions: Question[] = revision.additional.map((q,i)=>({id:ids[i],text:q.text,options:semanticOptions(q.labels)}));
export function validAnswer(question: Question, value: unknown) {
  const allowed = question.options.map(o => o.value);
  if (!question.multiple) return typeof value === "string" && allowed.includes(value);
  return Array.isArray(value) && value.length > 0 && value.length <= (question.max || allowed.length) &&
    new Set(value).size === value.length && value.every(v => typeof v === "string" && allowed.includes(v)) &&
    (!question.exclusive || !value.includes(question.exclusive) || value.length === 1);
}
export function validateDraftAnswers(answers: Answers, attributes: Attributes, required: Question[] = []): string[] {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return ["回答形式が不正です"];
  if (!attributes || typeof attributes !== "object" || Object.keys(attributes).some(k => !(k in attributeOptions)) || Object.keys(attributeOptions).some(k => {
    const key = k as keyof Attributes;
    return typeof attributes[key] !== "string" || (attributes[key] !== "" && !attributeOptions[key].some(v => v === attributes[key]));
  })) return ["属性情報が不正です"];
  const all = [...commonQuestions, ...additionalDefinitions];
  const errors: string[] = [];
  for (const [id, value] of Object.entries(answers)) {
    const question = all.find(q => q.id === id);
    if (!required.length && question?.multiple && Array.isArray(value) && value.length === 0) continue;
    if (!question || !validAnswer(question,value)) errors.push(`${id} の回答を確認してください`);
  }
  for (const q of required) if (!validAnswer(q,answers[q.id])) errors.push(`${q.id} が未回答です`);
  return errors;
}
