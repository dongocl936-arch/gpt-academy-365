const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}
(async()=>{
const throws=s=>{try{run(s);return false}catch{return true}};
check('three allowlisted candidates',()=>run('localModels.length===3&&localModels.every(m=>localAllowed(m.id))&&!localAllowed("https://unknown.example/model")'));
check('no engine loaded at startup',()=>run('localEngine===null&&!localBusy&&!localHistory.length'));
check('catalog still 44 routes',()=>run('epRoutes.length===49&&epRoute("localAIHub").label.includes("Chat Studio")'));
check('chat renders controls and legacy IDs',()=>run(`localAIHub();['localMode','localQuestion','localScope','localModelChoice','localStopBtn','localDraft'].every(id=>app.innerHTML.includes('id="'+id+'"'))`));
check('invalid mode rejected',()=>throws(`localPrepare('AI','constructor','lesson')`));
check('invalid scope rejected',()=>throws(`localPrepare('AI','study','unknown')`));
check('empty question rejected',()=>throws(`localPrepare(' ','chat','lesson')`));
check('oversized question rejected',()=>throws(`localPrepare('a'.repeat(3001),'chat','lesson')`));
run(`kbWrite([kbMake('DNS riêng','Tin học','paste',[{loc:'Trang 1',text:'DNS phân giải tên miền thành địa chỉ IP.'}],'KB-private')])`);
check('personal scope explicit',()=>run(`var prepared=localPrepare('DNS','study','personal');prepared.sources.length===1&&prepared.sources[0].id.startsWith('KB-private')&&prepared.sources[0].text==='DNS phân giải tên miền thành địa chỉ IP.'`));
check('sources appear in user data not system instructions',()=>run(`!prepared.messages[0].content.includes('KB-private')&&JSON.parse(prepared.messages.at(-1).content).sources[0].id.startsWith('KB-private')`));
check('builtin scope excludes personal',()=>run(`localPrepare('AI','study','lesson').sources.every(s=>s.id.startsWith('GA-'))`));
check('missing evidence fails closed',()=>throws(`localPrepare('zzxxyyqq','study','personal')`));
check('quiz requires evidence',()=>throws(`localPrepare('zzxxyyqq','quiz','personal')`));
check('chat does not retrieve private data',()=>run(`var chat=localPrepare('DNS','chat','personal');chat.sources.length===0&&chat.messages.length===2&&chat.messages[1].content==='DNS'`));
check('source max count',()=>run(`localPrepare('AI','study','both').sources.length<=3`));
run(`localHistory=[{role:'user',mode:'study',content:'PRIVATE QUESTION'},{role:'assistant',mode:'study',content:'PRIVATE SOURCE'},{role:'user',mode:'chat',content:'hello'},{role:'assistant',mode:'chat',content:'world'}]`);
check('history disabled by default',()=>run(`localPrepare('next','chat','lesson').messages.length===2`));
check('history restricted to same mode',()=>run(`var h=localPrepare('next','chat','lesson',true);h.messages.length===4&&!JSON.stringify(h.messages).includes('PRIVATE')`));
check('grounded mode ignores history',()=>run(`localPrepare('DNS','study','personal',true).messages.length===2`));
check('citation checks',()=>run(`localCitation('[S2]',prepared.sources).includes('không hợp lệ')&&localCitation('[S1]',prepared.sources).includes('hợp lệ về hình thức')&&localCitation('không có',prepared.sources).includes('Chưa có')`));
await run('localProbe()');check('no GPU fallback',()=>run(`localNotice.includes('Không có adapter')&&!localBusy`));
await run('localLoad()');check('no GPU prevents download',()=>run('localEngine===null&&!localBusy'));
run(`localClear();localEl('localQuestion').value='AI là gì?';localEl('localMode').value='chat';localEl('localScope').value='lesson';localEl('localUseHistory').checked=false;var optionsSeen=null;localEngine={chat:{completions:{create:async opts=>{optionsSeen=opts;return (async function*(){yield {choices:[{delta:{content:'Xin '}}]};yield {choices:[{delta:{content:'chào'}}]};})()}}},unload:async()=>{}};localActiveModel=localModel`);
await run('localAsk()');check('stream request and concatenation',()=>run(`optionsSeen.stream===true&&optionsSeen.max_tokens===350&&localHistory.at(-1).content==='Xin chào'&&!localBusy`));
check('history not persisted',()=>run(`!v3Keys.some(k=>k.includes('localHistory'))`));
run(`var stopped=0;localEngine.interruptGenerate=()=>stopped++;localEngine.chat.completions.create=async()=> (async function*(){yield {choices:[{delta:{content:'partial'}}]};localCancel();yield {choices:[{delta:{content:'late'}}]};})();var oldLen=localHistory.length`);
await run('localAsk()');check('cancel requests interruption and does not save partial',()=>run(`stopped===1&&localHistory.length===oldLen&&!localBusy&&!localRun`));
run(`localEngine.chat.completions.create=async()=>{throw Error('simulated GPU error')}`);await run('localAsk()');check('stream error releases busy lock',()=>run(`!localBusy&&!localRun&&localNotice.includes('simulated GPU error')&&localHistory.length===oldLen`));
run(`localBusy=true;localClear()`);check('busy prevents clear',()=>run('localHistory.length===oldLen'));run('localBusy=false');
run(`localClear()`);check('clear removes context',()=>run('!localHistory.length&&localEl("localChat").textContent===""'));
await run('localRelease()');check('unload clears model and lock',()=>run('localEngine===null&&!localActiveModel&&!localBusy'));
check('integrated checks pass',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('version shell intact',()=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'")&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0'));
results.forEach((t,i)=>console.log(`${i+1}. PASS ${t}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
