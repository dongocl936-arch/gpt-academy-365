const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
(async()=>{
run(`var d1={id:'SM-'+'a'.repeat(32),name:'Tin học'},d2={id:'SM-'+'b'.repeat(32),name:'Toán'},d3={id:'SM-'+'c'.repeat(32),name:'Tin hoc'},p1={id:'SM-'+'1'.repeat(32),department:d1.id,year:2026,term:1,week:1,grade:12,subject:'Tin học',topic:'AI  tạo sinh',planned:4,completed:2},r1={id:'SM-'+'2'.repeat(32),department:d1.id,title:'=1+1',type:smTypes[0],status:smStates[0]},s={departments:[d1],plans:[p1],resources:[r1]},inc={departments:[d2],plans:[{...p1,id:'SM-'+'3'.repeat(32),department:d2.id}],resources:[]};`);
check('49 routes unchanged',()=>run('epRoutes.length===49&&epGroups.length===10&&ssLinksValid()'));
check('new envelope strict schema',()=>run('sdEnvelope(s).schemaVersion===1&&sdEnvelope(s).format===sdFormat'));
check('JSON round trip canonical',()=>run('JSON.stringify(sdParse(JSON.stringify(sdEnvelope(s))))===JSON.stringify(sdCanonical(s))'));
check('legacy envelope compatible',()=>run('JSON.stringify(sdDecode(smEnvelope(s)))===JSON.stringify(sdCanonical(s))'));
reject('unknown schema','sdDecode({...sdEnvelope(s),schemaVersion:2})');
reject('extra envelope field','sdDecode({...sdEnvelope(s),extra:1})');
reject('unknown format','sdDecode({...sdEnvelope(s),format:"other"})');
reject('malformed JSON','sdParse("{")');
reject('oversize text','sdParse("a".repeat(2000001))');
reject('oversize UTF8','sdParse("á".repeat(1000001))');
reject('missing field','sdDecode(sdEnvelope({...s,plans:[{...p1,topic:undefined}]}))');
reject('extra record field','sdCanonical({...s,plans:[{...p1,student:"X"}]})');
reject('invalid numeric type','sdCanonical({...s,plans:[{...p1,planned:"4"}]})');
reject('orphan plan','sdCanonical({...s,departments:[]})');
reject('completed exceeds plan','sdCanonical({...s,plans:[{...p1,completed:5}]})');
check('quality counts',()=>run('sdQuality(s).nonstandard===1&&sdQuality(s).unreviewed===1&&sdQuality(s).totals.completed===2'));
check('similar names warning only',()=>run('sdQuality({...s,departments:[d1,d3]}).similarNames===1&&sdQuality({...s,departments:[d1,d3]}).noPlans===1'));
check('empty quality not zero percentage',()=>run('sdQuality(smEmpty()).totals.rate===null'));
check('normalization explicit preserves counts and IDs',()=>run('sdNormalize(s).changes===1&&sdNormalize(s).next.plans[0].topic==="AI tạo sinh"&&sdNormalize(s).next.plans[0].id===p1.id&&sdNormalize(s).next.plans[0].completed===2&&s.plans[0].topic==="AI  tạo sinh"'));
check('normalization NFC',()=>run('sdClean("Toa\\u0301n")==="Toán"'));
check('merge new rows',()=>run('sdMerge(s,inc).added.departments===1&&sdMerge(s,inc).added.plans===1&&sdMerge(s,inc).next.plans.length===2&&s.plans.length===1'));
check('identical rows skip',()=>run('sdMerge(s,s).skipped.plans===1&&sdMerge(s,s).next.plans.length===1'));
check('field order irrelevant',()=>run('sdMerge(s,{...s,departments:[{name:d1.name,id:d1.id}]}).skipped.departments===1'));
reject('changed same ID','sdMerge(s,{...s,plans:[{...p1,completed:3}]})');
reject('business key conflict','sdMerge(s,{...s,plans:[{...p1,id:"SM-"+"4".repeat(32)}]})');
reject('department name collision','sdMerge(s,{departments:[{...d1,id:d2.id}],plans:[],resources:[]})');
reject('resource key conflict','sdMerge(s,{...s,resources:[{...r1,id:"SM-"+"4".repeat(32)}]})');
reject('cross group ID collision','sdMerge(s,{departments:[{...d2,id:p1.id}],plans:[],resources:[]})');
check('CSV formula neutralization',()=>run(`['=1+1','+1','-2','@A','  =x','\\uFEFF=x'].every(v=>sdCSVCell(v).startsWith("\\\"'"))`));
check('CSV quoting and Unicode',()=>run(`sdCSVCell('Tiếng Việt, "AI"')==='"Tiếng Việt, ""AI"""'&&sdCSV(s).charCodeAt(0)===65279&&sdCSV(s).includes("'=1+1")`));
check('rectangular Excel rows',()=>run('sdRows(s).length===4&&sdRows(s).every(r=>r.length===16)&&sdRows(s)[2][11]===4'));
check('real Excel Blob',()=>run('sxSheet(sdRows(s)).size>1000'));
check('preview read only',()=>{run('smWrite(s);sdHub();sdShow(sdPreviewData(inc,"merge"))');return run('smRead().plans.length===1&&sdEl("sdPreview").value.includes("schemaVersion")')});
check('unapproved apply rejected',()=>run('sdApply();smRead().plans.length===1&&sdEl("sdStatus").textContent.includes("xác nhận")'));
check('modified preview rejected',()=>run('sdEl("sdApprove").checked=true;sdEl("sdPreview").value="tampered";sdApply();smRead().plans.length===1'));
check('stale data rejected',()=>run('sdShow(sdPreviewData(inc,"merge"));sdEl("sdApprove").checked=true;smWrite({...s,plans:[{...p1,completed:3}]});sdApply();smRead().plans[0].completed===3&&smRead().plans.length===1'));
check('approved fresh merge persists',()=>run('sdShow(sdPreviewData(inc,"merge"));sdEl("sdApprove").checked=true;sdApply();smRead().plans.length===2&&smRead().plans[0].completed===3'));
check('leaving discards pending',()=>run('sdShow(sdPreviewData(null,"normalize"));ecoStop();sdPending===null'));
check('export blocked without preview',()=>run('sdHub();sdEl("sdShare").checked=true;sdExport("json");sdEl("sdStatus").textContent.includes("xem trước")'));
check('export stale data blocked',()=>run('sdPrepareExport();sdEl("sdShare").checked=true;smWrite(s);sdExport("json");sdEl("sdStatus").textContent.includes("xem trước")'));
check('export uses preview and one approval',()=>run('var exported=null;clJSON=(name,obj)=>{exported={name,obj}};sdPrepareExport();sdEl("sdShare").checked=true;sdExport("json");exported.obj.schemaVersion===1&&exported.obj.data.plans.length===1&&!sdEl("sdShare").checked'));
check('navigation links',()=>run('smHub();app.innerHTML.includes("sdHub()")&& (siHub(),app.innerHTML.includes("sdHub()"))&&(epData(),app.innerHTML.includes("sdHub()"))'));
check('no new storage key',()=>run('v3Keys.includes(smKey)&&!v3Keys.some(k=>k.includes("SchoolData"))'));
check('QA 14/14',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PWA version and module',()=>html.includes('src="school-data.js"')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("'./school-data.js'")&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
check('approved normalization persists without changing numeric data',()=>run('smWrite(s);sdHub();sdPreviewNormalize();sdEl("sdApprove").checked=true;sdApply();smRead().plans[0].topic==="AI tạo sinh"&&smRead().plans[0].planned===4'));
check('CSV and Excel export produce blobs',()=>run('var blobExports=[];sxDownload=(name,blob)=>blobExports.push({name,blob});sdHub();sdPrepareExport();sdEl("sdShare").checked=true;sdExport("csv");sdEl("sdShare").checked=true;sdExport("xlsx");blobExports.length===2&&blobExports[0].blob.type.includes("text/csv")&&blobExports[1].blob.size>1000'));
check('invalid stored register fails closed',()=>run('localStorage.setItem(smKey,"{}" );sdHub();app.innerHTML.includes("Không đọc được")&&localStorage.getItem(smKey)==="{}"'));
run('smWrite(s)');
// Async stale preview from a file must not reopen after navigation.
run('var resolveFile;var fakeFile={files:[{size:100,text:()=>new Promise(r=>resolveFile=r)}],value:"file"};sdHub()');const promise=run('sdImport(fakeFile)');run('ecoStop();resolveFile(JSON.stringify(sdEnvelope(inc)))');await promise;check('late import discarded',()=>run('sdPending===null'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
