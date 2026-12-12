const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('student landing has five routes',()=>run('sfHome();(app.innerHTML.match(/onclick="sfOpen/g)||[]).length===5'));
check('landing excludes admin dashboard',()=>run('!app.innerHTML.includes("Trung tâm phát hành")&&!app.innerHTML.includes("School Management")'));
check('project start visible',()=>run('sfHome();app.innerHTML.includes("Bắt đầu dự án AI")'));
check('100 project lessons',()=>run('project102.length===10&&project102.every(g=>g.lessons.length===10)'));
check('project navigation and marking',()=>run('p102Hub();p102Group(4);p102Lesson(4,0);p102Mark(4,0);p102Done.has("4:0")&&app.innerHTML.includes("Prompt mẫu")'));
check('all routes preserved',()=>run('epRoutes.length===49&&epGroups.length===10'));
check('home closes menu',()=>run('mxSetMenu(true);sfHome();!mxMenu'));
check('invalid route rejected',()=>run('sfOpen("invalid")===false'));
check('full catalog reachable',()=>run('uiRoleHome("all");app.innerHTML.includes("Trung tâm phát hành")'));
results.forEach((n,i)=>console.log(`${i+1}. PASS ${n}`));console.log('TOTAL '+results.length);
