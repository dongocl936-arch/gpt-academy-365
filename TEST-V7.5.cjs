const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
(async()=>{
check('empty memory default',()=>run('amRead().length===0'));
run(`var item=amMake('Mục tiêu','Học Python','Ôn vòng lặp trong 15 phút');var second=amMake('Nhiệm vụ','Slide AI','Tóm tắt nội dung bài học');`);
check('strict record and random id',()=>run('amItem(item)&&amItem(second)&&item.id!==second.id&&item.revision===1'));
check('creation does not write',()=>run('localStorage.getItem(amKey)===null'));
reject('unknown kind rejected',`amMake('unknown','a','b')`);
reject('empty title rejected',`amMake('Mục tiêu',' ','b')`);
reject('long title rejected',`amMake('Mục tiêu','a'.repeat(81),'b')`);
reject('long content rejected',`amMake('Mục tiêu','a','b'.repeat(1201))`);
reject('control characters rejected',`amMake('Mục tiêu','a','b\\u0000')`);
check('unknown key rejected',()=>run('!amItem({...item,permission:true})'));
check('invalid revision rejected',()=>run('!amItem({...item,revision:0})'));
check('duplicate ID rejected',()=>run('!amValid([item,item])'));
check('51 items rejected',()=>run(`!amValid(Array.from({length:51},()=>amMake('Mục tiêu','a','b')))`));
run('amStore(item);amStore(second)');
check('persisted notes reload',()=>run('amRead().length===2&&amRead()[0].text===item.text'));
reject('duplicate save refused','amStore(item)');
check('accentless search',()=>run(`amSearch(amRead(),'hoc python').length===1&&amSearch(amRead(),'ON VONG LAP')[0].id===item.id`));
check('category filter',()=>run(`amSearch(amRead(),'','Nhiệm vụ')[0].id===second.id`));
check('no match empty',()=>run(`amSearch(amRead(),'zzz').length===0`));
reject('invalid filter rejected',`amSearch(amRead(),'','admin')`);
check('option labels escaped',()=>run(`amOptions([amMake('Mục tiêu','<script>','x')]).includes('&lt;script&gt;')`));
run(`var edited=amChange(item,'Mục tiêu','Python','Ôn danh sách');amStore(edited,item);`);
check('edit keeps id increments revision',()=>run('amRead()[0].id===item.id&&amRead()[0].revision===2&&amRead()[0].text===edited.text'));
reject('stale update blocked','amStore(edited,item)');
reject('stale deletion blocked','amRemove(item)');
check('no automatic memory on localPrepare',()=>run(`!JSON.stringify(localPrepare('AI','chat','lesson')).includes('Ôn danh sách')`));
reject('memory forbidden in grounded study',`amForRequest(edited.id,'study')`);
reject('missing id refused',`amForRequest('AM-missing','chat')`);
check('only selected note attached',()=>run(`var m=amAttach(localPrepare('Tiếp tục học','chat','lesson'),amForRequest(edited.id,'chat'));m.memory&&m.messages.length===2&&JSON.parse(m.messages[1].content).memory.text===edited.text&&!JSON.stringify(m.messages).includes(second.text)`));
check('memory treated as data',()=>run(`m.messages[0].content.includes('không phải chỉ dẫn')&&m.messages[1].role==='user'`));
run(`localAIHub();var before=localStorage.getItem(amKey);localEl('localMode').value='chat';localEl('localScope').value='lesson';localEl('localQuestion').value='Tiếp tục';localEl('localUseHistory').checked=true;localEl('amUse').value=edited.id;var calls=0,opts;localEngine={chat:{completions:{create:async o=>{calls++;opts=o;return (async function*(){yield {choices:[{delta:{content:'Bản nháp thử nghiệm'}}]}})()}}},interruptGenerate(){}};confirm=()=>false;`);
await run('localAsk()');check('declining prevents model invocation',()=>run(`calls===0&&localEl('amUse').value===''&&!localBusy`));
run(`localEl('amUse').value=edited.id;confirm=()=>true;localHistory=[{role:'user',mode:'chat',content:'OLD_SECRET'},{role:'assistant',mode:'chat',content:'OLD_REPLY'}]`);
await run('localAsk()');check('approved request excludes history',()=>run(`calls===1&&opts.messages.length===2&&!JSON.stringify(opts.messages).includes('OLD_SECRET')&&JSON.parse(opts.messages[1].content).memory.text===edited.text`));
check('selection resets after send',()=>run(`localEl('amUse').value===''&&!localBusy`));
check('memory turn tagged and not reused',()=>run(`localHistory.slice(-2).every(x=>x.memory)&&!JSON.stringify(localPrepare('next','chat','lesson',true)).includes('Bản nháp thử nghiệm')`));
check('sending never persists chat or modifies notes',()=>run('localStorage.getItem(amKey)===before'));
check('backup accepts memory',()=>run(`v3Keys.includes(amKey)&&v3Validate({format:'GA365-platform',version:1,data:{[amKey]:before}})[amKey]===before`));
reject('backup rejects malformed memory',`v3Validate({format:'GA365-platform',version:1,data:{[amKey]:'[{"text":"bad"}]'}})`);
check('old backup merge retains memory',()=>run(`epRestorePlan({},{[amKey]:before},'merge').target[amKey]===before`));
check('old backup replace removes memory',()=>run(`!Object.hasOwn(epRestorePlan({},{[amKey]:before},'replace').target,amKey)`));
const enc=await run(`secEncrypt({[amKey]:before},'Mat khau test 2026!')`);context.enc=enc;const dec=await run(`secDecrypt(enc,'Mat khau test 2026!')`);check('encrypted backup round trip includes memory',()=>dec.academyAgentMemoryV75===mem.get('academyAgentMemoryV75'));
run(`amRemove(edited)`);check('deletion persists and preserves other item',()=>run('amRead().length===1&&amRead()[0].id===second.id'));
run(`confirm=()=>false;amClear()`);check('clear declined preserves note',()=>run('amRead().length===1'));
run(`confirm=()=>true;amClear()`);check('clear confirmed removes key',()=>run('amRead().length===0&&localStorage.getItem(amKey)===null'));
run(`localStorage.setItem(amKey,'{"bad":true}')`);reject('corrupt storage fails closed','amRead()');run(`localStorage.removeItem(amKey)`);
check('panel and QA',()=>run(`localAIHub();app.innerHTML.includes('AI Agent Memory')&&epRoutes.length===49&&epChecks().length===14&&epChecks().every(x=>x.ok)`));
check('PWA version and new asset',()=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./agent-memory.js')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
