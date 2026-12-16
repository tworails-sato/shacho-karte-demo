import "server-only";
import {paidProgramNote,themeLabel} from "./next-step";
import type {DashboardDisplay} from "./dashboard-report";

export async function sendResultEmail(to:string,id:string,d:DashboardDisplay,pdf:Buffer){
  const key=process.env.RESEND_API_KEY?.trim(),from=process.env.RESEND_FROM_EMAIL?.trim(),reply=process.env.REPLY_TO_EMAIL?.trim();
  const booking=new URL(process.env.FEEDBACK_BOOKING_URL??"");
  const address=from?.match(/<([^<>]+)>$/)?.[1]??from;
  if(!key||!address||!reply||booking.origin!=="https://meeting.eeasy.jp"||booking.username||booking.password)
    throw new Error("Result email not configured");
  const summary=d.nextStep?.emailSummary??(d.nextStep?"診断では、"+themeLabel(d.nextStep.theme)+"ことが次の一手として挙がりました。":null);
  const text=["社長カルテをご受検いただき、ありがとうございます。",summary,"診断結果のPDFを添付しました。",
    "05の一手を実行に移すまでの道筋を、約30分で一緒に組み立てる無料のフィードバック面談をご用意しています。",
    booking.href,paidProgramNote].filter(Boolean).join("\n\n");
  const res=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(10_000),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"karte-result/"+id},
    body:JSON.stringify({from:"社長カルテ <"+address+">",to:[to],reply_to:reply,subject:"【社長カルテ】診断結果をお届けします",
      text,attachments:[{filename:"shacho-karte-result.pdf",content:pdf.toString("base64")}]})});
  if(!res.ok)throw new Error("Result email provider rejected the message");
}
