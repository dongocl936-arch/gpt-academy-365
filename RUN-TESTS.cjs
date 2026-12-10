// Run all local regression suites without writing reports or installing dependencies.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const suites=fs.readdirSync(__dirname).filter(n=>/^TEST-V\d+(\.\d+)+\.cjs$/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
let pass=0,failed=0;
for(const name of suites){
 const r=spawnSync(process.execPath,[path.join(__dirname,name)],{cwd:__dirname,encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});
 const count=(String(r.stdout||'').match(/^\d+\. PASS /gm)||[]).length;
 if(r.status!==0||r.error||!count){failed++;console.error('FAIL '+name+'\n'+String(r.error?.message||r.stderr||r.stdout||'No results').slice(0,2000));}
 else {pass+=count;console.log('PASS '+name+' — '+count);}
}
console.log(`${suites.length-failed}/${suites.length} suites passed; ${pass} numbered PASS checks in passing suites.`);
if(failed||!suites.length)process.exitCode=1;
