const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
const before=JSON.stringify([...mem]);
run(`var today='2026-12-10',p=slDefault(),h=[{id:1,status:'AC',passed:5},{id:2,status:'WA',passed:2},{id:3,status:'AC',passed:1},{id:999,status:'AC',passed:5},{id:4,status:'CE',passed:0},{id:1,status:'WA',passed:0}];p.reviews[1]={stage:0,score:5,last:'2026-12-09',due:today};p.reviews[2]={stage:0,score:2,last:today,due:'2026-12-11'};p.reviews[3]={stage:0,score:5,last:today,due:'2026-12-11'};var e=alEvidence({1:5,2:2,3:1,4:4,5:0,6:8,7:'5'},h,p,today),c={track:'mixed',level:0,minutes:20},days=alPlan(e,c),tasks=days.flatMap(d=>d.tasks);`);
check('60 AI items',()=>run('e.ai.length===60'));
check('180 Python items',()=>run('e.py.length===180'));
check('group totals conserved',()=>run('e.groups.reduce((n,g)=>n+g.total,0)===240&&e.groups.every(g=>g.total===g.new+g.practice+g.passed)'));
check('zero is attempted',()=>run("e.ai[4].state==='practice'&&e.ai[4].score===0"));
check('invalid scores unknown',()=>run("e.ai[5].state==='new'&&e.ai[6].state==='new'"));
check('AC retained after later failed attempt',()=>run("e.py[0].state==='passed'"));
check('invalid AC ignored',()=>run("e.py[2].state==='new'"));
check('failed Python attempt',()=>run("e.py[1].state==='practice'&&e.py[3].state==='practice'"));
check('stale review ignored',()=>run('e.ai[2].due===null'));
check('matching review retained',()=>run('e.ai[0].due===today&&e.ai[1].due===\'2026-12-11\''));
check('seven days',()=>run('days.length===7&&days[6].date===\'2026-12-16\''));
check('due review first',()=>run("days[0].tasks[0].kind==='ai'&&days[0].tasks[0].id===1"));
check('future review not assigned early',()=>run("!days[0].tasks.some(x=>x.kind==='ai'&&x.id===2)"));
check('due tomorrow included',()=>run("days[1].tasks.some(x=>x.kind==='ai'&&x.id===2)"));
check('never repeat',()=>run("new Set(tasks.map(x=>x.kind+':'+x.id)).size===tasks.length"));
check('daily budget',()=>run('days.every(d=>d.minutes<=20&&d.minutes===d.tasks.reduce((n,t)=>n+t.minutes,0))'));
check('passed without review not recommended',()=>run("!tasks.some(x=>x.kind==='ai'&&x.id===4)&&!tasks.some(x=>x.kind==='py'&&x.id===1)"));
check('reasons explain data',()=>run('tasks.every(t=>typeof t.reason===\'string\'&&t.reason.length>0)'));
check('AI-only track',()=>run("alPlan(e,{track:'ai',level:0,minutes:10}).flatMap(d=>d.tasks).every(t=>t.kind==='ai')"));
check('Python-only track',()=>run("alPlan(e,{track:'python',level:0,minutes:20}).flatMap(d=>d.tasks).every(t=>t.kind==='py')"));
check('level filter keeps due review',()=>run("var lev=alPlan(e,{track:'ai',level:3,minutes:20}).flatMap(d=>d.tasks);lev.some(t=>t.id===1)&&lev.every(t=>t.level===3||t.due)"));
check('empty evidence not weakness',()=>run("var empty=alEvidence({},[],null,today);empty.groups.every(g=>g.practice===0&&g.passed===0&&g.new===g.total)"));
check('mixed recommendation uses both tracks',()=>run("new Set(alPlan(empty,c).flatMap(d=>d.tasks).map(t=>t.kind)).size===2"));
check('all passed produces empty plan',()=>run("var full=alEvidence(Object.fromEntries(lessons.map(l=>[l.id,5])),judgeProblems.map(p=>({id:p.id,status:'AC',passed:5})),null,today);alPlan(full,c).every(d=>d.tasks.length===0)"));
check('pure functions no writes',()=>JSON.stringify([...mem])===before);
reject('invalid date',"alEvidence({},[],null,'2026-02-30')");
reject('invalid track',"alPlan(e,{track:'other',level:0,minutes:20})");
reject('insufficient Python time',"alPlan(e,{track:'python',level:0,minutes:10})");
reject('invalid level',"alPlan(e,{track:'ai',level:7,minutes:20})");
check('invalid target ignored',()=>run("alItem('unknown',1)===null&&alItem('ai',0)===undefined&&alItem('py',999)===undefined"));
check('dashboard renders',()=>run("alHub();app.innerHTML.includes('ADAPTIVE AI LEARNING')&&app.innerHTML.includes('Chưa có kết quả')"));
check('entry in existing Smart Learning',()=>run("slHub();app.innerHTML.includes('alHub()')"));
check('session customization',()=>run("alHub();document.getElementById('alTrack').value='ai';document.getElementById('alLevel').value='2';document.getElementById('alMinutes').value='10';alApply();alSession.track==='ai'&&alSession.level===2&&alSession.minutes===10"));
check('invalid config preserves old session',()=>run("document.getElementById('alTrack').value='python';alApply();alSession.track==='ai'&&document.getElementById('alNotice').textContent.length>0"));
check('AI tutor prepares only title, no scores or history',()=>run("var calls=0;localEngine={chat:{completions:{create(){calls++}}}};alTutor(1);calls===0&&document.getElementById('localQuestion').value.includes(lessons[0].title)&&document.getElementById('localScope').value==='lesson'&&!document.getElementById('localUseHistory').checked&&!document.getElementById('amUse').value"));
check('catalog and QA intact',()=>run('epRoutes.length===49&&epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PWA shell',()=>html.includes('src="adaptive-learning.js"')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./adaptive-learning.js')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
