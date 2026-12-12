const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
(async()=>{
check('route counts unchanged',()=>run('epRoutes.length===49&&epGroups.length===10&&ssLinksValid()'));
check('iPhone detection',()=>run('mxProfile("Mozilla iPhone Safari").device==="ios"&&mxProfile("Mozilla iPhone Safari").safari'));
check('iPad desktop UA',()=>run('mxProfile("Macintosh Safari","MacIntel",5).device==="ios"'));
check('Mac not mislabelled',()=>run('mxProfile("Macintosh Safari","MacIntel",0).device==="other"'));
check('Android detection',()=>run('mxProfile("Android Chrome").device==="android"'));
check('Zalo hint',()=>run('mxProfile("Android Zalo").embedded&&mxGuide(mxProfile("Android Zalo")).includes("tích hợp")'));
check('other embedded browser hint',()=>run('mxProfile("iPhone FBAV Safari").embedded&&!mxProfile("iPhone FBAV Safari").safari'));
check('iOS alternate browser not Safari',()=>run('!mxProfile("iPhone CriOS Safari").safari'));
check('iOS guide',()=>run('mxGuide(mxProfile("iPhone Safari")).includes("Thêm vào màn hình chính")'));
check('Android guide',()=>run('mxGuide(mxProfile("Android Chrome")).includes("Chrome")'));
check('desktop guide',()=>run('mxGuide(mxProfile("Windows")).includes("Edge")'));
check('standalone guide',()=>run('mxGuide({standalone:true}).includes("cửa sổ ứng dụng")'));
check('no API voice fallback',()=>run('!mxVoiceInfo().api&&mxVoiceMessage(mxVoiceInfo()).includes("bằng chữ")'));
check('empty voice list distinguishes pending',()=>run('var voices=[];var speechSynthesis={getVoices:()=>voices,speak(u){globalThis.lastSpoken=u},cancel(){globalThis.cancels=(globalThis.cancels||0)+1}};var SpeechSynthesisUtterance=function(t){this.text=t};mxVoiceInfo().api&&mxVoiceInfo().total===0&&mxVoiceMessage(mxVoiceInfo()).includes("đang tải")'));
check('only local Vietnamese voices',()=>run('voices=[{name:"Remote",lang:"vi-VN",localService:false},{name:"English",lang:"en-US",localService:true}];mxVoiceInfo().total===2&&mxVoiceInfo().local===0&&mxVoiceMessage(mxVoiceInfo()).includes("không chuyển sang giọng trực tuyến")'));
check('local Vietnamese available',()=>run('voices.push({name:"Local",lang:"vi-VN",localService:true});mxVoiceInfo().local===1'));
check('fixed phrase and local voice',()=>run('mxTryVoice()&&lastSpoken.voice.name==="Local"&&lastSpoken.text.startsWith("Xin chào.")&&lastSpoken.lang==="vi-VN"'));
check('stop and stale event ignored',()=>run('var old=lastSpoken;mxStopTest();var msg=document.getElementById("mxStatus").textContent;old.onend();mxSpeech===null&&document.getElementById("mxStatus").textContent===msg&&cancels>0'));
check('end requires audible confirmation',()=>run('mxTryVoice();lastSpoken.onend();mxSpeech===null&&document.getElementById("mxStatus").textContent.includes("thực sự nghe")'));
check('voice error handled',()=>run('mxTryVoice();lastSpoken.onerror();mxSpeech===null&&document.getElementById("mxStatus").textContent.includes("Không đọc được")'));
check('no remote fallback',()=>run('voices=voices.slice(0,2);!mxTryVoice()&&mxSpeech===null'));
check('navigation cancels sample',()=>run('voices.push({name:"Local",lang:"vi-VN",localService:true});mxTryVoice();epHub();mxSpeech===null'));
check('menu aria state',()=>run('mxSetMenu(true)&&document.getElementById("mxSidebar").attrs["data-open"]==="true"&&document.getElementById("mxMenu").attrs["aria-expanded"]==="true"'));
check('menu toggle',()=>run('mxToggle();!mxMenu&&document.getElementById("mxMenu").attrs["aria-expanded"]==="false"'));
check('search focuses actual field',()=>run('mxSearch();document.getElementById("uiGlobalQuery").focused&&document.getElementById("uiGlobalQuery").scrolled'));
check('diagnostics no local storage writes',()=>{let before=JSON.stringify([...mem]);run('mxSnapshot()');return before===JSON.stringify([...mem])});
check('snapshot no raw UA',()=>run('!Object.hasOwn(mxSnapshot(),"userAgent")'));
check('offline report',()=>run('navigator.onLine=false;!mxSnapshot().online'));
check('PWA controller distinct from support',()=>run('navigator.serviceWorker={};mxSnapshot().sw&&!mxSnapshot().controlled'));
check('standalone detected',()=>run('navigator.standalone=true;mxStandalone()'));
check('install unavailable by default',()=>run('!mxSnapshot().install'));
run('var promptCalls=0;mxPrompt={prompt:async()=>{promptCalls++},userChoice:Promise.resolve({outcome:"accepted"})}');
assert(await run('mxInstall()'));assert(await run('mxInstall()')===false);assert(run('promptCalls===1&&!mxInstalling&&!mxPrompt'));results.push('install request once, accepted');
run('mxPrompt={prompt:async()=>{},userChoice:Promise.resolve({outcome:"dismissed"})}');assert(await run('mxInstall()')===false);results.push('dismiss install without claiming success');
run('mxPrompt={prompt:async()=>{throw Error("no")},userChoice:Promise.resolve({outcome:"accepted"})}');assert(await run('mxInstall()')===false);assert(run('!mxInstalling'));results.push('install failure releases lock');
check('mobile route renders',()=>run('epMobile();app.innerHTML.includes("Trải nghiệm và chẩn đoán thiết bị")&&app.innerHTML.includes("không đồng bộ dữ liệu")&&app.innerHTML.includes("có thể cần mạng")'));
check('diagnostics update renders counts',()=>run('mxRefresh();document.getElementById("mxDiagnostics").innerHTML.includes("1 giọng tiếng Việt")'));
check('no microphone or media recording',()=>!fs.readFileSync(path.join(dir,'mobile-experience.js'),'utf8').includes('getUserMedia'));
check('viewport preserves zoom and safe areas',()=>html.includes('viewport-fit=cover')&&!/user-scalable=no|maximum-scale=1/.test(html));
check('mobile toolbar connected and labelled',()=>html.includes('aria-controls="mxSidebar"')&&html.includes('data-open="false"')&&html.includes('onclick="sfHome()"'));
check('mobile stylesheet responsive',()=>{let s=fs.readFileSync(path.join(dir,'mobile-experience.css'),'utf8');return s.includes('@media(max-width:850px)')&&s.includes('@media(max-width:350px)')&&s.includes('min-height:44px')&&s.includes('safe-area-inset-bottom')});
check('PWA assets and version',()=>{let s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return s.includes("prefix+'10.2-brand'")&&s.includes('./mobile-experience.js')&&s.includes('./mobile-experience.css')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0')});
check('apple touch icon included',()=>html.includes('rel="apple-touch-icon" href="icon-192.png"'));
check('event capture and deferred prompt',()=>run('var events={};var window={addEventListener:(n,f)=>events[n]=f,scrollTo(){}};mxInit();var prevented=false;events.beforeinstallprompt({prompt(){},preventDefault(){prevented=true}});prevented&&mxSnapshot().install'));
check('appinstalled clears offer',()=>run('events.appinstalled();!mxPrompt&&!mxSnapshot().install'));
check('escape closes menu and restores focus',()=>run('matchMedia=()=>({matches:true});mxSetMenu(true);events.keydown({key:"Escape"});!mxMenu&&document.getElementById("mxMenu").focused'));
check('pagehide cancels speech',()=>run('mxTryVoice();events.pagehide();mxSpeech===null'));
check('QA remains 14/14',()=>run('delete navigator.serviceWorker;epChecks().length===14&&epChecks().every(x=>x.ok)'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
