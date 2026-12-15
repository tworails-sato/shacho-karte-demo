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
      action:'まずは直近で決まった商談を1件選び、相手の反応が変わったと感じた質問を書き出してみてください。',
      topics:['その質問が効いた場面を、別の商談でも使えるか見比べる','受注率の変化を見るなら、どの商談を対象にするか整理する']},
    {case:'product-sales',theme:'acquisition',ids:['q3','q30'],
      opening:'新しいお客さまとの接点を増やすには、最初に伝える言葉を見直す余地がありそうです。',
      dilemma:'自社が大切にしていることは伝えたいけれど、初めて知った相手には何を先に届けるとよいのかという迷いはありませんか。',
      action:'いまのサービス紹介文の書き出しを、初めて読む相手の困りごとから始まる一文に書き換えてみてください。',
      topics:['書き換えた一文をどんな相手に届けるか絞る','今ある接点の中で、どこなら書き出しへの反応を確かめられるか考える']},
    {case:'autonomy',theme:'retention',ids:['q24','q32'],overrides:{q32:'1'},
      opening:'お客さまに長く続けてもらうには、選ばれた理由を利用開始後にも確かめるとよさそうです。',
      dilemma:'提案で伝えた価値は利用後も伝わっているのか、問い合わせへの対応だけでは判断しにくいという迷いはありませんか。',
      action:'まずは直近の問い合わせを1件読み返し、提案時に伝えた価値と食い違いそうな箇所があるかに印を付けてみてください。',
      topics:['印を付けた箇所が他のお客さまにも当てはまりそうか見比べる','利用を続ける理由を、どの時点で何と聞けば確かめられるか考える']}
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
      nextStep:{theme:s.theme,answerIds:s.ids,opening:s.opening,
        hypothesis:'回答の組み合わせから、今のやり方では次の成長を支えきれない場面があるかもしれません。',dilemma:s.dilemma,action:s.action}
    };
    const report=dashboardAI.buildDashboard(raw,input,metrics);
    assert.equal(report.nextStep.theme,s.theme);
    for(const id of s.ids)assert.ok(report.nextStep.paragraphs[0].includes(input.observations.find(o=>o.id===id).answer));
    assert.equal(report.nextStep.paragraphs[1],s.action);
    assert.ok(report.nextStep.paragraphs[0].includes("とも答えています。"+raw.nextStep.hypothesis+s.dilemma));
    assert.equal(dashboardAI.buildDashboard({...raw,nextStep:{...raw.nextStep,hypothesis:""}},input,metrics),null);
    assert.deepEqual(report.topics,s.topics);
    assert.equal(dashboardAI.buildDashboard({...raw,nextStep:{...raw.nextStep,answerIds:[s.ids[0],s.ids[0]]}},input,metrics),null);
  }
});
