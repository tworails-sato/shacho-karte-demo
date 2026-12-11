import { V3_EXPANDED_QUESTIONS, V3_VERSION } from "./questions";
import { validateDraftAnswers, type Draft } from "./answer-data";
export const V3_STORAGE_KEY = "shacho-karte-v3-local-prototype-practice-2";
const draftRevisions = [
  { previous: "light_v3_practice_2", questions: V3_EXPANDED_QUESTIONS, step: 3 },
  { previous: "light_v3_practice_3", questions: ["q21"], step: 4 },
  { previous: "light_v3_practice_4", questions: ["q27"], step: 4 },
  { previous: "light_v3_practice_5", questions: ["q29"], step: 4 },
  { previous: "light_v3_practice_6", questions: ["q36"], step: 4 }
];
export function readDraft(): Draft | null {
  const raw=localStorage.getItem(V3_STORAGE_KEY);
  if(!raw)return null;
  const draft=JSON.parse(raw) as Draft;
  const revision=draftRevisions.findIndex(item=>item.previous===draft?.version);
  if(revision>=0 && draft.answers && typeof draft.answers==="object" && !Array.isArray(draft.answers)) {
    const changed=draftRevisions.slice(revision).flatMap(item=>item.questions);
    const answers=Object.fromEntries(Object.entries(draft.answers).filter(([id])=>!changed.includes(id)));
    const upgraded={...draft,version:V3_VERSION,answers,step:Math.min(draft.step,draftRevisions[revision].step)};
    if(Number.isInteger(draft.step)&&draft.step>=0&&draft.step<=5&&!validateDraftAnswers(answers,draft.attributes).length)return upgraded;
  }
  if(draft?.version!==V3_VERSION||!Number.isInteger(draft.step)||draft.step<0||draft.step>5||validateDraftAnswers(draft.answers,draft.attributes).length)throw new Error("保存データの形式を確認できません。最初からやり直してください。");
  return draft;
}
export function writeDraft(draft: Draft) { localStorage.setItem(V3_STORAGE_KEY,JSON.stringify(draft)); }
export function removeDraft() { localStorage.removeItem(V3_STORAGE_KEY); }
