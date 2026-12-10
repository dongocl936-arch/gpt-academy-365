// V10.0: local deployment checklist, no storage, network, telemetry or automatic deployment.
const dr98Items=Object.freeze([
 ['release','Phát hành','Sao lưu mã nguồn trước nâng cấp và ghi nhận phiên bản quay lui',false,'epData'],
 ['hosting','Phát hành','Triển khai trên kho thử nghiệm HTTPS; kiểm tra đúng phiên bản',false,null],
 ['pwa','Phát hành','Kiểm tra cập nhật PWA và mở lại ngoại tuyến trên thiết bị thật',false,'qaHub'],
 ['lab','Phòng máy','Kiểm tra máy đại diện cấu hình thấp, trình duyệt và mạng phòng máy',false,'qaHub'],
 ['mobile','Phòng máy','Kiểm tra Chrome Android và Safari iPhone/iPad',false,'qaHub'],
 ['media','Phòng máy','Thử âm thanh tiếng Việt, video và xuất tệp Office thực tế',false,'qaHub'],
 ['student','Học sinh','Hướng dẫn học bằng dữ liệu mẫu, không nhập danh tính hoặc điểm thật',false,'uxGuide'],
 ['voluntary','Học sinh','Thống nhất tham gia tự nguyện và giám sát phù hợp',false,null],
 ['task','Học sinh','Thử bài học, thực hành, nộp phản hồi tự nguyện',false,'spHub'],
 ['teacher','Giáo viên','Tập huấn tra cứu nguồn, soạn bài, chuyển bản nháp và rà soát',false,'uxGuide'],
 ['content','Giáo viên','Thẩm định học liệu, đáp án và lời giải độc lập',false,'qa97Hub'],
 ['report','Giáo viên','Tổng hợp phản hồi và xử lý lỗi lớn trước khi mở rộng',false,'prHub'],
 ['backup','Dữ liệu','Tạo bản sao mã hóa bằng dữ liệu giả lập và cất mật khẩu riêng',false,'epData'],
 ['restore','Dữ liệu','Thử khôi phục bản sao mẫu trên môi trường tách biệt',false,'epData'],
 ['privacy','Dữ liệu','Rà soát quyền riêng tư, thiết bị dùng chung và quy trình báo lỗi',false,null],
 ['gpu','Tùy chọn','Thử Local AI trên GPU tương thích nếu sử dụng',true,'qaHub'],
 ['cloud','Tùy chọn','Kiểm tra xác thực, phân quyền và khôi phục Cloud trên dự án thử nghiệm nếu sử dụng',true,'ssRelease'],
 ['external','Tùy chọn','Kiểm định bảo mật độc lập trước khi mở rộng ngoài phạm vi thử nghiệm dữ liệu mẫu',true,null]
].map(Object.freeze));
const dr98States=Object.freeze({pending:'Chưa kiểm tra',pass:'Tự xác nhận đạt',fail:'Cần xử lý',skip:'Không sử dụng trong đợt thử nghiệm'});
let dr98Review=new Map(),dr98Preview=null;
function dr98Item(id){return dr98Items.find(x=>x[0]===id);}
function dr98Set(id,state){const item=dr98Item(id);if(!item||!Object.hasOwn(dr98States,state)||(state==='skip'&&!item[3]))return false;if(state==='pending')dr98Review.delete(id);else dr98Review.set(id,state);dr98Preview=null;return true;}
function dr98Snapshot(){const q=qa97Summary(qa97Audit()),e=epChecks();const rows=dr98Items.map(i=>({id:i[0],group:i[1],label:i[2],optional:i[3],state:dr98Review.get(i[0])||'pending'}));const required=rows.filter(x=>!x.optional);const pass=required.filter(x=>x.state==='pass').length;const fail=rows.filter(x=>x.state==='fail').length;const optionalPending=rows.filter(x=>x.optional&&x.state==='pending').length;return {rows,pass,required:required.length,fail,optionalPending,qa:q,integration:{pass:e.filter(x=>x.ok).length,total:e.length},ready:pass===required.length&&fail===0&&optionalPending===0&&q.issue===0&&q.review===0&&q.unavailable===0&&q.pass===16&&e.length===14&&e.every(x=>x.ok)};}
const dr98Limit='Chỉ là checklist tự xác nhận cho thử nghiệm dữ liệu mẫu; không phải chứng nhận bảo mật, kiểm định độc lập hay phê duyệt triển khai chính thức. Kiểm tra tự động chỉ đánh giá cấu trúc. Không nhập dữ liệu thật của học sinh.';
function dr98Report(s){return ['GPT Academy 365 V10.0 — CHUẨN BỊ TRIỂN KHAI THỬ NGHIỆM',`Bắt buộc: ${s.pass}/${s.required}; cần xử lý: ${s.fail}; tùy chọn chưa đánh giá: ${s.optionalPending}`,`Rà soát cấu trúc: ${s.qa.pass} đạt, ${s.qa.issue} cần xử lý, ${s.qa.review} cần thẩm định, ${s.qa.unavailable} không kiểm tra được`,`Tích hợp: ${s.integration.pass}/${s.integration.total}`,s.ready?'Đủ điều kiện checklist nội bộ cho thử nghiệm dữ liệu mẫu':'Cần tiếp tục rà soát',dr98Limit,...s.rows.map(r=>`${r.group} | ${r.label} | ${dr98States[r.state]}`),'Trạng thái chỉ lưu trong phiên. Báo cáo không chứa nội dung hồ sơ, danh tính hoặc thông tin thiết bị.'].join('\n');}
function dr98Hub(){ecoStop();try{const s=dr98Snapshot();dr98Preview=dr98Report(s);app.innerHTML=`<article id="dr98Root"><h2>Chuẩn bị triển khai · V10.0</h2><p>${exEsc(dr98Limit)}</p><p>Bắt buộc: ${s.pass}/${s.required} · Cần xử lý: ${s.fail} · Tùy chọn chưa đánh giá: ${s.optionalPending}</p><p>Rà soát cấu trúc: ${s.qa.pass}/16 · Tích hợp: ${s.integration.pass}/${s.integration.total}</p><p><strong>${s.ready?'Đủ điều kiện checklist nội bộ cho thử nghiệm dữ liệu mẫu':'Cần tiếp tục rà soát'}</strong></p><p>Chỉ chọn đạt sau khi thực sự kiểm tra. Trạng thái lưu trong phiên, không lưu qua lần tải lại. Chọn không sử dụng chỉ với mục tùy chọn.</p>${s.rows.map(r=>`<section><label for="dr98-${r.id}">${exEsc(r.group)} — ${exEsc(r.label)}</label><select id="dr98-${r.id}" onchange="dr98Update('${r.id}',this.value)">${Object.keys(dr98States).filter(k=>k!=='skip'||r.optional).map(k=>`<option value="${k}" ${k===r.state?'selected':''}>${dr98States[k]}</option>`).join('')}</select>${dr98Item(r.id)[4]?`<button class="secondary" onclick="dr98Open('${r.id}')">Mở hướng dẫn/công cụ</button>`:''}</section>`).join('')}<p><label><input type="checkbox" id="dr98Approve"> Tôi đã rà soát báo cáo tổng hợp.</label></p><button onclick="dr98Export()">Xuất báo cáo TXT</button> <button onclick="dr98Hub()">Làm mới kết quả</button> <button onclick="dr98Reset()">Bỏ đánh dấu</button> <button onclick="epHub()">Tổng quan</button><p>Chi tiết tập huấn và quay lui: GUIDE-V10.0.txt.</p></article>`;return true;}catch{dr98Preview=null;app.innerHTML='<article><h2>Không thể kiểm tra triển khai</h2><button onclick="epHub()">Tổng quan</button></article>';return false;}}
function dr98Update(id,state){if(!dr98Set(id,state))return false;return dr98Hub();}
function dr98Open(id){const fn=dr98Item(id)?.[4];if(!fn||typeof globalThis[fn]!=='function')return false;dr98Preview=null;try{return epRoute(fn)?epOpen(fn):globalThis[fn]()!==false;}catch{return false;}}
function dr98Reset(){if(!confirm('Bỏ toàn bộ trạng thái checklist trong phiên? Không xóa dữ liệu khác.'))return false;dr98Review.clear();return dr98Hub();}
function dr98Export(){if(!document.getElementById('dr98Root')||!document.getElementById('dr98Approve')?.checked||!dr98Preview)return false;try{const now=dr98Report(dr98Snapshot());if(now!==dr98Preview){alert('Kết quả đã thay đổi. Hãy làm mới và rà soát.');return false;}sxDownload('GA365-V10.0-trien-khai.txt',new Blob([now],{type:'text/plain;charset=utf-8'}));return true;}catch{alert('Không xuất được báo cáo.');return false;}}
