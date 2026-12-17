const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {gzipSync}=require("node:zlib");
const {NextRequest}=require("next/server");
const {load}=require("./v3-loader.cjs");
if(!process.env.V3_KNOWLEDGE_GZIP_BASE64&&!fs.existsSync("lib/v3/knowledge-data.json")){
  const ids=[...Array.from({length:5},(_,i)=>`P${i+1}`),...Array.from({length:20},(_,i)=>`TR-${String(i+1).padStart(2,"0")}`),...Array.from({length:4},(_,i)=>`AUX-0${i+1}`)];
  const records=ids.map(id=>({id,title:`Test ${id}`,status:"test",principles:[],originalInsight:null,hypothesis:null,detection:null,counterEvidence:null,limitations:null,prescription:null,example:null}));
  const rules=ids.filter(id=>id.startsWith("TR-")&&!["TR-03","TR-11","TR-20"].includes(id)).map(id=>({id,title:id,conditions:[],counter:[],goals:[],impact:1,scope:1,needsStaff:false}));
  const purposes=Object.fromEntries(Array.from({length:50},(_,i)=>[`test${i}`,"test"]));
  process.env.V3_KNOWLEDGE_GZIP_BASE64=gzipSync(JSON.stringify({source:"test",sourceHash:"0".repeat(64),records,rules,purposes})).toString("base64");
}
const release=load("lib/v3/release.ts");
const {evaluate,scoreEvaluation}=load("lib/v3/engine.ts");
const {dashboardMetrics}=load("lib/v3/dashboard.ts");
const {dashboardInput,dashboardRequest}=load("lib/v3/dashboard-report.ts");
const {USAGE_TERMS_VERSION}=load("lib/v3/answer-data.ts");
const {qaCase}=load("lib/v3/qa-cases.ts");
test("library preserves 29 source records and their rule snapshots; only related, approved case excerpts reach the provider",()=>{
  const {applyLibrary,seedLibrary}=load("lib/v3/library.ts");
  const rows=seedLibrary("preview");
  assert.deepEqual(["principle","core","auxiliary"].map(k=>rows.filter(r=>r.kind===k).length),[5,20,4]);
  assert.equal(rows.filter(r=>r.original.rule).length,17);
  const {answers,attributes}=qaCase("sales"),base=dashboardInput(evaluate(answers,attributes),true);
  const anchor="TR-01",eligible={...base,eligible:[{id:anchor}]};
  const example={id:"CASE-test",kind:"case",status:"active",revision:2,fields:{related:anchor,title:"SECRET_CASE_NAME",source:"PRIVATE_INTERVIEW",publicChallenge:"課題",publicAction:"行動",publicOutcome:"結果"}};
  const selected=applyLibrary(eligible,[...rows,example]);
  assert.equal(selected.cases[0].revision,2);assert.doesNotMatch(JSON.stringify(selected.cases),/SECRET|PRIVATE/);
  for(const status of ["draft","inactive"])assert.equal(applyLibrary(eligible,[...rows,{...example,status}]).cases.length,0);
  assert.equal(applyLibrary({...base,eligible:[]},[...rows,example]).cases.length,0);
  assert.equal(applyLibrary(eligible,[...rows.map(r=>r.id===anchor?{...r,status:"inactive"}:r),example]).cases.length,0);
  assert.throws(()=>applyLibrary(base,rows.slice(1)));
});
const {POST}=load("app/api/v3/evaluate/route.ts");
test("usage migration stays additive and PDF registration is gated by origin and owner",async()=>{
  const sql=fs.readFileSync("supabase/add_karte_result_funnel.sql","utf8");
  assert.doesNotMatch(sql,/v3_diagnoses|\b(?:drop|update|delete)\b/i);
  for(const name of ["karte_results","karte_leads","karte_funnel_events"])assert.match(sql,new RegExp("alter table public\\."+name+" enable row level security"));
  const old=process.env.V3_ENABLED;process.env.V3_ENABLED="1";
  try{
    const request=origin=>new NextRequest("https://preview.example.test/api/v3/pdf-lead",{method:"POST",headers:{origin},body:"{}"});
    const {POST:pdf}=load("app/api/v3/pdf-lead/route.ts");
    assert.equal((await pdf(request("https://wrong.example.test"))).status,403);
    assert.equal((await pdf(request("https://preview.example.test"))).status,404);
  }finally{if(old===undefined)delete process.env.V3_ENABLED;else process.env.V3_ENABLED=old;}
});
const makeRequest=(body,origin="https://preview.example.test",cookie="")=>new NextRequest("https://preview.example.test/api/v3/evaluate",{
  method:"POST",headers:{"Content-Type":"application/json",origin,cookie},body:JSON.stringify(body)
});
test("release gates, origin checks, owner session and ignored debug are fail-closed",async()=>{
  const previous=process.env.V3_ENABLED;
  try{
    const scenario=qaCase("sales"),version=load("lib/v3/questions.ts").V3_VERSION;
    delete process.env.V3_ENABLED;
    assert.equal((await POST(makeRequest({action:"prepare",version,...scenario}))).status,404);
    process.env.V3_ENABLED="1";
    assert.equal((await POST(makeRequest({action:"prepare",version,...scenario},"https://wrong.example.test"))).status,403);
    assert.equal((await POST(makeRequest({action:"debug"}))).status,403);
    for(const action of ["prepare","generate"]){
      const response=await POST(makeRequest({action,version,...scenario}));
      assert.equal(response.status,428);
      assert.deepEqual(await response.json(),{code:"terms_required"});
    }
    const termsVersion=USAGE_TERMS_VERSION;
    assert.equal((await POST(makeRequest({action:"generate",version,termsVersion,...scenario}))).status,409);
    const prepared=await POST(makeRequest({action:"prepare",version,termsVersion,...scenario}));
    assert.equal(prepared.status,200);
    const cookie=prepared.headers.get("set-cookie");
    assert.match(cookie,/karte_v3_owner=[0-9a-f]{64}/);
    assert.match(cookie,/HttpOnly/i);assert.match(cookie,/Secure/i);assert.match(cookie,/SameSite=lax/i);
    assert.equal((await POST(makeRequest({action:"prepare",version,termsVersion,...scenario},"https://preview.example.test",cookie.split(";")[0]))).headers.get("set-cookie"),null);
  }finally{
    if(previous===undefined)delete process.env.V3_ENABLED;else process.env.V3_ENABLED=previous;
  }
});
test("same answers and reordered selections have the same idempotency fingerprint",()=>{
  const s=qaCase("sales"), e=evaluate(s.answers,s.attributes);
  const reversed=Object.fromEntries(Object.entries(e.answers).reverse().map(([k,v])=>[k,Array.isArray(v)?[...v].reverse():v]));
  assert.equal(release.answerFingerprint(e),release.answerFingerprint(evaluate(reversed,s.attributes)));
});
test("early scoring matches complete analysis and the stable prompt preserves every observation",()=>{
  const sales=qaCase("sales"),autonomy=qaCase("autonomy");
  const a=evaluate(sales.answers,sales.attributes),b=evaluate(autonomy.answers,autonomy.attributes);
  const early=scoreEvaluation(sales.answers,sales.attributes);
  assert.equal("rules" in early,false);
  assert.deepEqual(dashboardMetrics(early),dashboardMetrics(a));
  const input=dashboardInput(a,true),request=dashboardRequest(input,true);
  assert.equal(request.instructions,dashboardRequest(dashboardInput(b,true),true).instructions);
  const reference=JSON.parse(request.instructions.split("\n").at(-1));
  for(const observation of input.observations){
    const sent=request.input.observations.find(o=>o.id===observation.id);
    const fields=reference.questions[observation.id];
    const question=fields?{question:fields[0],...(fields[1]?{purpose:fields[1]}:{}),...(fields[2]?{multiple:true}:{})}:undefined;
    assert.deepEqual({...question,...sent},observation);
  }
  assert.deepEqual([...reference.principles,...request.input.knowledge].sort((x,y)=>x.id.localeCompare(y.id)),input.knowledge.toSorted((x,y)=>x.id.localeCompare(y.id)));
  assert.deepEqual(request.input.eligible,input.eligible);
  assert.deepEqual(request.input.excluded,input.excluded);
});
test("migration scopes reservations and limits to an environment and revokes anon/authenticated",()=>{
  const sql=fs.readFileSync("supabase/add_v3_production.sql","utf8");
  assert.match(sql,/unique \(environment,owner_hash,answer_hash\)/);
  assert.match(sql,/pg_advisory_xact_lock/);
  assert.match(sql,/enable row level security/);
  assert.match(sql,/revoke all on public\.v3_diagnoses from public,anon,authenticated/);
  assert.match(sql,/to service_role/);
});
test("admin tracks anonymous, PDF and meeting activity once per diagnosis and protects saved answers",async()=>{
  const {GET}=load("app/api/v3/admin/route.ts"), originalFetch=global.fetch;
  const config={V3_ENABLED:"1",V3_ADMIN_TOKEN:"admin-test-secret".repeat(3),VERCEL_ENV:"preview",
    NEXT_PUBLIC_SUPABASE_URL:"https://db.test",SUPABASE_SERVICE_ROLE_KEY:"test-only",V3_IP_HASH_SECRET:"test-only-secret".repeat(4)};
  const old=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));
  Object.assign(process.env,config);
  const id="e9389cba-3971-4505-90ba-a4281b7b1070",calls=[];
  const {usageResultId}=load("lib/v3/usage.ts");
  const pdfId=id.replace(/70$/,"71"),meetingId=id.replace(/70$/,"72"),bothId=id.replace(/70$/,"73");
  const pdf={result_id:usageResultId("preview",pdfId),created_at:"2026-12-17T00:00:00Z",delivery_sent_at:null,email:"test@example.test",recipient_name:"PDF Name",company_name:null};
  const make=(id,status="complete",meeting=false)=>({id,status,created_at:"2026-12-17T00:00:00Z",completed_at:null,contact_at:meeting?"2026-12-17T00:00:00Z":null,
    contact_json:meeting?{companyName:"Meeting Co",name:"Meeting Name",email:"meeting@example.test"}:null,attributes_json:{revenue:"1〜2億円未満"}});
  const rows=[make(id),make(pdfId),make(meetingId,"complete",true),make(bothId,"complete",true),make(id.replace(/70$/,"74"),"failed")];
  const base="https://preview.example.test/api/v3/admin";
  const request=(query,authorized)=>new NextRequest(base+query,{headers:authorized?{authorization:`Bearer ${config.V3_ADMIN_TOKEN}`}:{}});
  global.fetch=async input=>{
    const url=new URL(input);calls.push(url);
    if(url.pathname.endsWith("karte_leads")){
      if(url.searchParams.get("result_id").startsWith("eq."))return Response.json(null);
      return Response.json([pdf,{...pdf,result_id:usageResultId("preview",bothId),delivery_sent_at:pdf.created_at}]);
    }
    return Response.json(url.searchParams.has("id")?{...rows[0],question_version:load("lib/v3/questions.ts").V3_VERSION,answers_json:{q20:"1"},result_json:{dashboard:{}}}:rows);
  };
  try{
    assert.equal((await GET(request(`?id=${id}`,false))).status,401);
    assert.equal(calls.length,0);
    const list=await GET(request("?from=2026-12-17&to=2026-12-17",true));
    assert.equal(list.status,200);
    const body=await list.json();
    assert.deepEqual(body.summary,{executed:5,completed:4,pdfRegistered:2,meetingRegistered:2});
    assert.equal(body.total,5);
    assert.equal(body.data.find(row=>row.id===pdfId).pdf.delivery_sent_at,null);
    assert.equal(body.data.find(row=>row.id===meetingId).pdf,null);
    assert.doesNotMatch(calls[0].searchParams.get("select"),/owner_hash|result_json|answers_json/);
    assert.deepEqual(calls[0].searchParams.getAll("created_at"),["gte.2026-12-16T15:00:00.000Z","lt.2026-12-17T15:00:00.000Z"]);
    const detail=await GET(request(`?id=${id}`,true));
    assert.equal(detail.headers.get("cache-control"),"no-store");
    const detailBody=(await detail.json()).data;
    assert.deepEqual(detailBody.attributes_json,{revenue:"1〜2億円未満"});
    assert.equal(detailBody.answers[0].id,"q20");
    assert.equal(detailBody.contact_at,null);
    assert.equal(calls[2].searchParams.get("environment"),"eq.preview");
    assert.match(calls[2].searchParams.get("select"),/attributes_json,question_version,answers_json,result_json/);
    const search=await GET(request(`?filter=pdf&q=${encodeURIComponent(`https://karte.ceo-sherpa.com/v3/result/${bothId}`)}`,true));
    assert.deepEqual((await search.json()).data.map(row=>row.id),[bothId]);
    const only=await GET(request("?filter=diagnosis",true));
    assert.equal((await only.json()).total,2);
  }finally{
    global.fetch=originalFetch;
    for(const [key,value] of Object.entries(old))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
});
test("persistent flow reserves once, serves the saved result and isolates report ownership",async()=>{
  const priorFetch=global.fetch;
  const config={NEXT_PUBLIC_SUPABASE_URL:"https://db.test",SUPABASE_SERVICE_ROLE_KEY:"test-only",V3_IP_HASH_SECRET:"test-only-secret".repeat(4),
    OPENAI_API_KEY:"test-only",V3_AI_MODEL:"gpt-6.2-sol",V3_AI_EXTERNAL_ALLOWED:"1",VERCEL_ENV:"preview",V3_ENABLED:"1"};
  const previous=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));
  Object.assign(process.env,config);
  const id="e9389cba-3971-4505-90ba-a4281b7b1070",token="a".repeat(64);
  let stored,usage,providerCalls=0;
  const section=text=>({text,analysisIds:["fact"]});
  const insight={...section("確認する論点"),title:"確認の手がかり",resultIds:["theme:profitability","theme:market"]};
  const draft={claims:[{id:"fact",kind:"A",summary:"回答の内容",evidenceIds:["q5"],knowledgeIds:[],counterIds:[]}],profile:section("人物像"),
    nextStep:{theme:"conversion",answerIds:["q5","q7"],opening:"商談の受注率を上げるのが一手になりそうです。",answerTexts:["売上をもう一段伸ばしたい","お客さまとの関係づくりは自分が担ってきた"],dilemma:"どこを変えるかという迷いはありませんか。"},
    summary:Object.fromEntries(["strength","challenge","priority","overview"].map(k=>[k,section(k)])),advice:null,
    powers:Object.fromEntries(["business","market","organization","management"].map(k=>[k,section("観測した傾向")])),
    strengths:[insight],cautions:[insight],blindSpot:null,topics:[section("面談論点1"),section("面談論点2")]};
  global.fetch=async(input,init)=>{
    const url=new URL(input instanceof Request?input.url:input), method=init?.method??"GET";
    if(url.hostname==="api.openai.com"){
      providerCalls++;
      assert.equal(JSON.parse(init.body).store,false);
      assert.equal(JSON.parse(init.body).reasoning.effort,"medium");
      assert.equal(JSON.parse(JSON.parse(init.body).input).attributes.name,undefined);
      await new Promise(resolve=>setTimeout(resolve,30));
      return Response.json({status:"completed",usage:{input_tokens:100,output_tokens:100},
        output:[{content:[{type:"output_text",text:JSON.stringify(draft)}]}]});
    }
    assert.equal(url.hostname,"db.test");
    if(url.pathname.endsWith("/karte_results")){
      usage=JSON.parse(init.body);
      return Response.json({id:usage.id});
    }
    if(url.pathname.endsWith("/rpc/v3_reserve_diagnosis")){
      const data=JSON.parse(init.body);
      assert.equal(data.p_environment,"preview");
      const reservation=stored?.status??"reserved";
      stored??={id,created_at:new Date().toISOString(),status:"generating",owner_hash:data.p_owner,answer_hash:data.p_answer};
      return Response.json({reservation,diagnosis_id:id});
    }
    if(method==="PATCH"){Object.assign(stored,JSON.parse(init.body));return Response.json({id});}
    const owner=url.searchParams.get("owner_hash");
    const matches=stored&&owner===`eq.${stored.owner_hash}`&&
      (!url.searchParams.has("status")||url.searchParams.get("status")===`eq.${stored.status}`);
    return Response.json(matches?[stored]:[]);
  };
  try{
    const scenario=qaCase("sales"),e=evaluate(scenario.answers,scenario.attributes);
    const request=makeRequest({});
    const ownerRequest=(action,termsVersion)=>makeRequest({action,termsVersion,version:load("lib/v3/questions.ts").V3_VERSION,...scenario,
      attribution:{utm_source:"newsletter",utm_campaign:"name@example.test",referrer:"https://example.org/private?email=x"}},
      "https://preview.example.test",`karte_v3_owner=${token}`);
    const before=await POST(ownerRequest("lookup"));
    assert.equal(before.status,404);
    assert.deepEqual(await before.json(),{code:"not_cached"});
    assert.equal(providerCalls,0);
    const [first,second]=await Promise.all([POST(ownerRequest("generate",USAGE_TERMS_VERSION)).then(r=>r.json()),
      POST(ownerRequest("generate",USAGE_TERMS_VERSION)).then(r=>r.json())]);
    assert.ok([first,second].some(r=>r.resultUrl===`/v3/result/${id}`));
    assert.ok([first,second].some(r=>r.code==="in_progress"));
    assert.equal([first,second].find(r=>r.resultUrl).report.dashboard.profile,"人物像");
    assert.equal(stored.scores_json.processing.usage.input_tokens,100);
    assert.equal(stored.scores_json.usageTerms.version,USAGE_TERMS_VERSION);
    assert.notEqual(usage.id,id);
    assert.equal(usage.owner_hash,undefined);
    assert.equal(usage.ip_hash,undefined);
    assert.equal(usage.contact_json,undefined);
    assert.equal(usage.attributes,undefined);
    assert.deepEqual(usage.attribution,{utm_source:"newsletter",referrer:"example.org"});
    assert.equal(usage.next_step_text.split("\n\n").length,1);
    assert.ok(Date.parse(stored.scores_json.usageTerms.recordedAt));
    assert.deepEqual(await POST(ownerRequest("lookup")).then(r=>r.json()),{resultUrl:`/v3/result/${id}`});
    assert.deepEqual(await release.persistentV3Result(request,e,token,true),{url:`/v3/result/${id}`});
    assert.equal((await release.ownedV3Report(token,id)).dashboard.profile,"人物像");
    assert.equal(await release.ownedV3Report("b".repeat(64),id),null);
    assert.equal(providerCalls,1);
  }finally{
    global.fetch=priorFetch;
    for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
});
