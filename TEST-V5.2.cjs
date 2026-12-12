const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
vm.runInContext(fs.readFileSync(path.join(dir,'slides-template.js'),'utf8'),context,{filename:'slides-template.js'});
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}

run(`var src=csPaste('Mạng máy tính','Giao thức TCP hỗ trợ truyền dữ liệu đáng tin cậy.\\nDNS phân giải tên miền thành địa chỉ IP.\\nHTTPS bảo vệ kết nối khi được cấu hình đúng.');var built=csBuild(src);var item={...src,id:'CS-'+crypto.randomUUID(),date:new Date().toISOString()}`);
check('new tool registered and 39 previous routes retained',()=>run(`epRoutes.length===49&&epRoute('csHub')&&epRoute('spHub')&&epGroups.length===10`));
check('search and workspace navigation',()=>run(`epSearch('flashcard').some(r=>r.fn==='csHub')&&v3Menus.teacher.some(x=>x[1]==='csHub')&&v3Menus.ai.some(x=>x[1]==='csHub')`));
check('valid paste source',()=>run(`csValidSource(src)&&src.parts.length===3`));
check('extract exact source fragments with location',()=>run(`built.facts.length===3&&built.facts.every(f=>src.parts.some(p=>p.loc===f.loc&&p.text.includes(f.text)))`));
check('cloze answer reconstructs original',()=>run(`built.cards.every(c=>!c.cloze||c.cloze.q.replace('[…]',c.cloze.answer)===c.text)`));
check('eight slides without fabricated source',()=>run(`built.slides.length===8&&built.facts.every(f=>built.slides.some(x=>x[1].includes(f.text)))&&built.slides.every(([t,b])=>t.length<=110&&b.length<=420)`));
check('script quotes and cites original',()=>run(`built.facts.every(f=>built.script.includes(f.text)&&built.script.includes('['+f.ref+']'))`));
check('max six unique excerpts',()=>run(`csExtract(csPaste('a',Array.from({length:12},(_,i)=>'Đây là nội dung nguồn khác nhau số '+i+'.').join('\\n'))).length===6&&csExtract(csPaste('a','Một đoạn đủ dài để kiểm tra.\\nMột đoạn đủ dài để kiểm tra.')).length===1`));
check('empty and short source rejected',()=>run(`(()=>{for(const x of ['', 'abc']){try{csBuild(csPaste('a',x));return false}catch{}}return true})()`));
check('limit input 18000 and title length',()=>run(`!csValidSource(csPaste('a','x'.repeat(18001)))&&!csValidSource(csPaste('a'.repeat(111),'Đây là đoạn văn đủ dài.'))`));
check('long unbroken passage rejected not invented',()=>run(`(()=>{try{csBuild(csPaste('a','x'.repeat(351)));return false}catch{return true}})()`));
check('all 60 built-in lessons have valid extractable source',()=>run(`lessons.length===60&&lessons.every(l=>csBuild(csLesson(l.id)).facts.length>0)`));
check('personal source lookup and focus',()=>run(`(()=>{const d=kbMake('Mạng','Tin học','paste',kbParagraphs(src.parts.map(p=>p.text).join('\\n')));kbWrite([d]);return csDoc(d.id).parts.length===3&&csDoc(d.id,'giao thức TCP').parts.length>0})()`));
check('missing source and focus rejected',()=>run(`(()=>{for(const [id,q] of [['bad',''],[kbRead()[0].id,'zzzxxyy']]){try{csDoc(id,q);return false}catch{}}return true})()`));
check('SVG escaped markup, no external resources',()=>run(`(()=>{let s=csPaste('<script>','Dữ liệu có <script>alert(1)</script> và ký tự & khác.');let x=csSvg(s,csBuild(s));return x.includes('&lt;script&gt;')&&!x.includes('<script>')&&!x.includes('href=')&&!x.includes('onload=')})()`));
check('two distinct diagram variants',()=>run(`csSvg(src,built)!==csSvg(src,built,true)&&csSvg(src,built,true).includes('<path')`));
check('wrapping does not lose words',()=>run(`csWrap('abcdefghij',4).join('')==='abcdefghij'&&csWrap('một hai ba bốn',7).join(' ')==='một hai ba bốn'`));
check('text includes provenance',()=>run(`csText(src,built).includes(src.source)&&built.facts.every(f=>csText(src,built).includes(f.loc))`));
check('valid library and rejects duplicate ids',()=>run(`csValid([item])&&!csValid([item,item])&&!csValid([{...item,id:'bad'}])`));
check('library limit',()=>run(`!csValid(Array.from({length:13},()=>({...item,id:'CS-'+crypto.randomUUID()})))`));
check('storage roundtrip',()=>run(`csWrite([item]);csRead()[0].parts[0].text===src.parts[0].text`));
check('invalid library does not delete data',()=>run(`localStorage.setItem(csKey,'bad');try{csRead()}catch{};localStorage.getItem(csKey)==='bad'`));
check('backup validation rejects corrupt library',()=>run(`(()=>{const b={format:'GA365-platform',version:1,data:{[csKey]:JSON.stringify([item])}};if(!v3Validate(b)[csKey])return false;try{v3Validate({...b,data:{[csKey]:'{}'}});return false}catch{return true}})()`));
check('old backup merge retains library',()=>run(`epRestorePlan({}, {[csKey]:JSON.stringify([item])},'merge').target[csKey]===JSON.stringify([item])`));
check('hub and library render',()=>run(`csWrite([item]);csHub();app.innerHTML.includes('Content Studio')&&app.innerHTML.includes('Mạng máy tính')&&app.innerHTML.includes('csDocBox')`));
check('source display and reveal cards',()=>run(`csSession={s:src,b:built};csRender();csEl('csResult').innerHTML.includes('<details>')&&csEl('csResult').innerHTML.includes('Đoạn 1')`));
check('approval required for export/save',()=>run(`csEl('csApprove').checked=false;try{csApproved();false}catch{true}`));
check('approval returns current draft only',()=>run(`csEl('csApprove').checked=true;csApproved().b===built`));
check('speech unsupported fails with useful message',()=>run(`csSpeak();csEl('csAudioStatus').textContent.includes('không hỗ trợ')`));
check('PPTX DOCX XLSX blob construction',()=>run(`ecoPptx(built.slides).size>1000&&sxDoc(csText(src,built)).size>100&&sxSheet([['Câu hỏi','Đáp án'],[built.cards[0].cloze.q,built.cards[0].cloze.answer]]).size>100`));
check('versioned shell contains module',()=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'")&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./content-studio.js'));
check('14 integration checks still pass',()=>run(`epChecks().length===14&&epChecks().every(r=>r.ok)`));
(async()=>{if(process.env.CS_EXPORT_DIR){const dest=process.env.CS_EXPORT_DIR;fs.mkdirSync(dest,{recursive:true});for(const [name,expr] of [['sample.pptx','ecoPptx(built.slides)'],['sample.docx','sxDoc(csText(src,built))'],['sample.xlsx',"sxSheet([['Câu hỏi','Đáp án'],...built.cards.filter(c=>c.cloze).map(c=>[c.cloze.q,c.cloze.answer])])"]]){fs.writeFileSync(path.join(dest,name),Buffer.from(await run(expr).arrayBuffer()));}fs.writeFileSync(path.join(dest,'sample.svg'),run('csSvg(src,built)'));fs.writeFileSync(path.join(dest,'mind.svg'),run('csSvg(src,built,true)'));}results.forEach((s,i)=>console.log(`${i+1}. PASS ${s}`));console.log('TOTAL',results.length)})().catch(e=>{console.error(e);process.exitCode=1});
