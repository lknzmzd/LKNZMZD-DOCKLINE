// Dependency-free build for Cloudflare Workers Static Assets or Pages.
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=path=>readFile(path,'utf8');
const version=(await read('VERSION')).trim();
assert.match(version,/^\d+\.\d+\.\d+$/);
const blocks=JSON.parse(await read('src/block_manifest.json'));
const parts=new Map(await Promise.all(blocks.map(async b=>[b.token,await read(b.file)])));
const page=(await read('src/skeleton.html')).replace(/__DOCKLINE_[A-Z0-9_]+?__/g,token=>{
  assert(parts.has(token),'Unknown block '+token);
  return parts.get(token);
});
assert(page.includes('<title>Dockline v'+version+' — '),'Update the game title and VERSION together');
assert(page===await read('index.html'),'Rebuild index.html with python scripts/build.py before deploying');
const check=await read('cloudflare-check.html');
const manifest={game:'Dockline',version,bytes:Buffer.byteLength(page),sha256:createHash('sha256').update(page).digest('hex')};
const assets={
  'index.html':page,
  'version.json':JSON.stringify(manifest,null,2)+'\n',
  'check/index.html':check,
  '_headers':'/*\n  Cache-Control: no-cache\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n  X-Frame-Options: SAMEORIGIN\n/check/*\n  X-Robots-Tag: noindex\n'
};
await mkdir('dist/check',{recursive:true});
// Refuse to publish unrelated files left over from an earlier build.
for(const folder of ['dist','dist/check']){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const name=folder==='dist'?entry.name:'check/'+entry.name;
    assert((entry.isFile()&&Object.hasOwn(assets,name))||(name==='check'&&entry.isDirectory()),'Unexpected output file '+name);
  }
}
for(const [file,data] of Object.entries(assets))await writeFile('dist/'+file,data);
console.log('Dockline '+version+' • game / • diagnostics /check/ • '+manifest.bytes+' bytes');
