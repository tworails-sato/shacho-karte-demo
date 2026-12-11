import "server-only";
import { randomUUID } from "node:crypto";
import { lstat, mkdir, open, realpath, rename } from "node:fs/promises";
import { join, resolve } from "node:path";

export const auditRoot=()=>resolve(".v3-private","ai-audit");
export const runIdPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function openAudit(requested:string|undefined){
  const root=auditRoot();
  if(!requested||resolve(requested)!==root)throw Error("audit directory not approved");
  for(const dir of [resolve(".v3-private"),root]){
    await mkdir(dir,{recursive:true,mode:0o700});
    const info=await lstat(dir);
    if(!info.isDirectory()||info.isSymbolicLink()||resolve(await realpath(dir))!==dir||
       (process.platform!=="win32"&&((info.mode&0o077)!==0||info.uid!==process.getuid?.())))throw Error("audit directory not private");
  }
  const id=randomUUID(),dir=join(root,id);
  await mkdir(dir,{mode:0o700});
  const write=(name:string,data:string|Uint8Array)=>atomicWrite(join(dir,name),data);
  await write("run.json",JSON.stringify({id,startedAt:new Date().toISOString()}));
  return {id,write};
}
export async function atomicWrite(file:string,data:string|Uint8Array){
  const temporary=file+"."+randomUUID()+".tmp";
  const handle=await open(temporary,"wx",0o600);
  try{await handle.writeFile(data);await handle.sync();}
  finally{await handle.close();}
  await rename(temporary,file);
}
