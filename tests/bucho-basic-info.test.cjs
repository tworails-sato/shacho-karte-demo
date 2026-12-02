const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(file, overrides = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function("exports", "require", "module", code)(module.exports, (name) => overrides[name] || require(name), module);
  return module.exports;
}
const info = load("lib/bucho/basic-info.ts");
const valid = { ...info.emptyBuchoBasicInfo, companyName: " Test company ", name: " Test name ", email: " TEST@example.com " };

test("required fields, trimming, optional blanks and email normalization", () => {
  assert.equal(info.parseBuchoBasicInfo(valid).email, "test@example.com");
  assert.equal(info.parseBuchoBasicInfo(valid).companyName, "Test company");
  for (const key of ["companyName", "name", "email"]) assert.equal(info.parseBuchoBasicInfo({ ...valid, [key]: "" }), null);
  assert.equal(info.parseBuchoBasicInfo({ ...valid, email: "bad" }), null);
  assert.equal(info.parseBuchoBasicInfo({ ...valid, name: "x".repeat(101) }), null);
  assert.equal(info.parseBuchoBasicInfo({ ...valid, name: "a\nb" }), null);
  assert.equal(info.parseBuchoBasicInfo({ ...valid, managementSize: "invalid" }), null);
  for (const managementSize of info.managementSizeOptions) assert.ok(info.parseBuchoBasicInfo({ ...valid, managementSize }));
  assert.equal(info.parseBuchoBasicInfo(null), null);
});

test("response API validates info and saves it without changing scores", async () => {
  const { NextRequest } = require("next/server");
  const diagnosis = load("lib/bucho/diagnosis.ts");
  let stored;
  const route = load("app/api/bucho/responses/route.ts", {
    "@/lib/bucho/basic-info": info,
    "@/lib/bucho/diagnosis": diagnosis,
    "@/lib/bucho/server": {
      isBuchoToken: (token) => /^[a-f0-9]{64}$/.test(token),
      hashBuchoToken: () => "hashed-token",
      getBuchoServerClient: () => ({ from: () => ({ insert: async (row) => { stored = row; return { error: null }; } }) })
    }
  });
  const answers = Object.fromEntries(diagnosis.buchoQuestions.map((question) => [question.id, 3]));
  const token = "a".repeat(64);
  function request(body, origin = "http://localhost:3004") {
    return new NextRequest("http://localhost:3004/api/bucho/responses", { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  }
  assert.equal((await route.POST(request({ token, answers }))).status, 400);
  assert.equal(stored, undefined);
  assert.equal((await route.POST(request({ token, answers, basicInfo: valid }, "https://example.com"))).status, 403);
  const saved = await route.POST(request({ token, answers, basicInfo: valid }));
  assert.equal(saved.status, 200);
  assert.deepEqual(stored.basic_info_json, info.parseBuchoBasicInfo(valid));
  assert.deepEqual(stored.result_json, diagnosis.calculateBuchoResult(answers));
  assert.equal((await saved.json()).resultUrl, `/bucho/result/${token}`);
});
