const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}

const queries=['AI là gì','retrieval augmented generation','mạng nơ ron','DNS','học máy','prompt injection','quyền riêng tư','lập trình Python','binary search','bản quyền','mô hình ngôn ngữ lớn','kiểm chứng thông tin','AI tạo sinh','SQL','phân cụm','spaced repetition','đệ quy','tìm kiếm theo chiều rộng','zzqxxx','']; const workload=queries.flatMap(q=>['lexical','hybrid'].flatMap(m=>['builtin','lesson','prompt','practice'].map(scope=>[q,m,scope]))); const ranking=()=>workload.map(([q,m,s])=>run(`JSON.stringify(irSearch(${JSON.stringify(q)},${JSON.stringify(s)},${JSON.stringify(m)},6).map(x=>[x.id,x.score]))`));

(async()=>{
check('all 48 tools and 14 QA checks',()=>run(`epRoutes.length===49&&epRoutes.every(r=>typeof globalThis[r.fn]==='function')&&epChecks().length===14&&epChecks().every(x=>x.ok)`));
const t=performance.now();const data=ranking();const elapsed=performance.now()-t;
check('160 builtin query rankings and exact scores match V7.0 baseline',()=>require('crypto').createHash('sha256').update(JSON.stringify(data)).digest('hex')==='0a3ef78770563b7b58ce4b3ee182ab5890403366c1ee3b1bcf7836becd20a906');
const t2=performance.now();const warm=ranking();const elapsed2=performance.now()-t2;
check('repeat searches stable',()=>JSON.stringify(data)===JSON.stringify(warm));
check('builtin preprocessing object reused',()=>run(`var r=irBuiltin()[0];irPrepareRow(r)===irPrepareRow(irBuiltin()[0])`));
check('mutated row body invalidates cached features',()=>run(`var f=irPrepareRow(r),r2={...r,body:r.body+' zzqxxx'};irPrepareRow(r2)!==f&&irPrepareRow(r2).counts.has('zzqxxx')`));
check('personal rows not cached',()=>run(`var pr={kind:'personal',title:'T',body:'Mạng máy tính',original:{}};irPrepareRow(pr)!==irPrepareRow(pr)&&!irBuiltinFeatures.has(pr.original)`));
check('updated personal body searchable immediately',()=>run(`var doc={id:'doc1',title:'Mạng',category:'x',parts:[{loc:'P1',text:'zebraviolet'}]};irSearch('zebraviolet','personal','lexical',6,[doc]).length===1&&irSearch('zebraviolet','personal','lexical',6,[{...doc,parts:[{loc:'P1',text:'yellowmelon'}]}]).length===0`));
check('speech segments preserve all characters and bounds',()=>run(`var text='Một câu tiếng Việt. '.repeat(20)+'😀'.repeat(130);var seg=mmSpeechParts(text);seg.join('')===text&&seg.every(s=>s.length<=220&&!/[\\uD800-\\uDBFF]$/.test(s))`));
check('empty text has no segment',()=>run(`mmSpeechParts('').length===0`));
run(`var voice1={localService:true,lang:'vi-VN',name:'A',voiceURI:'a'},voice2={localService:true,lang:'vi-VN',name:'B',voiceURI:'b'},voiceRemote={localService:false,lang:'vi-VN',name:'C',voiceURI:'c'},voices=[],listeners=new Set(),utterances=[],cancelled=0;globalThis.speechSynthesis={getVoices:()=>voices,addEventListener(n,f){if(n==='voiceschanged')listeners.add(f)},removeEventListener(n,f){listeners.delete(f)},cancel(){cancelled++},speak(u){utterances.push(u)}};globalThis.SpeechSynthesisUtterance=function(t){this.text=t};mmHub(1);mmSetTab('audio')`);
check('empty initial voices shows fallback',()=>run(`mmEl('mmVoice').disabled&&listeners.size===1`));
run(`voices=[voice1,voice2,voiceRemote];for(const f of listeners)f()`);
check('late voice event populates only local Vietnamese voices',()=>run(`!mmEl('mmVoice').disabled&&mmSession.voices.length===2`));
run(`mmEl('mmVoice').value='1';voices=[voice2,voice1,voiceRemote];for(const f of listeners)f()`);
check('voice selection preserved after reordering',()=>run(`mmSession.voices[Number(mmEl('mmVoice').value)]===voice2`));
run(`mmSpeakText('Tiếng Việt. '.repeat(70));var first=utterances.at(-1);first.onend();var second=utterances.at(-1)`);
check('long speech advances sequentially with same selected voice',()=>run(`first!==second&&first.voice===voice2&&second.voice===voice2&&mmEl('mmAudioStatus').textContent.includes('2/')`));
run(`var count=utterances.length;mmStop();second.onend()`);
check('cancel blocks queued speech and stale completion',()=>run(`utterances.length===count&&mmUtterance===null&&mmEl('mmAudioStatus').textContent==='Đã dừng đọc.'`));
run(`mmSpeakText('Tiếng Việt. '.repeat(70));var active=utterances.at(-1);voices=[voiceRemote];active.onend()`);
check('voice removed mid-reading never falls back to remote',()=>run(`mmUtterance===null&&mmEl('mmAudioStatus').textContent.includes('không còn')&&utterances.at(-1)===active`));
run(`mmLeave()`);check('leaving detaches listener and clears transient data',()=>run(`listeners.size===0&&!mmSession&&!mmUtterance`));
run(`var cancelBefore=cancelled;ecoStop()`);check('idle navigation does not cancel global speech unnecessarily',()=>run(`cancelled===cancelBefore`));
run(`var interrupts=0;localRun={cancelled:false,engine:{interruptGenerate(){interrupts++}}};ecoStop()`);check('navigation cancels active chat generation',()=>run(`localRun.cancelled&&interrupts===1`));run(`localRun=null`);
await run(`qaUpdate()`);check('no registration message',()=>run(`document.getElementById('qaNotice').textContent.includes('HTTPS')`));
run(`var updates=0,doneUpdate;qaReg={waiting:null,installing:{},update(){updates++;return new Promise(r=>doneUpdate=r)}};var pending=qaUpdate()`);
await run(`qaUpdate()`);check('duplicate PWA check suppressed',()=>run(`updates===1&&qaUpdating`));run(`doneUpdate()`);await run(`pending`);check('installing status and lock release',()=>run(`!qaUpdating&&document.getElementById('qaNotice').textContent.includes('Đang cài')`));
run(`qaReg={waiting:{},update:async()=>{}}`);await run(`qaUpdate()`);check('pending update asks to save and close',()=>run(`document.getElementById('qaNotice').textContent.includes('Lưu bài')`));
run(`qaReg={update:async()=>{throw Error('network')}}`);await run(`qaUpdate()`);check('update failure releases lock',()=>run(`!qaUpdating&&document.getElementById('qaNotice').textContent.includes('Không kiểm tra')`));
// SW behavior simulated, no browser/actual caching claims.
const handlers={},scope='https://example.test/academy/',writes=[],deletes=[];const c={addAll:async reqs=>writes.push(...reqs),match:async r=>({cached:typeof r==='string'?r:r.url})};const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');vm.runInNewContext(sw,{URL,Request,Set,Promise,self:{registration:{scope},location:{origin:'https://example.test'},addEventListener:(n,f)=>handlers[n]=f},caches:{open:async()=>c,keys:async()=>['ga365:'+scope+':7.2','ga365:'+scope+':10.2-brand','other'],delete:async k=>deletes.push(k)},fetch:async()=>{throw Error('unexpected network')}});
let p;handlers.install({waitUntil:x=>p=x});await p;check('precache only one HTML copy and no forced skipWaiting',()=>writes.filter(r=>r.url===scope+'index.html').length===1&&!writes.some(r=>r.url===scope)&&writes.every(r=>r.cache==='reload'));
handlers.activate({waitUntil:x=>p=x});await p;check('activation removes only previous scoped cache',()=>deletes.length===1&&deletes[0].endsWith(':7.2'));
handlers.fetch({request:{url:scope+'?from=home',mode:'navigate',method:'GET',headers:new Headers()},respondWith:x=>p=x});const navigation=await p;check('root navigation returns cached index',()=>navigation.cached===scope+'index.html');
let intercept=false;handlers.fetch({request:{url:scope+'video-1.mp4',mode:'cors',method:'GET',headers:new Headers({range:'bytes=0-10'})},respondWith:()=>intercept=true});check('range video request bypasses shell',()=>!intercept);
check('version and all shell files present',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0')&&[...sw.matchAll(/'\.\/([^']+)'/g)].every(m=>fs.existsSync(path.join(dir,m[1]))));
results.forEach((x,i)=>console.log(`${i+1}. PASS ${x}`));console.log('TOTAL '+results.length);console.log('Node VM benchmark, 160 query workload, first pass ms '+elapsed.toFixed(1)+', repeat ms '+elapsed2.toFixed(1));
})().catch(e=>{console.error(e);process.exitCode=1});
