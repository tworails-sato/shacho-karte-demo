const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./v3-loader.cjs");
const engine=load("lib/v3/engine.ts");
const {qaCase}=load("lib/v3/qa-cases.ts");
const dashboardAI=load("lib/v3/dashboard-report.ts");
const dashboardScoring=load("lib/v3/dashboard.ts");
test('three synthetic profiles project different next steps from real answer labels and matching meeting topics',()=>{
  const samples=[
    {case:'sales',theme:'conversion',ids:['q5','q37'],
      opening:'商談の受注率を上げるなら、社長の商談を手がかりにできそうです。',
      dilemma:'自分が出れば話は進むけれど、商談のどこを変えれば社長が出なくても受注につながるのかという迷いはありませんか。',
      paraphrases:['今より売上を伸ばしたい','受注はまだ自分が中心で進めている'],
      topics:['社長が出た直近の商談を振り返り、相手の反応が変わった質問を整理します。','社長の関与が必要な商談を見分けるまでは、すべての商談を一律に引き渡すことは見送ります。']},
    {case:'product-sales',theme:'acquisition',ids:['q3','q30'],
      opening:'新しいお客さまとの接点を増やすには、最初に伝える言葉を見直す余地がありそうです。',
      dilemma:'自社が大切にしていることは伝えたいけれど、初めて知った相手には何を先に届けるとよいのかという迷いはありませんか。',
      paraphrases:['新しいお客さまと出会う機会がなかなか広がらない','発信ではまだ自社が伝えたいことを先に出している'],
      topics:['初めて読む相手の困りごとを起点に、サービス紹介の書き出しを整理します。','どの言葉が相手に届くか確かめるまでは、広告の出稿先を増やすことは見送ります。']},
    {case:'autonomy',theme:'retention',ids:['q24','q32'],overrides:{q32:'1'},
      opening:'お客さまに長く続けてもらうには、選ばれた理由を利用開始後にも確かめるとよさそうです。',
      dilemma:'提案で伝えた価値は利用後も伝わっているのか、問い合わせへの対応だけでは判断しにくいという迷いはありませんか。',
      paraphrases:['お客さまが選んでくれた理由を提案に役立てている','利用後の声には問い合わせが来るたびに対応している'],
      topics:['最近の問い合わせと提案時に伝えた内容を見比べ、利用後に確かめたい点を整理します。','お客さまが続ける理由を確かめるまでは、継続のための値引きを先に決めることは見送ります。']}
  ];
  for(const s of samples){
    const scenario=qaCase(s.case),e=engine.evaluate({...scenario.answers,...s.overrides},scenario.attributes);
    const input=dashboardAI.dashboardInput(e,false),metrics=dashboardScoring.dashboardMetrics(e);
    const section=text=>({text,analysisIds:["fact"]});
    const insight={...section("確認する論点"),title:"確認の手がかり",resultIds:["theme:profitability","theme:market"]};
    const raw={
      claims:[{id:"fact",kind:"A",summary:"回答",evidenceIds:s.ids,knowledgeIds:[],counterIds:[]}],
      profile:section("人物像"),
      summary:Object.fromEntries(["strength","challenge","priority","overview"].map(k=>[k,section(k)])),
      powers:Object.fromEntries(["business","market","organization","management"].map(k=>[k,section(k)])),
      strengths:[insight],cautions:[insight],blindSpot:null,advice:null,topics:s.topics.map(section),
      nextStep:{theme:s.theme,answerIds:s.ids,opening:s.opening,answerTexts:s.paraphrases,dilemma:s.dilemma}
    };
    const report=dashboardAI.buildDashboard(raw,input,metrics);
    assert.equal(report.nextStep.theme,s.theme);
    assert.equal(report.nextStep.paragraphs.length,1);
    assert.ok(report.nextStep.paragraphs[0].endsWith("とも答えています。"+s.dilemma));
    const rawAnswer=input.observations.find(o=>o.id===s.ids[0]).answer;
    assert.equal(dashboardAI.buildDashboard({...raw,nextStep:{...raw.nextStep,answerTexts:[rawAnswer,s.paraphrases[1]]}},input,metrics),null);
    assert.equal(dashboardAI.buildDashboard({...raw,nextStep:{...raw.nextStep,dilemma:"まず確認してください。"}},input,metrics),null);
    assert.deepEqual(report.topics,s.topics);
    assert.equal(dashboardAI.buildDashboard({...raw,nextStep:{...raw.nextStep,answerIds:[s.ids[0],s.ids[0]]}},input,metrics),null);
  }
});

test("creates a Japanese PDF and attaches only that server-generated result to a single Resend email",async()=>{
  const scenario=qaCase("sales"),metrics=dashboardScoring.dashboardMetrics(engine.evaluate(scenario.answers,scenario.attributes));
  const dashboard={...metrics,profile:"診断の確認です。",powerComments:{business:"事業",market:"市場",organization:"組織",management:"経営"},
    strengths:[],cautions:[],blindSpot:null,topics:["整理することを確かめます。","急がない施策を決めます。"],
    nextStep:{theme:"conversion",paragraphs:["受注まで進む商談の条件を確かめる余地がありそうです。"],emailSummary:"商談の受注率を上げることが次の一手になりそうです。"}};
  const {makeResultPdf}=load("lib/v3/result-pdf.ts"),{sendResultEmail}=load("lib/v3/result-email.ts");
  const pdf=await makeResultPdf(dashboard);
  assert.match(pdf.subarray(0,8).toString(),/^%PDF/);
  assert.ok(pdf.includes(Buffer.from("https://karte.ceo-sherpa.com/"))||pdf.length>20000);
  const config={RESEND_API_KEY:"stub",RESEND_FROM_EMAIL:"旧表示名 <from@example.test>",REPLY_TO_EMAIL:"reply@example.test",
    FEEDBACK_BOOKING_URL:"https://meeting.eeasy.jp/jonetsu-pitch/online"};
  const prev=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]])),original=global.fetch;
  Object.assign(process.env,config);
  try{
    let count=0;
    global.fetch=async(url,request)=>{
      count++;
      assert.equal(url,"https://api.resend.com/emails");
      assert.equal(request.headers["Idempotency-Key"],"karte-result/mock");
      const payload=JSON.parse(request.body);
      assert.equal(payload.from,"社長カルテ <from@example.test>");
      assert.equal(payload.reply_to,"reply@example.test");
      assert.equal(payload.subject,"【社長カルテ】診断結果をお届けします");
      assert.deepEqual(payload.to,["recipient@example.test"]);
      assert.ok(payload.text.includes(config.FEEDBACK_BOOKING_URL));
      assert.ok(payload.text.includes(dashboard.nextStep.emailSummary));
      assert.deepEqual(Buffer.from(payload.attachments[0].content,"base64"),pdf);
      return new Response(null,{status:200});
    };
    await sendResultEmail("recipient@example.test","mock",dashboard,pdf);
    assert.equal(count,1);
  }finally{
    global.fetch=original;
    for(const [key,value] of Object.entries(prev))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
});
