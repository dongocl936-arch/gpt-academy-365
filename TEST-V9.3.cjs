const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},parentElement:{},setAttribute(){},addEventListener(){},replaceChildren(){},append(){},appendChild(){},focus(){}});const document={createElement:()=>element(),createTextNode:s=>s,querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:',reload(){}},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}

(async()=>{
check('diagnostics classify all empty groups',()=>run('secStabilitySummary(()=>null).counts.empty===v3Keys.length'));
check('diagnostics classify read denial',()=>run('secStabilitySummary(()=>{throw Error("private value")}).counts.unavailable===v3Keys.length'));
check('diagnostics classify malformed record',()=>run('secStabilitySummary(k=>k===v3Keys[0]?"not-json":null).counts.invalid===1'));
check('diagnostics contain no exception details',()=>run('!JSON.stringify(secStabilitySummary(()=>{throw Error("private value")})).includes("private value")'));
check('unknown fault type ignored',()=>run('secNote("__proto__");Object.keys(secFaults).length===3'));
check('summary is a copy',()=>run('var sum93=secStabilitySummary();sum93.faults.cleanup=88;secFaults.cleanup===0'));
check('invalid route is rejected',()=>run('!secOpenRoute("eval","home")&&!secOpenRoute("home","constructor")'));
check('normal route opens',()=>run('secOpenRoute("stats","stats")&&uiState.recent[0]==="stats"'));
run('var oldStop93=ecoStop,oldStats93=globalThis.stats,called93=0;ecoStop=()=>{throw Error("PRIVATE_DATA")};globalThis.stats=()=>{called93++}');
check('cleanup failure stops invocation',()=>run('!secOpenRoute("stats","stats")&&called93===0&&secFaults.cleanup===1'));
check('cleanup error does not reveal exception text',()=>run('!app.innerHTML.includes("PRIVATE_DATA")&&app.innerHTML.includes("Không mở công cụ mới")'));
run('ecoStop=oldStop93;globalThis.stats=()=>{throw Error("PRIVATE_DATA")}');
check('route failure counted and sanitized',()=>run('!secOpenRoute("stats","stats")&&secFaults.route===1&&!app.innerHTML.includes("PRIVATE_DATA")'));
run('globalThis.stats=oldStats93;ecoStop=()=>{throw Error("PRIVATE_DATA")}');
check('journey uses same failure boundary',()=>run('!dsStep("learn",0)&&secFaults.cleanup===2'));
run('ecoStop=oldStop93');
check('diagnostic screen has totals and no raw exception',()=>run('secStabilityHub();app.innerHTML.includes("Ổn định &amp; bảo mật V10.0")&&!app.innerHTML.includes("PRIVATE_DATA")'));
check('diagnostic screen invalidates pending restore',()=>run('epRestorePending={x:1};secStabilityHub();epRestorePending===null'));
check('navigation clears all three passphrase fields',()=>run('for(var id93 of ["secPass","secRepeat","secImportPass"])document.getElementById(id93).value="private-pass";ecoStop();["secPass","secRepeat","secImportPass"].every(x=>document.getElementById(x).value==="")'));
check('data center links diagnostics',()=>run('epData();app.innerHTML.includes("secStabilityHub()")'));
run('var encrypt93=secEncrypt,download93=clJSON,downloads93=0,resolve93;clJSON=()=>{downloads93++};secEncrypt=()=>new Promise(r=>resolve93=r);function start93(){document.getElementById("secPass").value="sample-password";document.getElementById("secRepeat").value="sample-password";return secExport()}');
let p=run('start93()');check('encrypted export locks duplicate request',()=>run('secExportBusy===true'));await run('secExport()');run('ecoStop();resolve93({format:"mock"})');await p;
check('late encryption after navigation does not download',()=>run('downloads93===0&&!secExportBusy'));
p=run('start93()');run('localStorage.setItem(v3Keys[0],"changed");resolve93({format:"mock"})');await p;
check('modified snapshot blocks export',()=>run('downloads93===0&&document.getElementById("secStatus").textContent.includes("Dữ liệu đã thay đổi")'));
run('localStorage.removeItem(v3Keys[0])');p=run('start93()');run('resolve93({format:"mock"})');await p;
check('unchanged snapshot permits export',()=>run('downloads93===1&&!secExportBusy'));
run('secEncrypt=async()=>{throw Error("PRIVATE_DATA")}');await run('start93()');
check('export errors sanitized and lock released',()=>run('!secExportBusy&&!document.getElementById("secStatus").textContent.includes("PRIVATE_DATA")&&secFaults.backup>=2'));
run('secEncrypt=encrypt93;clJSON=download93');
check('all 49 tools and 14 QA checks retained',()=>run('epRoutes.length===49&&epChecks().length===14&&epChecks().every(x=>x.ok)'));
const handlers={},scope='https://example.test/academy/';let cached,cacheFail=false,netFail=false,netCalls=0,deleted=[],keysFail=false,installFail=false;
const cacheObj={match:async()=>{if(cacheFail)throw Error('cache');return cached},addAll:async()=>{if(installFail)throw Error('install')}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'sw.js'),'utf8'),{URL,Request,Response,Set,Promise,self:{registration:{scope},location:{origin:'https://example.test'},addEventListener:(n,f)=>handlers[n]=f},caches:{open:async()=>cacheObj,keys:async()=>{if(keysFail)throw Error('keys');return ['ga365:'+scope+':9.2','ga365:'+scope+':9.1','ga365:'+scope+':10.2-brand','other']},delete:async k=>{deleted.push(k);if(k.endsWith('9.2'))throw Error('delete');return true}},fetch:async()=>{netCalls++;if(netFail)throw Error('offline');return new Response('network')}});
const req=(url=scope,mode='navigate',method='GET',headers=new Headers())=>({url,mode,method,headers});const get=r=>{let x;handlers.fetch({request:r,respondWith:p=>x=p});return x};
cached=new Response('cache');check('cache hit no network',()=>!!get(req()));let res=await get(req());check('cache response preferred',()=>netCalls===0&&res===cached);
cached=undefined;res=await get(req());check('cache miss falls back to network',()=>netCalls===1&&res.status===200);
cacheFail=true;res=await get(req());check('cache exception falls back to network',()=>netCalls===2&&res.status===200);
netFail=true;res=await get(req());const page=await res.text();check('offline navigation returns safe 503',()=>res.status===503&&page.includes('Không xóa dữ liệu trình duyệt')&&res.headers.get('Cache-Control')==='no-store');
check('fallback page disallows external resources',()=>res.headers.get('Content-Security-Policy')==="default-src 'none'");
res=await get(req(scope+'lessons.js','cors'));check('offline script failure never returns HTML',()=>res.status===503&&!res.headers.get('Content-Type')?.includes('html'));
check('unrelated path bypassed',()=>!get(req(scope+'private.json','cors')));
check('cross origin bypassed',()=>!get(req('https://other.test/a','cors')));
check('POST bypassed',()=>!get(req(scope,'navigate','POST')));
check('range bypassed',()=>!get(req(scope+'lessons.js','cors','GET',new Headers({range:'bytes=0-10'}))));
let pending;handlers.activate({waitUntil:x=>pending=x});await pending;check('failed old cache deletion does not block others or touch current/other caches',()=>deleted.length===2&&deleted.every(k=>k.endsWith('9.1')||k.endsWith('9.2')));
keysFail=true;handlers.activate({waitUntil:x=>pending=x});await pending;check('cache enumeration failure does not block activation',()=>deleted.length===2);
installFail=true;handlers.install({waitUntil:x=>pending=x});await assert.rejects(pending);results.push('failed precache still rejects install');
check('current version and all shell resources exist',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8'),a=[...s.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return a.length===84&&new Set(a).size===84&&a.every(x=>fs.existsSync(path.join(dir,x)))&&s.includes("prefix+'10.2-brand'")});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
