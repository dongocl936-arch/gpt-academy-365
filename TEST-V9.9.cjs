const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('invalid catalog route returns false',()=>run('epOpen("__proto__")===false&&epOpen("unknown")===false'));
check('valid catalog route returns true',()=>run('epOpen("epData")===true'));
check('explicit false result propagates',()=>run('var original99=globalThis.epData;globalThis.epData=()=>false;var r99=epOpen("epData");globalThis.epData=original99;r99===false'));
check('thrown route fails without raw exception text',()=>run('var original99=globalThis.epData;globalThis.epData=()=>{throw Error("PRIVATE99")};var r99=epOpen("epData");globalThis.epData=original99;r99===false&&!app.innerHTML.includes("PRIVATE99")'));
check('smart school catalog failure propagates',()=>run('var o99=globalThis.iaHub;globalThis.iaHub=()=>false;var r99=ssOpen("assessment");globalThis.iaHub=o99;r99===false'));
check('smart school subtool false propagates',()=>run('var o99=globalThis.alHub;globalThis.alHub=()=>false;var r99=ssOpen("learning");globalThis.alHub=o99;r99===false'));
check('smart school catches cleanup exception',()=>run('var o99=ecoStop;ecoStop=()=>{throw Error("PRIVATE99")};var r99=ssOpen("learning");ecoStop=o99;r99===false&&!app.innerHTML.includes("PRIVATE99")'));
check('deployment catalog failure propagates',()=>run('var o99=globalThis.epData;globalThis.epData=()=>false;var r99=dr98Open("backup");globalThis.epData=o99;r99===false'));
check('deployment subtool false propagates',()=>run('var o99=globalThis.qa97Hub;globalThis.qa97Hub=()=>false;var r99=dr98Open("content");globalThis.qa97Hub=o99;r99===false'));
check('QA preview invalidated on leaving',()=>run('qa97Hub();var a99=!!qa97Preview;ecoStop();a99&&qa97Preview===null'));
check('deployment preview invalidated on leaving',()=>run('dr98Hub();var a99=!!dr98Preview;ecoStop();a99&&dr98Preview===null'));
check('QA export blocked after leaving even if checkbox remains checked in mock',()=>run('qa97Hub();document.getElementById("qa97Approve").checked=true;ecoStop();!qa97Export()'));
check('deployment export blocked after leaving even if checkbox remains checked in mock',()=>run('dr98Hub();document.getElementById("dr98Approve").checked=true;ecoStop();!dr98Export()'));
check('leaving does not clear deployment checklist',()=>run('dr98Set("lab","pass");dr98Hub();ecoStop();dr98Snapshot().pass===1'));
check('cleanup invalidation does not write storage',()=>{const before=JSON.stringify([...mem]);run('qa97Hub();dr98Hub();ecoStop()');return before===JSON.stringify([...mem])});
check('current guide and report links',()=>run('ecoHelp();app.innerHTML.includes("GUIDE-V10.0.txt")&&app.innerHTML.includes("TEST-V10.0.txt")'));
check('catalog invariants',()=>run('epRoutes.length===49&&epGroups.length===10&&epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('current manifest and cache version',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'"));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
