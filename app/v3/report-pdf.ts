import html2canvas from "html2canvas";
import {jsPDF} from "jspdf";

export async function downloadReportPdf(report:HTMLElement){
  await document.fonts.ready;
  const width=Math.max(900,Math.ceil(report.getBoundingClientRect().width));
  const scale=Math.min(2,Math.sqrt(22_000_000/(Math.max(1,width)*Math.max(1,report.scrollHeight+1000))));
  const breaks:number[]=[];
  const image=await html2canvas(report,{scale,backgroundColor:"#ffffff",windowWidth:Math.max(window.innerWidth,1000),
    logging:false,onclone:(_document,clone)=>{
      clone.querySelectorAll<HTMLDetailsElement>("details:not([data-html2canvas-ignore])").forEach(d=>{d.open=true;});
      const top=clone.getBoundingClientRect().top;
      for(const section of clone.querySelectorAll("section,p,li,dl")){
        const y=section.getBoundingClientRect().bottom-top;
        if(y>0)breaks.push(Math.floor(y*scale));
      }
    }});
  if(!image.width||!image.height)throw new Error("Empty report canvas");
  breaks.sort((a,b)=>b-a);
  const pdf=new jsPDF({unit:"mm",format:"a4",compress:true});
  const logo=report.querySelector<HTMLImageElement>(".v3-watermark img");
  let logoData:string|undefined;
  if(logo){
    await logo.decode();
    const mark=document.createElement("canvas");mark.width=120;mark.height=67;
    const ctx=mark.getContext("2d");
    if(ctx){ctx.drawImage(logo,0,0,mark.width,mark.height);logoData=mark.toDataURL("image/png");}
  }
  const pageWidth=186,capacity=Math.floor(image.width*269/pageWidth);
  for(let top=0,page=1;top<image.height;page++){
    const maximum=Math.min(image.height,top+capacity);
    const end=maximum===image.height?maximum:breaks.find(y=>y<=maximum&&y>=top+capacity*.7)??maximum;
    if(page>1)pdf.addPage();
    const slice=document.createElement("canvas");slice.width=image.width;slice.height=end-top;
    const ctx=slice.getContext("2d");
    if(!ctx)throw new Error("PDF canvas unavailable");
    ctx.drawImage(image,0,top,image.width,end-top,0,0,image.width,end-top);
    pdf.addImage(slice.toDataURL("image/jpeg",.91),"JPEG",12,10,pageWidth,slice.height*pageWidth/image.width);
    if(logoData)pdf.addImage(logoData,"PNG",12,282,13,7.25);
    pdf.setFontSize(8);pdf.setTextColor(80,101,112);
    pdf.text("https://karte.ceo-sherpa.com/",27,287);
    pdf.text(String(page),198,287,{align:"right"});
    top=end;
  }
  pdf.save("shacho-karte-result.pdf");
}
