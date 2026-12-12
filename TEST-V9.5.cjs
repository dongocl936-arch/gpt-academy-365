const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const saved=()=>run('JSON.stringify(epSnapshot())');
let asked=[];context.confirm=s=>{asked.push(s);return true};
check('49 tools and ten groups',()=>run('epRoutes.length===49&&epGroups.length===10'));
check('integration hub reachable',()=>run('eiHub();app.innerHTML.includes("Năm đường chuyển")&&uxStartPanel().includes("eiHub()")'));
check('invalid lesson rejected',()=>run('!eiLesson(0)&&!eiLesson("1")'));
check('source copy independent of original',()=>run('var z95=csLesson(1),y95=eiSource(z95);y95.parts[0].text="new";z95.parts[0].text!==y95.parts[0].text'));
check('oversized source rejected',()=>{assert.throws(()=>run('eiSource({...csLesson(1),title:"a".repeat(111)})'));return true});
check('cancelled lesson no draft or data change',()=>{const before=saved();context.confirm=()=>false;const a=run('csHub();!eiLesson(1)&&csSession===null');context.confirm=s=>{asked.push(s);return true};return a&&before===saved()});
check('lesson handoff exact source, not autoapproved',()=>{const before=saved();return run('eiLesson(1)&&JSON.stringify(csSession.s)===JSON.stringify(csLesson(1))&&!csEl("csApprove").checked')&&before===saved()});
check('lesson source included in confirmation',()=>asked.at(-1).includes(run('csLesson(1).parts[0].text')));
check('destination content displays transfer controls',()=>run('csEl("csResult").innerHTML.includes("eiContent")'));
check('unapproved content rejected',()=>run('!eiContent("teacher")&&!eiContent("assessment")'));
check('unknown transfer destination rejected',()=>run('csEl("csApprove").checked=true;!eiContent("other")'));
check('cancel content keeps original draft',()=>{context.confirm=()=>false;const a=run('var old95=csSession;!eiContent("teacher")&&csSession===old95');context.confirm=s=>{asked.push(s);return true};return a});
check('approval revoked while confirming rejected',()=>{context.confirm=()=>{run('csEl("csApprove").checked=false');return true};const a=run('csEl("csApprove").checked=true;!eiContent("teacher")');context.confirm=s=>{asked.push(s);return true};return a});
check('teacher copy includes exact derived text, no save',()=>{const before=saved();return run('csEl("csApprove").checked=true;var txt95=csText(csSession.s,csSession.b);eiContent("teacher")&&tsEl("tsOutput").value===txt95&&tsEl("tsStatus").textContent.includes("chưa lưu")')&&before===saved()});
check('cannot use stale content from teacher screen',()=>run('!eiContent("assessment")'));
check('assessment copy preserves quotes and no bank writes',()=>{const before=saved();return run('eiLesson(1);csEl("csApprove").checked=true;var source95=eiSource(csSession.s);eiContent("assessment")&&iaDrafts.length>0&&iaDrafts.every(d=>d.source===source95.source&&source95.parts.some(p=>p.loc===d.loc&&p.text.includes(d.quote)))&&!iaEl("iaDraftApprove").checked')&&before===saved()});
check('assessment requires independent approval',()=>{const before=saved();run('iaSaveDraft()');return saved()===before&&run('iaEl("iaStatus").textContent.includes("xác nhận")')});
check('approved assessment stores only selected question with source',()=>run('iaEl("iaDraftApprove").checked=true;iaDrafts.forEach((d,i)=>iaEl("iaDraft"+i).checked=i===0);iaSaveDraft();exRead().length===1&&exRead()[0].sourceRef.source===source95.source'));
check('edit source clears pending assessment',()=>run('eiLesson(1);csEl("csApprove").checked=true;eiContent("assessment");iaClearDrafts();iaDrafts.length===0&&iaEl("iaDraftResult").innerHTML===""'));
run('var lookup95=(scope="builtin",consent=false)=>{akHub();akEl("akQ").value="RAG";akEl("akScope").value=scope;akEl("akConcept").value="-1";akEl("akConsent").checked=consent;akFind();};lookup95();');
check('RAG handoff available at result',()=>run('akSession.hits.length>0&&akEl("akResults").innerHTML.includes("eiHit(0)")'));
check('RAG invalid index rejected',()=>run('!eiHit(-1)&&!eiHit(100)&&!eiHit("0")'));
check('RAG exact quote and provenance',()=>{const before=saved();return run('var h95=akSession.hits[0];eiHit(0)&&csSession.s.parts[0].text===h95.body&&csSession.s.parts[0].loc===h95.loc&&csSession.s.source.includes(h95.id)&&!csEl("csApprove").checked')&&before===saved()});
check('RAG cannot reuse prior session after switch',()=>run('!eiHit(0)&&akSession===null'));
run(`var personal95=kbMake('Tài liệu mẫu','Kiểm thử','paste',kbParagraphs('RAG truy xuất tài liệu để hỗ trợ tạo sinh. Cần đối chiếu nguồn với nội dung trả lời.'),'KB-demo');kbWrite([personal95]);lookup95('personal',true);`);
check('personal source consent revoked blocks transfer',()=>run('akEl("akConsent").checked=false;!eiHit(0)'));
check('personal deleted after query blocks transfer',()=>run('lookup95("personal",true);kbWrite([]);!eiHit(0)'));
check('personal deletion during approval blocks transfer',()=>{run('kbWrite([personal95]);lookup95("personal",true)');context.confirm=()=>{run('kbWrite([])');return true};const a=run('!eiHit(0)');context.confirm=s=>{asked.push(s);return true};return a});
check('personal accepted transfers exact quote with no educational data write',()=>{run('kbWrite([personal95]);lookup95("personal",true)');const before=saved();return run('var p95=akSession.hits[0];eiHit(0)&&csSession.s.parts[0].text===p95.body')&&before===saved()});
check('personal copy warning displayed',()=>asked.at(-1).includes('sau khi xóa tài liệu gốc'));
check('HTML escaped in imported source',()=>run('var x95=eiSource({title:"<img src=x onerror=alert(1)>",source:"Mẫu",parts:[{loc:"Đoạn 1",text:"Nội dung mẫu đủ dài <script>alert(1)</script>."}]});eiOpenContent(x95);csEl("csResult").innerHTML.includes("&lt;img")&&!csEl("csResult").innerHTML.includes("<script>")'));
run(`tcHub();var t95={topic:'Trí tuệ nhân tạo',goal:'Giải thích khái niệm AI',grade:12,minutes:45,scope:'lesson',allowPersonal:false,method:'inquiry',attempted:null,met:null};for(const [k,v] of Object.entries({tcTopic:t95.topic,tcGoal:t95.goal,tcGrade:'12',tcMinutes:'45',tcScope:'lesson',tcMethod:'inquiry',tcAttempted:'',tcMet:''}))tcEl(k).value=v;tcEl('tcPersonal').checked=false;tcExecute();`);
check('teaching unapproved blocked',()=>run('tcEl("tcApprove").checked=false;!eiTeaching()'));
check('teaching edited draft blocked',()=>run('tcEl("tcApprove").checked=true;tcEl("tcOut").value="edited";!eiTeaching()'));
check('teaching approved exact plan, no save',()=>{const before=saved();return run('tcExecute();tcEl("tcApprove").checked=true;var plan95=tcDraft.text;eiTeaching()&&tsEl("tsOutput").value===plan95')&&before===saved()});
check('QA all fourteen',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PWA asset count and existence',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8'),a=[...s.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return a.length===84&&new Set(a).size===84&&a.every(x=>fs.existsSync(path.join(dir,x)))&&s.includes("prefix+'10.2-brand'")});
check('script referenced and lesson buttons available',()=>html.includes('src="education-integration.js"')&&html.includes('eiLesson(${id})'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
