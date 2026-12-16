const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const cache=new Map();
function load(file){
  file=path.resolve(file);
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(cache.has(file))return cache.get(file).exports;
  const m={exports:{}};cache.set(file,m);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,resolveJsonModule:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  new Function('exports','require','module',code)(m.exports,name=>{
    if(name==='server-only')return {};
    if(name.startsWith('.')||name.startsWith('@/')){
      const base=name.startsWith('@/')?path.resolve(name.slice(2)):path.resolve(path.dirname(file),name);
      return load(path.extname(base)?base:fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx');
    }
    return require(name);
  },m);
  return m.exports;
}
module.exports={load};

