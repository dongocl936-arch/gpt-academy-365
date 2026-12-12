const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('16 checks across six groups',()=>run('var base97=qa97Audit();base97.length===16&&new Set(base97.map(r=>r.group)).size===6&&qa97Summary(base97).pass===16'));
check('normalized duplicate choices rejected',()=>run('!qa97Options([" A ","a"])&&!qa97Options(["a","  "])&&qa97Options(["a","b"])'));
check('invalid answer rejected',()=>run('qa97LessonQuestion(lessons[0].quiz[0])&&!qa97LessonQuestion(["q",["a","b"],2,"x"])'));
check('explanation required',()=>run('!qa97LessonQuestion(["q",["a","b"],0," "])'));
check('fixed choices duplicate rejected',()=>run('!qa97FixedQuestion(["q","a","a","b"])&&qa97FixedQuestion(["q","a","b","c"])'));
check('bank invalid answer rejected',()=>run('!qa97BankQuestion(null)&&!qa97BankQuestion({...v31Bank()[0],answer:5})'));
check('empty input output allowed',()=>run('qa97Case({input:"",expected:""})&&!qa97Case({input:1,expected:""})'));
check('duplicate coding input rejected',()=>run('!qa97Problem({...judgeProblems[0],cases:Array(5).fill(judgeProblems[0].cases[0])})'));
check('document requires type and body',()=>run('qa97Doc(ragBuild(false).docs[0])&&!qa97Doc({type:"unknown",id:1,title:"A",body:"B"})&&!qa97Doc({type:"lesson",id:1,title:"A",body:" "})'));
check('missing lesson detected',()=>run('var x97=lessons.pop();var r97=qa97Audit();lessons.push(x97);r97[0].state==="issue"&&r97[0].count===1'));
check('broken answer detected',()=>run('var q97=lessons[0].quiz[0],a97=q97[2];q97[2]=99;var r97=qa97Audit();q97[2]=a97;r97[3].state==="issue"&&r97[3].count===1'));
check('duplicate question flagged for review',()=>run('var q97=lessons[0].quiz[1],a97=q97[0];q97[0]=lessons[0].quiz[0][0];var r97=qa97Audit();q97[0]=a97;r97[7].state==="review"&&r97[7].count===1'));
check('malformed coding test detected',()=>run('var t97=judgeProblems[0].cases[0],a97=t97.expected;t97.expected=null;var r97=qa97Audit();t97.expected=a97;r97[8].state==="issue"&&r97[9].state==="issue"'));
check('corrupt storage counted without content',()=>run('localStorage.setItem(wfKey,"PRIVATE_QA97_DATA");var r97=qa97Audit();var report97=qa97Report(r97);localStorage.removeItem(wfKey);r97[15].state==="issue"&&!report97.includes("PRIVATE_QA97_DATA")'));
check('empty storage not issue',()=>run('qa97Audit()[15].state==="pass"'));
check('read-only audit',()=>{const old=JSON.stringify([...mem]);run('qa97Audit();qa97Hub()');return old===JSON.stringify([...mem])});
check('unavailable check redacts exception',()=>run('var old97=v31Bank;v31Bank=()=>{throw Error("PRIVATE_QA97_EXCEPTION")};var r97=qa97Audit();v31Bank=old97;r97[5].state==="unavailable"&&r97[6].state==="unavailable"&&!qa97Report(r97).includes("PRIVATE_QA97_EXCEPTION")'));
check('summary counts distinct states',()=>run('JSON.stringify(qa97Summary([{state:"issue"},{state:"review"},{state:"unavailable"},{state:"pass"}]))===JSON.stringify({pass:1,issue:1,review:1,unavailable:1})'));
check('report limits validation',()=>run('qa97Report(qa97Audit()).includes("không xác nhận độ đúng chuyên môn")&&qa97Report(qa97Audit()).includes("Không chạy lời giải Python")'));
check('dashboard and health links',()=>run('uxStartPanel().includes("qa97Hub()")&&(epHealth(),app.innerHTML.includes("qa97Hub()"))'));
check('audit approval and count',()=>run('qa97Hub()&&app.innerHTML.includes("qa97Approve")&&app.innerHTML.includes("Đạt cấu trúc: 16")'));
check('unapproved export blocked',()=>run('qa97Hub();document.getElementById("qa97Approve").checked=false;!qa97Export()'));
check('changed summary blocks export',()=>run('qa97Hub();document.getElementById("qa97Approve").checked=true;localStorage.setItem(wfKey,"bad");var r97=qa97Export();localStorage.removeItem(wfKey);!r97'));
check('approved TXT export',()=>run('var dl97=[],orig97=sxDownload;sxDownload=(name,blob)=>dl97.push([name,blob]);qa97Hub();document.getElementById("qa97Approve").checked=true;var ok97=qa97Export();sxDownload=orig97;ok97&&dl97.length===1&&dl97[0][0]==="GA365-V9.7-chat-luong.txt"&&dl97[0][1].size>100'));
check('14 integration checks',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('release shell assets',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8'),a=[...s.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return a.length===84&&new Set(a).size===84&&a.every(x=>fs.existsSync(path.join(dir,x)))&&a.includes('quality-assurance.js')&&s.includes("prefix+'10.2-brand'")&&html.includes('src="quality-assurance.js"')});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
