const {test}=require("node:test");
const assert=require("node:assert/strict");
const {NextRequest}=require("next/server");
const {load}=require("./v3-loader.cjs");

test("V3 admin uses a private cookie and denies other Supabase accounts",async()=>{
  const email="admin@example.test", id="e9389cba-3971-4505-90ba-a4281b7b1070";
  const config={V3_ENABLED:"1",V3_ADMIN_EMAIL:email,V3_ADMIN_USER_ID:id,NEXT_PUBLIC_SUPABASE_URL:"https://db.test",
    NEXT_PUBLIC_SUPABASE_ANON_KEY:"public-test-key",V3_ADMIN_LEGACY_DISABLED:"1",V3_ADMIN_TOKEN:"old-token".repeat(4)};
  const original=global.fetch,old=Object.fromEntries(Object.keys(config).map(key=>[key,process.env[key]]));
  Object.assign(process.env,config);
  const {POST,DELETE}=load("app/api/v3/admin/session/route.ts");
  const {verifyV3Admin,v3AdminCookie}=load("lib/v3/admin-auth.ts");
  let user={id,email,email_confirmed_at:"2026-12-17T00:00:00Z"};
  const origin="https://karte.test", url=origin+"/api/v3/admin/session",token="ey.test.signature";
  let calls=0;
  global.fetch=async(url,init)=>{
    calls++;
    if(new URL(url).pathname.endsWith("/user"))return Response.json(user);
    assert.match(String(url),/grant_type=password/);
    assert.equal(JSON.parse(init.body).email,email);
    return Response.json({access_token:token,refresh_token:"not-stored",expires_in:3600,token_type:"bearer",user});
  };
  const login=(address,source=origin)=>new NextRequest(url,{method:"POST",headers:{origin:source,"Content-Type":"application/json"},body:JSON.stringify({email:address,password:"test-only"})});
  try{
    assert.equal((await POST(login(email,"https://foreign.test"))).status,403);
    assert.equal((await POST(login("other@example.test"))).status,401);
    assert.equal(calls,0);
    const response=await POST(login(email));
    const cookie=response.headers.get("set-cookie");
    assert.deepEqual(await response.json(),{ok:true});
    assert.match(cookie,/HttpOnly/i);
    assert.match(cookie,/SameSite=Strict/i);
    assert.match(cookie,/Path=\/api\/v3\/admin/i);
    assert.doesNotMatch(cookie,/not-stored/);
    const request=new NextRequest(origin+"/api/v3/admin",{headers:{cookie:`${v3AdminCookie}=${token}`}});
    assert.equal(await verifyV3Admin(request),true);
    user={...user,id:"e9389cba-3971-4505-90ba-a4281b7b1071"};
    assert.equal(await verifyV3Admin(request),false);
    assert.equal((await POST(login(email))).status,401);
    const legacy=new NextRequest(origin+"/api/v3/admin",{headers:{Authorization:`Bearer ${config.V3_ADMIN_TOKEN}`}});
    assert.equal(await verifyV3Admin(legacy),false);
    process.env.V3_ADMIN_LEGACY_DISABLED="0";
    assert.equal(await verifyV3Admin(legacy),true);
    assert.match(DELETE(new NextRequest(url,{method:"DELETE",headers:{origin}})).headers.get("set-cookie"),/Max-Age=0/);
  }finally{
    global.fetch=original;
    for(const [key,val] of Object.entries(old))if(val===undefined)delete process.env[key];else process.env[key]=val;
  }
});

