// V9.7: read-only structural audit. No AI, network, telemetry, or user-content export.
function qa97Text(x){return typeof x==='string'&&x.trim().length>0;}
function qa97Norm(x){return typeof x==='string'?x.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase():'';}
function qa97Dup(xs){return xs.length-new Set(xs).size;}
function qa97Options(xs){return Array.isArray(xs)&&xs.length>=2&&xs.every(qa97Text)&&qa97Dup(xs.map(qa97Norm))===0;}
function qa97LessonQuestion(q){return Array.isArray(q)&&q.length===4&&qa97Text(q[0])&&qa97Options(q[1])&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<q[1].length&&qa97Text(q[3]);}
function qa97BankQuestion(q){return !!q&&exValid(q)&&qa97Options(q.options);}
function qa97FixedQuestion(q){return Array.isArray(q)&&q.length===4&&qa97Text(q[0])&&qa97Options(q.slice(1));}
function qa97Case(t){return !!t&&typeof t.input==='string'&&typeof t.expected==='string';}
function qa97Problem(p){return !!p&&Number.isInteger(p.id)&&p.id>0&&[p.group,p.title,p.task].every(qa97Text)&&Array.isArray(p.cases)&&p.cases.length===5&&p.cases.every(qa97Case)&&qa97Dup(p.cases.map(t=>t.input))===0;}
function qa97Doc(d){return !!d&&['lesson','prompt','practice'].includes(d.type)&&(qa97Text(d.id)||Number.isInteger(d.id))&&qa97Text(d.title)&&qa97Text(d.body);}
function qa97Audit(){
 const out=[];
 const add=(group,label,calc,warning=false)=>{try{const n=calc();if(!Number.isInteger(n)||n<0)throw Error();out.push({group,label,state:n?(warning?'review':'issue'):'pass',count:n});}catch{out.push({group,label,state:'unavailable',count:null});}};
 const bad=(a,p)=>a.filter(x=>!p(x)).length;
 const lessonQs=()=>lessons.flatMap(l=>l.quiz);
 const fixedQs=()=>[...entryBank.flat(),...examBank.flat()];
 add('Học liệu','Số lượng bài AI lệch hoặc mã trùng',()=>Math.abs(lessons.length-60)+qa97Dup(lessons.map(l=>l.id)));
 add('Học liệu','Bài thiếu nội dung, mục tiêu hoặc câu hỏi',()=>bad(lessons,l=>Number.isInteger(l.id)&&l.id>0&&qa97Text(l.title)&&qa97Text(l.body)&&Array.isArray(l.detail)&&l.detail.length>0&&l.detail.every(qa97Text)&&Array.isArray(l.prompts)&&l.prompts.length>0&&l.prompts.every(qa97Text)&&Array.isArray(l.quiz)&&l.quiz.length===5));
 add('Học liệu','Bài thực hành thiếu trường hoặc mã trùng',()=>Math.abs(practiceItems.length-210)+qa97Dup(practiceItems.map(p=>p.id))+bad(practiceItems,p=>[p.id,p.title,p.topic,p.role,p.level].every(qa97Text)));
 add('Đánh giá','Câu hỏi AI theo bài sai cấu trúc',()=>Math.abs(lessonQs().length-300)+bad(lessonQs(),qa97LessonQuestion));
 add('Đánh giá','Câu hỏi đầu vào/cấp độ sai cấu trúc',()=>Math.abs(fixedQs().length-42)+bad(fixedQs(),qa97FixedQuestion));
 add('Đánh giá','Câu hỏi Tin học dự thảo sai cấu trúc hoặc mã trùng',()=>{const b=v31Bank();return Math.abs(b.length-300)+bad(b,qa97BankQuestion)+qa97Dup(b.map(q=>q.id));});
 add('Đánh giá','Câu dẫn lặp trong ngân hàng Tin học (không kết luận lỗi)',()=>qa97Dup(v31Bank().map(q=>qa97Norm(q.text))),true);
 add('Đánh giá','Câu dẫn lặp trong 342 câu AI (không kết luận lỗi)',()=>qa97Dup([...lessonQs(),...fixedQs()].map(q=>qa97Norm(q[0]))),true);
 add('Lập trình','Bài lập trình sai cấu trúc, mã trùng hoặc số lượng lệch',()=>Math.abs(judgeProblems.length-180)+qa97Dup(judgeProblems.map(p=>p.id))+bad(judgeProblems,qa97Problem));
 add('Lập trình','Ca kiểm thử sai kiểu hoặc số lượng lệch',()=>Math.abs(judgeProblems.flatMap(p=>p.cases).length-900)+bad(judgeProblems.flatMap(p=>p.cases),qa97Case));
 add('Lập trình','Bài Olympic thiếu lời giải/ý tưởng/độ phức tạp',()=>Math.abs(olympicProblems.length-80)+bad(olympicProblems,p=>[p.solution,p.idea,p.complexity].every(qa97Text)));
 add('Lập trình','Đề Olympic thiếu bài hoặc chuyên đề trùng',()=>{const sets=olympicSets();return Math.abs(sets.length-10)+bad(sets,s=>s.length===3&&new Set(s.map(p=>p.group)).size===3&&s.every(p=>olympicProblems.includes(p)));});
 add('Tri thức','Tài liệu RAG thiếu trường hoặc mã trùng trong loại',()=>{const a=ragBuild(false).docs;return Math.abs(a.length-370)+bad(a,qa97Doc)+qa97Dup(a.map(d=>JSON.stringify([d.type,d.id])));});
 add('Quy trình','Công cụ hoặc phân hệ không hợp lệ',()=>Math.abs(epRoutes.length-49)+Math.abs(epGroups.length-10)+qa97Dup(epRoutes.map(r=>r.fn))+bad(epRoutes,r=>typeof globalThis[r.fn]==='function'));
 add('Quy trình','Bước lộ trình không khớp danh mục',()=>Math.abs(uw96Routes.length-29)+qa97Dup(uw96Routes.map(r=>r.key))+bad(uw96Routes,r=>{const s=dsFind(r.id)?.steps[r.index];return !!s&&s[0]===r.fn&&s[1]===r.parent&&s[2]===r.label&&!!epRoute(r.parent)&&typeof globalThis[r.fn]==='function';}));
 add('Dữ liệu','Nhóm lưu trữ lỗi cấu trúc hoặc không đọc được',()=>epInventory().filter(r=>r.state==='invalid'||r.state==='unavailable').length);
 return out;
}
function qa97Summary(rows){return {pass:rows.filter(r=>r.state==='pass').length,issue:rows.filter(r=>r.state==='issue').length,review:rows.filter(r=>r.state==='review').length,unavailable:rows.filter(r=>r.state==='unavailable').length};}
const qa97Limits='Kiểm tra cấu trúc, số lượng, mã và dấu hiệu trùng lặp; không xác nhận độ đúng chuyên môn, đáp án, độ khó, tính hợp lệ chương trình GDPT, bảo mật hoặc khả năng tương thích thiết bị. Không chạy lời giải Python trong trình duyệt.';
const qa97States=Object.freeze({pass:'Đạt cấu trúc',issue:'Cần xử lý',review:'Cần thẩm định',unavailable:'Không kiểm tra được'});
function qa97Report(rows){const s=qa97Summary(rows);return ['GPT Academy 365 V9.7 — RÀ SOÁT CHẤT LƯỢNG CỤC BỘ',`Đạt: ${s.pass}; cần xử lý: ${s.issue}; cần thẩm định: ${s.review}; không kiểm tra được: ${s.unavailable}`,qa97Limits,...rows.map(r=>`${r.group} | ${r.label} | ${qa97States[r.state]} | ${r.count===null?'—':r.count}`),'Chỉ xuất số đếm và nhãn kiểm tra cố định; không xuất nội dung dữ liệu cá nhân.'].join('\n');}
let qa97Preview=null;
function qa97Hub(){ecoStop();const rows=qa97Audit(),s=qa97Summary(rows);qa97Preview=qa97Report(rows);app.innerHTML=`<article id="qa97Root"><h2>Rà soát chất lượng · V9.7</h2><p>Đạt cấu trúc: ${s.pass} · Cần xử lý: ${s.issue} · Cần thẩm định: ${s.review} · Không kiểm tra được: ${s.unavailable}</p><p>${exEsc(qa97Limits)}</p>${rows.map(r=>`<p><strong>${exEsc(r.group)}:</strong> ${exEsc(r.label)} — ${exEsc(qa97States[r.state])}${r.count===null?'':` (${r.count})`}</p>`).join('')}<p>Nhóm dữ liệu chưa có bản ghi không được xem là lỗi. Không tự sửa hoặc xóa dữ liệu.</p><label><input type="checkbox" id="qa97Approve"> Tôi đã rà soát báo cáo tổng hợp.</label><p><button onclick="qa97Export()">Xuất báo cáo TXT</button> <button onclick="qa97Hub()">Chạy lại</button> <button onclick="epHealth()">Kiểm tra tích hợp</button></p></article>`;return true;}
function qa97Export(){const root=document.getElementById('qa97Root'),approval=document.getElementById('qa97Approve');if(!root||!approval?.checked||!qa97Preview)return false;try{const now=qa97Report(qa97Audit());if(now!==qa97Preview){alert('Kết quả tổng hợp đã đổi. Hãy chạy lại và rà soát.');return false;}sxDownload('GA365-V9.7-chat-luong.txt',new Blob([now],{type:'text/plain;charset=utf-8'}));return true;}catch{alert('Không xuất được báo cáo.');return false;}}
