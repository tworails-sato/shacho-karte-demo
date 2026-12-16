const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('node:http');
const fs=require('node:fs');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const puppeteer=require('puppeteer-core');
const {load}=require('./v3-loader.cjs');

test('prints the real dashboard with Japanese text, chart, watermark and the approved print styles',{
  skip:!process.env.KARTE_PDF_BROWSER,
},async()=>{
  const {qaCase}=load('lib/v3/qa-cases.ts');
  const {evaluate}=load('lib/v3/engine.ts');
  const {dashboardMetrics}=load('lib/v3/dashboard.ts');
  const Dashboard=load('app/v3/V3DashboardView.tsx').default;
  const {printResultPage}=load('lib/v3/result-page-pdf.ts');
  const fixture=qaCase('sales');
  const report={...dashboardMetrics(evaluate(fixture.answers,fixture.attributes)),
    summary:{strength:'お客さまの困りごとを商談で確かめてきました。',challenge:'社長が不在でも商談を進められる形が次の課題です。',priority:'受注につながった会話を整理します。',overview:'この結果は架空回答で作成したデザイン確認用のサンプルです。'},
    profile:'商談を通じて得たお客さまの声が、次の提案を考える手がかりになっています。',
    powerComments:Object.fromEntries(['business','market','organization','management'].map(key=>[key,'現在の取り組みが次の成長にどうつながるかを確認します。'])),
    strengths:[],cautions:[],blindSpot:null,topics:['商談で確認することを整理します。','先に見送ることを決めます。'],
    nextStep:{theme:'conversion',paragraphs:['社長が出た商談と他のメンバーが担当した商談では、成約の理由に違いがありそうです。どの会話を引き継げばよいのかという迷いはありませんか。'],emailSummary:'商談の受注率を見直す余地があります。'}};
  const html=renderToStaticMarkup(React.createElement(Dashboard,{report,diagnosisId:'fixture'}));
  assert.match(html,/16テーマのレーダーチャート/);
  assert.match(html,/結果をメールで受け取る/);
  const css=['app/v3/v3.css','app/v3/v3-polish.css'].map(path=>fs.readFileSync(path,'utf8')).join('\n');
  const server=createServer((req,res)=>{
    if(req.url==='/images/shacho-karte-logo.png'){res.setHeader('Content-Type','image/png');res.end(fs.readFileSync('public/images/shacho-karte-logo.png'));return;}
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>社長カルテ PDFサンプル</title><style>${css}</style></head><body><div class="v3-app">${html}</div></body></html>`);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  let browser;
  try{
    browser=await puppeteer.launch({executablePath:process.env.KARTE_PDF_BROWSER,headless:"shell",args:['--no-sandbox']});
    const pdf=await printResultPage(browser,`http://127.0.0.1:${server.address().port}/`);
    assert.match(pdf.subarray(0,8).toString(),/^%PDF/);
    assert.ok(pdf.length>20_000);
    if(process.env.KARTE_PDF_SAMPLE)fs.writeFileSync(process.env.KARTE_PDF_SAMPLE,pdf);
  }finally{await browser?.close();server.close();}
});

