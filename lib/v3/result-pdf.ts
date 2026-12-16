import "server-only";
import {join} from "node:path";
import PDFDocument from "pdfkit";
import type {DashboardDisplay} from "./dashboard-report";
import {meetingOutcomes} from "./next-step";

export function makeResultPdf(d:DashboardDisplay):Promise<Buffer>{
  return new Promise((resolve,reject)=>{
    const doc=new PDFDocument({size:"A4",margin:44,bufferPages:true,autoFirstPage:false});
    const chunks:Buffer[]=[];
    doc.on("data",c=>chunks.push(c));
    doc.on("end",()=>resolve(Buffer.concat(chunks)));
    doc.on("error",reject);
    doc.registerFont("Japanese",join(process.cwd(),"node_modules/@expo-google-fonts/noto-sans-jp/400Regular/NotoSansJP_400Regular.ttf"));
    doc.addPage().font("Japanese");
    const logo=join(process.cwd(),"public/images/shacho-karte-logo.png");
    const title=(s:string)=>{if(doc.y>doc.page.height-105)doc.addPage();doc.moveDown(.45).fillColor("#102a40").fontSize(15).text(s);};
    const para=(s:string)=>doc.fillColor("#263847").fontSize(10.5).text(s,{lineGap:3}).moveDown(.35);
    const score=(n:number|null)=>n===null?"未評価":String(Math.round(n*100)/100);
    title("社長カルテ 経営診断結果");
    if(d.summary){
      para("約800名の経営者との接点を通じて、会社を成長させる過程での経験や試行錯誤からの知見を体系化しました。社長カルテでは、これらの知見を「経営実学」と呼んでいます。");
      title("00 診断サマリー");
      para("これまでの成長を支えた力："+d.summary.strength);
      para("次の成長に向けた課題："+d.summary.challenge);
      para("今、優先すべきこと："+d.summary.priority);para(d.summary.overview);
    }
    title("01 経営スタイルの傾向");para(d.profile);
    for(const s of d.styles.scores)para(s.name+"："+score(s.score));
    title("02 会社の4つの経営力");
    for(const p of d.powers){
      para(p.name+"："+(p.rank??"未評価")+"　"+score(p.average)+(p.average===null?"":" / 4"));
      para(d.powerComments[p.id]);para(p.themes.map(t=>t.name+" "+score(t.score)).join("　"));
    }
    const themes=d.powers.flatMap(p=>p.themes.map(t=>({...t,color:p.color})));
    if(themes.length===16){
      if(doc.y>doc.page.height-240)doc.addPage();
      para("16テーマのレーダーチャート（上から時計回りに、上記の掲載順）");
      const top=doc.y,cx=doc.page.width/2,cy=top+80;
      const points=(index:number,r:number):[number,number]=>{
        const a=index*Math.PI/8-Math.PI/2;
        return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];
      };
      for(let ring=1;ring<=4;ring++)doc.polygon(...themes.map((_,i)=>points(i,ring*18))).stroke("#c7d6df");
      for(const [i,t] of themes.entries()){
        const edge=points(i,72);
        doc.moveTo(cx,cy).lineTo(...edge).stroke("#dce6eb");
        if(t.score===null)continue;
        const point=points(i,t.score*18),next=themes[(i+1)%16];
        if(next.score!==null)doc.moveTo(...point).lineTo(...points(i+1,next.score*18)).lineWidth(1.3).stroke(t.color).lineWidth(1);
        doc.circle(...point,2).fill(t.color);
      }
      doc.x=44;doc.y=top+164;
    }
    title("03 次の成長に向けた強みと課題");
    for(const [label,items] of [["さらに伸ばしたい強み",d.strengths],["気をつけたいポイント",d.cautions]] as const){
      para(label);
      for(const item of items){para(item.title+"："+item.text);para(item.evidence.map(e=>e.name).join("／"));}
    }
    title("04 先人の知恵から見える、次の成長のヒント");
    if(d.blindSpot)para(d.blindSpot.title+"："+d.blindSpot.text);
    else para("ご回答の範囲では、優先して指摘できる盲点は見つかりませんでした。");
    for(const a of d.advice?.answers??[])para(a.question+"："+a.answer);
    if(d.advice?.example){
      para("実際の事例");
      for(const [key,label] of [["challenge","課題"],["action","取り組み"],["outcome","結果"],["limits","適用時の注意"]] as const){
        const text=d.advice.example[key];if(text)para(label+"："+text);
      }
    }
    if(d.advice)para(d.advice.application);
    if(d.nextStep){title("05 次の一手");para(d.nextStep.paragraphs[0]);}
    title("06 課題をどう乗り越えるか");
    for(const [i,t] of d.topics.entries())para((d.nextStep?.emailSummary?meetingOutcomes[i]+"：":"")+t);
    const pages=doc.bufferedPageRange();
    for(let i=pages.start;i<pages.start+pages.count;i++){
      doc.switchToPage(i);
      const y=doc.page.height-34;
      doc.image(logo,44,y-3,{width:29});
      doc.fillColor("#536573").fontSize(8).text("https://karte.ceo-sherpa.com/",80,y,{lineBreak:false});
    }
    doc.end();
  });
}
