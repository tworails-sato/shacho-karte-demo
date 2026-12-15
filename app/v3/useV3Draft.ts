"use client";
import {resetFunnelAttempt} from "./usage-client";
import { useEffect, useState } from "react";
import { V3_VERSION } from "@/lib/v3/questions";
import { emptyAttributes, type Draft } from "@/lib/v3/answer-data";
import { readDraft, writeDraft, removeDraft } from "@/lib/v3/storage";
export function freshDraft(): Draft { return { version:V3_VERSION,answers:{},attributes:{...emptyAttributes},step:0,updatedAt:new Date().toISOString() }; }
export function useV3Draft() {
  const [draft,setDraft]=useState<Draft>(freshDraft);
  const [ready,setReady]=useState(false);
  const [hasSaved,setHasSaved]=useState(false);
  const [storageError,setStorageError]=useState("");
  useEffect(()=>{try{const saved=readDraft();if(saved){setDraft(saved);setHasSaved(true);}}catch{setStorageError("保存データを読み込めません。保存設定を確認するか、最初からやり直してください。");}setReady(true);},[]);
  function persist(next:Draft){try{writeDraft(next);setHasSaved(true);setStorageError("");}catch{setStorageError("このブラウザに保存できませんでした。回答は画面に残っています。保存を再試行してください。");}}
  function update(next:Draft){const value={...next,updatedAt:new Date().toISOString()};setDraft(value);persist(value);}
  function reset(){try{removeDraft();resetFunnelAttempt();setDraft(freshDraft());setHasSaved(false);setStorageError("");}catch{setStorageError("保存データを削除できませんでした。ブラウザの設定をご確認ください。");}}
  return {draft,update,ready,hasSaved,reset,storageError,retry:()=>persist(draft)};
}
