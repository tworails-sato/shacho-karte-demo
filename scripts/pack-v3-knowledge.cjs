const fs=require("node:fs");
const {gzipSync}=require("node:zlib");
const path=require("node:path");
const source=path.resolve("lib/v3/knowledge-data.json");
const registry=JSON.parse(fs.readFileSync(source,"utf8"));
if(!Array.isArray(registry.records)||registry.records.length!==29||!/^[0-9a-f]{64}$/.test(registry.sourceHash))throw Error("Invalid V3 registry");
const records=registry.records.map(({id,title,originalInsight,hypothesis,detection,counterEvidence,limitations,prescription,example,principles,status})=>
  ({id,title,originalInsight,hypothesis,detection,counterEvidence,limitations,prescription,example,principles,status}));
const rules=JSON.parse(fs.readFileSync(path.resolve("lib/v3/knowledge-rules.private.json"),"utf8"));
const purposes=JSON.parse(fs.readFileSync(path.resolve("lib/v3/question-purpose.json"),"utf8"));
if(!Array.isArray(rules)||rules.length!==17||Object.keys(purposes).length!==50)throw Error("Invalid V3 rule or purpose data");
const packed=gzipSync(JSON.stringify({source:"registry-v1",sourceHash:registry.sourceHash,records,rules,purposes})).toString("base64");
const directory=path.resolve(".v3-private");
fs.mkdirSync(directory,{recursive:true,mode:0o700});
fs.writeFileSync(path.join(directory,"vercel-v3-knowledge.txt"),packed,{mode:0o600,flag:"w"});
console.log(`Private V3 env payload written (${packed.length} bytes). Do not commit or paste into chat.`);
