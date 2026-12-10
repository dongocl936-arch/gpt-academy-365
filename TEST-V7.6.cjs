const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
vm.runInContext(fs.readFileSync(path.join(dir,'slides-template.js'),'utf8'),context,{filename:'slides-template.js'});
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
(async()=>{
const before=JSON.stringify([...mem]);
run(`var input={topic:'Trí tuệ nhân tạo',goal:'Giải thích AI',grade:12,minutes:45,scope:'lesson',allowPersonal:false};var result=maRun(input)`);
check('four unique roles',()=>run('maRoles.length===4&&new Set(maRoles).size===4'));
check('four section draft',()=>run('maRoles.every(k=>result.text.includes(maLabels[k].toUpperCase()))'));
check('valid source count',()=>run('result.research.refs.length>=1&&result.research.refs.length<=3'));
check('source matches exact retrieval',()=>run(`result.research.refs.every((x,i)=>x.text===irSearch(input.topic,'lesson','hybrid',3)[i].body)`));
check('facts grounded',()=>run('result.teaching.facts.every(f=>result.research.source.parts.some(p=>p.loc===f.loc&&p.text.includes(f.text)))'));
check('eight slides',()=>run('result.teaching.slides.length===8'));
check('minutes preserved',()=>run('result.teaching.activities.reduce((n,a)=>n+a.minutes,0)===45'));
check('minimum duration',()=>run('maRun({...input,minutes:15}).teaching.activities.every(a=>a.minutes>0)'));
check('maximum duration',()=>run('maRun({...input,minutes:180}).review.ok'));
check('assessment bounded',()=>run('result.assessment.length>0&&result.assessment.length<=6'));
check('answer exact',()=>run('result.assessment.every(q=>q.quote.includes(q.answer))'));
check('review checks',()=>run('result.review.ok&&result.review.checks.length===4'));
check('bad answer detected',()=>run(`!maReview(input,result.research,result.teaching,[{...result.assessment[0],answer:'FAKE'}]).ok`));
check('bad timing detected',()=>run(`!maReview(input,result.research,{...result.teaching,activities:[{minutes:2}]},result.assessment).ok`));
check('bad source detected',()=>run(`!maReview(input,result.research,{...result.teaching,facts:[{text:'FAKE',loc:'none'}]},[]).ok`));
check('missing goal warning',()=>run(`maRun({...input,goal:''}).review.warnings.some(x=>x.includes('mục tiêu'))`));
reject('invalid scope',`maRun({...input,scope:'both'})`);
reject('personal consent required',`maRun({...input,scope:'personal'})`);
reject('unknown tool property',`maRun({...input,tool:'anything'})`);
reject('bad grade',`maRun({...input,grade:9})`);
reject('bad duration',`maRun({...input,minutes:181})`);
reject('empty topic',`maRun({...input,topic:''})`);
check('no persistent writes',()=>JSON.stringify([...mem])===before);
run(`kbWrite([kbMake('Thí nghiệm Zeta','demo','paste',[{loc:'Đoạn 1',text:'Thí nghiệm Zeta dùng dữ liệu giả lập để minh họa cách kiểm chứng kết quả.'}],'KB-zeta')]);var personal=maRun({...input,topic:'Thí nghiệm Zeta',scope:'personal',allowPersonal:true});`);
check('explicit personal scope reads synthetic document',()=>run(`personal.research.refs.every(x=>x.title==='Thí nghiệm Zeta')&&personal.research.source.source.includes('cá nhân')`));
check('builtin scope excludes personal document',()=>run(`maRun(input).research.refs.every(x=>x.title!=='Thí nghiệm Zeta')`));
run(`localStorage.removeItem(kbKey)`);
const doc=run('sxDoc(result.text)'),ppt=run('ecoPptx(result.teaching.slides)');check('actual export blobs',()=>doc instanceof Blob&&ppt instanceof Blob&&doc.size>1000&&ppt.size>1000);

check('payload excludes full raw source and history',()=>run(`var payload=maReviewPayload(result);payload.length<=9000&&!Object.hasOwn(JSON.parse(payload),'research')&&!Object.hasOwn(JSON.parse(payload),'history')`));
run(`maHub();maEl('maTopic').value=input.topic;maEl('maGoal').value=input.goal;maEl('maGrade').value='12';maEl('maMinutes').value='45';maEl('maScope').value='lesson';maEl('maPersonal').checked=false;maExecute();var downloads=0;sxDownload=()=>downloads++;`);
check('UI renders four agents',()=>run(`app.innerHTML.includes('Multi-Agent System')&&maDraft.review.ok`));
run(`maExport('word')`);check('unapproved export blocked',()=>run('downloads===0'));
run(`maEl('maApprove').checked=true;maExport('word');maExport('slides')`);check('approved exports',()=>run('downloads===2'));
run(`maEl('maTopic').value='other';maExport('word')`);check('stale input blocks export',()=>run('downloads===2'));
run(`maEl('maTopic').value=input.topic;maExecute();var calls=0,opts;localEngine={chat:{completions:{create:async o=>{calls++;opts=o;return (async function*(){yield {choices:[{delta:{content:'Góp ý thử nghiệm'}}]}})()}}},interruptGenerate(){}};confirm=()=>false;`);
await run('maReviewAI()');check('declined AI call',()=>run('calls===0'));
run(`confirm=()=>true;maEl('maApprove').checked=true;`);await run('maReviewAI()');check('AI preview only two messages',()=>run(`calls===1&&opts.messages.length===2&&opts.messages[1].content===maReviewPayload(maDraft)`));
check('AI review not auto-approved',()=>run(`maAI==='Góp ý thử nghiệm'&&!maEl('maApprove').checked&&!localBusy`));
check('draft unchanged by AI',()=>run('maDraft.text===maEl("maOut").value'));
run(`maEl('maApprove').checked=true;maEl('maAIOut').value='changed';maExport('word')`);check('tampered review blocks export',()=>run('downloads===2'));
run(`maReset();`);check('reset clears draft and AI',()=>run(`!maDraft&&maAI===''&&maEl('maOut').value===''`));
run(`maExecute();localEngine.chat.completions.create=async()=> (async function*(){maStop();yield {choices:[{delta:{content:'Late'}}]}})()`);await run('maReviewAI()');check('cancel discards partial output',()=>run(`maAI===''&&!localBusy`));
run(`maExecute();localEngine.chat.completions.create=async()=> (async function*(){ecoStop();yield {choices:[{delta:{content:'Late'}}]}})()`);await run('maReviewAI()');check('navigation discards draft and late output',()=>run(`!maDraft&&maAI===''&&!localBusy`));
check('catalog and existing QA',()=>run(`epRoutes.length===49&&epChecks().length===14&&epChecks().every(x=>x.ok)`));
check('entry visible',()=>run(`auHub();app.innerHTML.includes('maHub()')`));
check('PWA and script',()=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./multi-agent.js')&&html.includes('src="multi-agent.js"')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
