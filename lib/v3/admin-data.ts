import type { PublicReport } from "./ai-provider";
import type { Attributes } from "./questions";

export type Contact = {companyName?:string;name?:string;email?:string};
export type PdfLead = {result_id:string;created_at:string;delivery_sent_at:string|null;company_name:string|null;recipient_name:string|null;email:string};
export type DiagnosisRow = {id:string;status:"generating"|"complete"|"failed";created_at:string;completed_at:string|null;contact_at:string|null;contact_json:Contact|null;attributes_json:Partial<Attributes>|null};
export type AdminRow = Omit<DiagnosisRow,"contact_json"> & {contact:Contact;meetingContact:Contact|null;pdf:PdfLead|null};
export type AdminDetail = AdminRow & {result_json:PublicReport|null;question_version:string;answers:{id:string;question:string;answer:string}[]};
export const adminFilters=["all","diagnosis","pdf","meeting"] as const;
export type AdminFilter=typeof adminFilters[number];
export const adminPageSize=50;
export type AdminSummary={executed:number;completed:number;pdfRegistered:number;meetingRegistered:number};
export type AdminList={data:AdminRow[];summary:AdminSummary;total:number;page:number};
export function adminRow(d:DiagnosisRow,pdf:PdfLead|null):AdminRow{
  const {contact_json,...rest}=d;
  return {...rest,meetingContact:contact_json??null,pdf,contact:{companyName:contact_json?.companyName||pdf?.company_name||undefined,
    name:contact_json?.name||pdf?.recipient_name||undefined,email:contact_json?.email||pdf?.email||undefined}};
}
const uuid="[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
export function diagnosisSearch(value:string){
  if(new RegExp(`^${uuid}$`,"i").test(value))return value.toLowerCase();
  try{return new RegExp(`^/v3/result/(${uuid})/?$`,"i").exec(new URL(value).pathname)?.[1].toLowerCase()??null;}
  catch{return null;}
}
export function matchesAdminRow(row:AdminRow,filter:AdminFilter,search:string){
  if(filter==="diagnosis"&&(row.pdf||row.contact_at)||filter==="pdf"&&!row.pdf||filter==="meeting"&&!row.contact_at)return false;
  const normalize=(v:string)=>v.normalize("NFKC").toLowerCase();
  const needle=normalize(search),id=diagnosisSearch(search);
  return !needle||(id?row.id===id:[row.id,...Object.values(row.contact),...Object.values(row.meetingContact??{}),row.pdf?.recipient_name,row.pdf?.company_name,row.pdf?.email]
    .some(v=>typeof v==="string"&&normalize(v).includes(needle)));
}
export function adminDate(value:string|null){
  if(!value)return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error("Invalid date");
  const midnight=new Date(`${value}T00:00:00Z`);
  if(!Number.isFinite(+midnight)||midnight.toISOString().slice(0,10)!==value)throw new Error("Invalid date");
  return +midnight-9*3600000;
}

