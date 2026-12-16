import "server-only";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer,{type Browser} from "puppeteer-core";
import {isV3Id,isV3Token,V3_COOKIE} from "./release";

function reportOrigin(){
  if(process.env.VERCEL_ENV==="production")return "https://karte.ceo-sherpa.com";
  const host=process.env.VERCEL_URL;
  if(host&&/^[a-z0-9-]+\.vercel\.app$/i.test(host))return `https://${host}`;
  throw new Error("Report render origin is not configured");
}

export async function printStoredResult(owner:string,id:string):Promise<Buffer>{
  if(!isV3Token(owner)||!isV3Id(id))throw new Error("Invalid report reference");
  const origin=reportOrigin(),url=`${origin}/v3/result/${id}`;
  const browser=await puppeteer.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:"shell",timeout:15_000,protocolTimeout:15_000});
  try{
    await browser.setCookie({name:V3_COOKIE,value:owner,domain:new URL(origin).hostname,path:"/v3/result",httpOnly:true,secure:true,sameSite:"Strict"});
    const bypass=process.env.VERCEL_ENV!=="production"?process.env.VERCEL_AUTOMATION_BYPASS_SECRET:undefined;
    return await printResultPage(browser,url,bypass);
  }finally{await browser.close();}
}

export async function printResultPage(browser:Browser,url:string,bypass?:string):Promise<Buffer>{
  const origin=new URL(url).origin;
  const font=await readFile(join(process.cwd(),"node_modules/@expo-google-fonts/noto-sans-jp/400Regular/NotoSansJP_400Regular.ttf"));
  const page=await browser.newPage();
  try{
    await page.setViewport({width:1000,height:950});
    await page.setRequestInterception(true);
    page.on("request",request=>{
      const target=new URL(request.url());
      const allow=target.protocol==="data:"||target.origin===origin&&(request.url()===url||
        (target.pathname.startsWith("/_next/static/")&&request.resourceType()==="stylesheet")||
        target.pathname==="/images/shacho-karte-logo.png");
      const continued=allow&&request.isNavigationRequest()&&bypass
        ?request.continue({headers:{...request.headers(),"x-vercel-protection-bypass":bypass}})
        :allow?request.continue():request.abort();
      void continued.catch(()=>{});
    });
    const response=await page.goto(url,{waitUntil:"load",timeout:15_000});
    if(!response?.ok()||page.url()!==url||!(await page.$("main.v3-dashboard .v3-dash-radar svg")))throw new Error("Printable report is unavailable");
    await page.addStyleTag({content:`@font-face{font-family:KartePDF;src:url(data:font/ttf;base64,${font.toString("base64")}) format('truetype');font-style:normal;font-weight:400}.v3-app{--v3-sans:KartePDF,sans-serif;--v3-serif:KartePDF,serif}`});
    await page.emulateMediaType("print");
    await page.evaluate(async()=>{
      const logo=document.querySelector<HTMLImageElement>(".v3-watermark img");
      if(!logo||getComputedStyle(document.querySelector(".v3-dashboard")!).printColorAdjust!=="exact")throw new Error("Printable assets are unavailable");
      logo.loading="eager";
      await Promise.all([document.fonts.load('12px KartePDF','社長カルテ'),logo.decode()]);
      if(!document.fonts.check('12px KartePDF','社長カルテ'))throw new Error("Report font is unavailable");
    });
    return Buffer.from(await page.pdf({printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,timeout:15_000}));
  }finally{await page.close();}
}

