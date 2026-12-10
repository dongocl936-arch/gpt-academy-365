const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
(async()=>{
check('all five routes are valid and frozen',()=>run('Object.keys(apRoutes).length===5&&Object.isFrozen(apRoutes)&&Object.values(apRoutes).every(x=>Object.isFrozen(x)&&auStepsValid(x))'));
for(const id of ['lesson','content','both','contentfirst','school'])check('accept route '+id,()=>run(`apParse('${JSON.stringify({route:id})}')==='${id}'`));
for(const bad of ['{"route":"eval"}','{"route":"__proto__"}','{"route":"constructor"}','{"route":"school","allowSchool":true}','{"route":["school","report"]}','{"route":"both","steps":["eval"]}','```json\n{"route":"both"}\n```','{"route":"unsupported"}','null','[]','x'.repeat(301)])check('reject '+bad.slice(0,60),()=>{assert.throws(()=>run(`apParse(${JSON.stringify(bad)})`));return true});
check('free Vietnamese route',()=>run(`apFree('Soạn bài và học liệu')==='both'&&apFree('Tạo PowerPoint')==='content'&&apFree('Lập kế hoạch bài dạy')==='lesson'&&apFree('Báo cáo chuyên môn')==='school'`));
check('free ambiguous request fails closed',()=>{assert.throws(()=>run(`apFree('Báo cáo chuyên môn và soạn bài')`));return true});
check('free unsupported fails closed',()=>{assert.throws(()=>run(`apFree('Xin chào')`));return true});
check('request limits',()=>{assert.throws(()=>run(`apRequest('x'.repeat(1501))`));assert.throws(()=>run(`apRequest('')`));return true});
run(`auHub();apEl('apRequest').value='Soạn bài và học liệu';apEl('auSteps').value='school,report';apEl('auPersonal').checked=false;apEl('auSchool').checked=false;var storageBefore=JSON.stringify(v3Keys.map(k=>localStorage.getItem(k)));apSuggestFree();`);
check('panel exists and route not applied automatically',()=>run(`app.innerHTML.includes('AI Agent Intelligence')&&apDraft.route==='both'&&apEl('auSteps').value==='school,report'`));
check('apply blocked without review',()=>run(`apApply();apEl('auSteps').value==='school,report'`));
check('approved application changes only route',()=>run(`apEl('apApprove').checked=true;apApply();apEl('auSteps').value==='source,plan,content,report'&&!apEl('auPersonal').checked&&!apEl('auSchool').checked&&!auLast&&!apEl('apApprove').checked`));
check('no persistent writes during suggestion or apply',()=>run(`storageBefore===JSON.stringify(v3Keys.map(k=>localStorage.getItem(k)))`));
check('stale request blocks apply',()=>run(`apEl('apRequest').value='Báo cáo chuyên môn';apEl('apApprove').checked=true;apApply();apEl('auSteps').value==='source,plan,content,report'`));
check('request edit invalidates approval',()=>run(`apReset();!apDraft&&!apEl('apApprove').checked`));
check('messages include only request and system instructions',()=>run(`var msg=apMessages('Tạo học liệu');msg.length===2&&JSON.parse(msg[1].content).request==='Tạo học liệu'&&Object.keys(JSON.parse(msg[1].content)).length===1`));
await run(`apSuggestAI()`);check('unloaded model fails closed',()=>run(`!apDraft&&apEl('apStatus').textContent.includes('Chưa tải')`));
run(`var called=0,opts;localEngine={chat:{completions:{create:async o=>{called++;opts=o;return (async function*(){yield {choices:[{delta:{content:'{"route":'}}]};yield {choices:[{delta:{content:'"school"}'}}]}})()}}},interruptGenerate(){}};apEl('apRequest').value='Báo cáo chuyên môn';confirm=()=>false;`);
await run('apSuggestAI()');check('declined consent never calls model',()=>run('called===0&&!apDraft'));
run('confirm=()=>true');await run('apSuggestAI()');check('mock streamed JSON proposes school only',()=>run(`called===1&&apDraft.route==='school'&&!localBusy&&!localRun&&opts.max_tokens===60&&opts.messages.length===2&&apEl('auSteps').value==='source,plan,content,report'`));
check('approved school route does not grant consent',()=>run(`apEl('apApprove').checked=true;apApply();apEl('auSteps').value==='school,report'&&!apEl('auSchool').checked`));
check('existing executor refuses school without permission',()=>{assert.throws(()=>run(`auInput({topic:'AI',goal:'',grade:12,minutes:45,scope:'lesson',steps:['school','report'],year:2026,term:1,allowPersonal:false,allowSchool:false})`),/cho phép/);return true});
run(`localEngine.chat.completions.create=async()=> (async function*(){yield {choices:[{delta:{content:'{"route":"eval"}'}}]}})()`);await run('apSuggestAI()');check('invalid model route leaves no proposal',()=>run(`!apDraft&&!localBusy&&apEl('apStatus').textContent.includes('Không có đề xuất')`));
run(`localEngine.chat.completions.create=async()=> (async function*(){apStop();yield {choices:[{delta:{content:'{"route":"school"}'}}]}})()`);await run('apSuggestAI()');check('cancelled generation discarded',()=>run(`!apDraft&&!localBusy&&!localRun`));
run(`localEngine.chat.completions.create=async()=> (async function*(){apReset();yield {choices:[{delta:{content:'{"route":"school"}'}}]}})()`);await run('apSuggestAI()');check('late reply after request edit discarded',()=>run(`!apDraft&&!localBusy&&!localRun`));
run(`localEngine.chat.completions.create=async()=> (async function*(){auHub();yield {choices:[{delta:{content:'{"route":"school"}'}}]}})()`);await run('apSuggestAI()');check('late reply after returning to hub discarded',()=>run(`!apDraft&&!localBusy&&!localRun`));
run(`apSuggestFree();ecoStop()`);check('leaving tool clears task proposal',()=>run('!apDraft'));
check('49 routes and QA',()=>run(`epRoutes.length===49&&epChecks().length===14&&epChecks().every(x=>x.ok)`));
check('PWA contains module',()=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./agent-intelligence.js')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
