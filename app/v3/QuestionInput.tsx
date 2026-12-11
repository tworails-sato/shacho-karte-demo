"use client";
import type { Question } from "@/lib/v3/questions";
export default function QuestionInput({question,value,onChange,showId=false}:{question:Question;value:string|string[]|undefined;onChange:(value:string|string[])=>void;showId?:boolean}){
  return <fieldset className="v3-question"><legend>{showId&&<small>{question.id.startsWith("q") ? question.id.toUpperCase() : question.id}</small>}{question.text}</legend>
    {question.max&&<p className="v3-muted clear-both" aria-live="polite">{Array.isArray(value)?value.length:0} / {question.max}件選択中</p>}
    <div className="v3-options">{question.options.map(option=>{
      const checked=Array.isArray(value)?value.includes(option.value):value===option.value;
      const maxed=question.multiple&&!checked&&Array.isArray(value)&&!!question.max&&value.length>=question.max&&option.value!==question.exclusive;
      return <label key={option.value} className="v3-option"><input type={question.multiple?"checkbox":"radio"} name={question.id} value={option.value} checked={checked} disabled={!!maxed}
        onChange={()=>{if(!question.multiple){onChange(option.value);return;}let next=Array.isArray(value)?value:[];if(checked)next=next.filter(v=>v!==option.value);else next=option.value===question.exclusive?[option.value]:[...next.filter(v=>v!==question.exclusive),option.value];onChange(next);}}/><span>{option.label}</span></label>;
    })}</div></fieldset>;
}
