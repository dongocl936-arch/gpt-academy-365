V5.0 — AI Education Platform — Free Pilot
Mới: 10 phân hệ, 38 công cụ, 6 quy trình gợi ý, quản lý dữ liệu và xem trước khôi phục, 14 kiểm tra tích hợp.
Đọc GUIDE-V5.0.txt và TEST-V5.0.txt trước khi triển khai. Giữ nguyên các khóa lưu trữ V4.5; không dùng dữ liệu thật của học sinh.

V4.1 QUALITY ASSURANCE — BẢN THỬ NGHIỆM
- Dựa trên V4.0, giữ nguyên ID học liệu và các khóa localStorage. Không đổi số lượng bài.
- Tổng quan -> Kiểm tra hệ thống: 7 kiểm tra cục bộ và phát hiện API trình duyệt.
- Báo cáo lớp cũ được đối chiếu với danh sách/nhiệm vụ hiện tại; điểm của nhiệm vụ còn giao được giữ, nhiệm vụ mới là chưa làm, nhiệm vụ và mã đã loại không còn trong báo cáo đang dùng. Giữ bản sao V4.0 gốc nếu cần lịch sử cũ.
- Bản sao lưu không mã hóa; khi dữ liệu sai cấu trúc, có thể xuất bản thô để phục hồi thủ công, không bảo đảm nhập lại được. Không xóa dữ liệu website.
- XLSX kiểm tra CRC; Coding Lab và Judge xử lý chuyển trang; bộ nhớ đệm theo phạm vi triển khai, bản cập nhật chờ đóng tab cũ. Lần chuyển từ V4.0 có thể cần mở lại khi có mạng.
- Xem TEST-V4.1.txt và PILOT-V4.1.txt. Chưa kiểm thử giao diện thực do Chromium bị chặn. Không dùng cho thi chính thức; thử nghiệm với dữ liệu giả.

V4.0 EDUCATION ECOSYSTEM – BẢN THỬ NGHIỆM
Trung tâm điều khiển, PowerPoint Studio 8 slide, nhập XLSX theo mẫu (sheet đầu; không công thức; không ghi đè), sao lưu Coding Lab. Không có tài khoản/phân quyền; chỉ dùng dữ liệu giả lập khi thử nghiệm. Tải bộ chạy AI/Python/SQL cần mạng. Sao lưu trước khi cập nhật.
Triển khai: giải nén, tải mọi tệp ở thư mục gốc lên bản GitHub Pages thử nghiệm, kiểm tra theo Hướng dẫn V4.0.

LỊCH SỬ PHIÊN BẢN:
V2.7: Teacher Studio. Tạo khung học liệu hoặc Prompt, tính ma trận điểm, lưu và sao lưu kho học liệu riêng. Local AI chỉ góp ý khi đã tải mô hình. Mẫu cần giáo viên hoàn thiện.

V2.4 Free – Local AI thử nghiệm
Mở mục Local AI qua HTTPS, bật mô hình nếu WebGPU khả dụng. Cần mạng lần đầu; CDN và mô hình bên ngoài chưa được kiểm thử trực tuyến. Không nhập dữ liệu cá nhân. Dùng Trợ giảng Free nếu lỗi. Hội thoại không lưu lâu dài.

GPT Academy 365 V1.9 — bản ứng viên phát hành
Giải nén, mở index.html hoặc tải tất cả tệp lên thư mục gốc GitHub Pages. Sao lưu JSON trước khi cập nhật. Giữ nguyên khóa lưu trữ và ID bài học V1.8.
Giới hạn: phần mở rộng bài học và phản hồi còn theo mẫu; chưa loại bỏ trùng lặp về ý nghĩa, chưa xác minh 50 công cụ trực tuyến, chưa kiểm thử trình duyệt/thiết bị hoặc ngoại tuyến thực tế.

V2.0 Free: mở mục Trợ giảng để tra cứu giáo trình, phân tích Prompt bằng quy tắc, tạo khung chỉnh sửa và sao chép sang ChatGPT. Không có mô hình tạo sinh tích hợp. Giữ nguyên dữ liệu V1.9. Sao lưu trước khi nâng cấp.

V2.1 Free: rubric 6 dấu hiệu, 5 tình huống luyện tập, so sánh Prompt trước/sau. Không chấm chất lượng ngữ nghĩa. Giữ nguyên dữ liệu cũ.

V2.2: Thực hành AI, 210 bài theo 7 nhóm và 3 mức, Prompt Coach, nhật ký và tự đánh giá. Dữ liệu academyPracticeV22 được đưa vào sao lưu JSON. Nội dung được tạo từ 70 chủ đề và 3 mẫu mức độ.

V2.3: Mô phỏng AI theo kịch bản, 70 tình huống, hai lượt lựa chọn, điểm tốt nhất và sao lưu JSON. Không có AI tạo sinh.

V2.5: Tra cứu RAG: TF-IDF + mở rộng thuật ngữ, không phải neural embedding. Local AI dùng tối đa 3 bài nguồn. Chưa kiểm thử WebLLM thực tế.

V2.6: Lớp học. Giáo viên tạo lớp, mã học sinh, giao nhiệm vụ, xuất JSON. Học sinh nhập JSON, làm bài, xuất báo cáo. Giáo viên nhập báo cáo và xuất CSV. Điểm tự báo cáo, không xác thực; hạn chỉ để tham khảo, không xác minh thời điểm hoàn thành. Dữ liệu lớp lưu riêng, không nằm trong bản sao lưu cá nhân.

V2.8: Assessment Studio: ngân hàng JSON, ma trận chủ đề/mức độ, đề TXT, luyện tập có giờ, kết quả JSON. Đáp án nằm trên thiết bị; không dùng thi chính thức. Chưa đồng bộ Classroom; sao lưu ngân hàng riêng.

V2.9: TF4, trả lời ngắn, 4 mã đề, CSV, in PDF qua trình duyệt. Dữ liệu cũ giữ nguyên.

V3.0 Free: chọn không gian Học sinh, Giáo viên hoặc AI. Trung tâm dữ liệu xuất/nhập JSON toàn bộ khóa lưu trữ đã biết và lịch sử 500 lượt luyện đề gần nhất. Sao lưu trước khi cập nhật. Chỉ nhập tệp của chính mình. Không lưu đề đang làm hoặc mô hình AI. Giáo viên dùng Teacher Studio, Assessment Studio, Lớp học; học sinh nhận nhiệm vụ JSON và gửi báo cáo JSON. Kết quả tự báo cáo, không dùng cho thi chính thức. CSV mở bằng Excel; PDF qua in trình duyệt. Chưa có DOCX/XLSX trực tiếp, chưa đồng bộ điểm đề với lớp, chưa có 300 câu Tin học mới được thẩm định. Local AI vẫn thử nghiệm.

V3.1: 300 câu MCQ dự thảo theo 12 mẫu tính toán, 100 câu mỗi khối; chưa thẩm định chương trình. Thêm qua Assessment Studio. Hướng dẫn mới. Giữ nguyên PDF qua in, TXT, CSV; chưa có DOCX/XLSX hay liên thông điểm lớp.

V3.2: Smart Export. Xuất DOCX đề/đáp án, bốn mã đề và đáp án tương ứng, XLSX ma trận, ngân hàng và lịch sử. Không cần CDN. Nhập XLSX và đồng bộ Classroom chưa hỗ trợ. Khi xuất 4 mã đề, cho phép nhiều lượt tải xuống. Chỉ dùng luyện tập; giáo viên kiểm chứng nội dung.

V3.3: Phân tích học tập trong không gian học sinh và giáo viên. Lịch sử cũ chỉ có điểm tổng; lượt mới lưu tỷ lệ điểm từng câu. Gợi ý ôn tập khi có ít nhất 5 lượt câu và tỷ lệ điểm dưới 70%. Báo cáo lớp chỉ tổng hợp nhiệm vụ tự khai, không đồng bộ điểm đề. Xuất XLSX cục bộ. Không nhập dữ liệu cá nhân.

V3.4: Tin học THPT, 18 chủ đề bổ trợ (6 mỗi khối), 9 bài thực hành tự đối chiếu. Phân kỳ đề xuất, chưa đối chiếu SGK Kết nối tri thức. Không thực thi mã. Ngân hàng 300 câu cũ giữ nguyên.

V3.4: Tin học THPT trong hai không gian. 12 mục tiêu và bài thực hành có gợi ý, phân kỳ đề xuất, liên kết chủ đề với lịch sử luyện đề, xuất khung đặc tả XLSX. Chưa đối chiếu sách giáo khoa; 300 câu cũ chưa thẩm định.

V3.5: Coding Lab, 4 bài mẫu; Python/SQL cần mạng CDN, chưa kiểm thử runtime. HTML sandbox. Chấm theo kết quả mẫu, không phải bộ test ẩn. Dữ liệu coding lưu riêng, chưa tích hợp backup.

V3.6: Online Judge, 100 biến thể từ 10 mẫu, 5 test công khai mỗi bài. CDN Python cần mạng. Lịch sử cục bộ 500 lượt, CSV riêng. Không dùng thi chính thức. Chưa kiểm thử runtime trình duyệt.

V3.7 Olympic: 32 bài mới, 8 nhóm, 160 test công khai. Mở Olympic Tin học trong không gian học sinh. Lời giải chạy kiểm tra bằng CPython khi xây dựng; chưa kiểm thử Pyodide trên trình duyệt. Không dùng thi chính thức. Chưa có chế độ thi tính giờ hoặc 80 bài như mục tiêu ban đầu.

V3.7.1: 40 bài Olympic (8 bài mới, 40 test mới có đáp án xác định trước), 140 bài tổng cộng. Luyện thi 10 bộ ba bài, đồng hồ tự quản lý, không khóa nộp. Trung tâm dữ liệu bổ sung lịch sử Judge. Chưa kiểm thử Pyodide/trình duyệt, chưa đạt mục tiêu 80 bài Olympic. Không dùng thi chính thức.

V3.7.2 – Olympic Master (bản thử nghiệm)
- 80 bài Olympic độc lập / 8 chuyên đề, 400 test Olympic; 100 biến thể cơ bản với 500 test. Giữ ID 1–140 và thêm 141–180.
- 40 bài mới, 200 đáp án xác định trước, 80 lời giải khớp 400 test bằng CPython. Test cũ không phải toàn bộ được xác minh độc lập.
- 10 đề luyện, 3 bài thuộc 3 chuyên đề khác nhau; thời gian 60/90/120/180 phút. Thời gian và phiên luyện chỉ tồn tại khi trang còn mở; không khóa nộp bài.
- Phân tích lập trình và xuất XLSX; lịch sử cục bộ tối đa 500 lượt. Sao lưu JSON chấp nhận ID mới.
- Chưa kiểm thử Pyodide/CDN hoặc giao diện trình duyệt/điện thoại; chưa triển khai GitHub. Không dùng để thi chính thức. Chỉ chạy mã tự viết hoặc đã kiểm tra; không nhập thông tin cá nhân.

V3.8 – AI Teaching Assistant
Giáo viên hoặc AI → Trợ lý AI giáo viên. Chọn công việc, lớp, chủ đề, thời lượng, yêu cầu cần đạt; tạo bản Free, sửa và lưu vào Teacher Studio hoặc xuất Word. Dàn ý slide là văn bản, không phải PPTX. Mẫu đề chỉ lấy tối đa 5 câu MCQ đúng chủ đề/khối, cần rà soát. Gia sư Python nhận mã bài, tên bài hoặc chuyên đề Olympic. Thống kê chỉ tính lượt luyện đề cục bộ, không phải dữ liệu từng lớp. Tra cứu kết hợp học liệu bổ trợ theo chủ đề chính xác và RAG AI. Muốn dùng AI tùy chọn, bật Local AI, quay lại trợ lý và chọn tạo gợi ý. Không gửi dữ liệu cá nhân; mô hình cần tải qua Internet và hỗ trợ WebGPU. Gợi ý AI có thể sai. Không dùng cho thi chính thức. Sao lưu qua trung tâm dữ liệu; bản nháp chưa lưu không được sao lưu. Kiểm thử logic bằng Node, chưa kiểm thử trình duyệt/CDN hay triển khai GitHub.


V3.9 Multi-Agent Education (bản thử nghiệm)
- Giáo viên/AI → Multi-Agent Education. Coordinator chạy 7 trợ lý theo quy tắc, dùng chung nguồn, mục tiêu, thời lượng và kết quả.
- Chạy từng bước hoặc tất cả. Bài Olympic và thống kê cục bộ là tùy chọn.
- Hồ sơ hoàn tất được sửa, xác nhận rà soát rồi lưu Teacher Studio hoặc xuất DOCX. Chỉnh sửa sẽ bỏ xác nhận.
- Phiên chưa lưu mất khi rời trang; Teacher Studio nằm trong sao lưu hiện có.
- Không có model-to-model, agent tự hành, API hay truy cập web tự động. Local AI vẫn là chức năng riêng của V3.8. Không nhập dữ liệu cá nhân.
- Rà soát thủ công nội dung, mục tiêu, đáp án; không sử dụng làm đề thi chính thức chưa thẩm định.

V4.2 – AI KNOWLEDGE STUDIO
- Vào Tổng quan / Học sinh / Giáo viên / AI → Kho tri thức AI.
- Dán văn bản hoặc chọn TXT/MD UTF-8, DOCX (phần thân), PDF có chữ. Xem trước rồi xác nhận lưu.
- Giới hạn: 20 tài liệu, 100.000 ký tự mỗi tài liệu, 500.000 toàn kho; tối đa 1.000 đoạn/trang mỗi tài liệu; tệp tối đa 8 MB, TXT/MD tối đa 400 KB; PDF tối đa 100 trang. Dung lượng LocalStorage thực tế tùy trình duyệt.
- Tra cứu TF-IDF tiếng Việt, bỏ dấu để đối sánh, tối đa 6 đoạn trích. Nguồn ghi mã đoạn, tên và vị trí trang PDF/đoạn Word/văn bản. Không dùng OCR hoặc mô hình embedding. Không bảo đảm tìm đủ mọi đoạn liên quan.
- Local AI tùy chọn: bật mô hình ở Local AI rồi quay lại kho và tra cứu, xác nhận dùng tối đa 3 đoạn. AI có thể sai hoặc dẫn nguồn sai; đối chiếu trích dẫn gốc. Không tự chuyển tài liệu vào Local AI.
- Multi-Agent: chọn ô dùng kho cá nhân khi bắt đầu quy trình; tối đa 3 đoạn trích bổ sung vào bước Research, không tự động sửa yêu cầu cần đạt hay tạo câu hỏi từ tài liệu.
- Có đổi tên, nhóm chủ đề, đọc, xóa, xuất/khôi phục JSON riêng; kho nằm trong bản sao toàn hệ thống. Khôi phục bản sao cũ sẽ thay thế kho nếu bản sao thiếu trường này. Xóa tài liệu không xóa các đoạn đã lưu trong hồ sơ khác.
- PDF.js 6.5.438 tải theo yêu cầu từ CDN jsDelivr; chưa kiểm chứng runtime. Mã bên ngoài có quyền chạy trong trang; chỉ dùng tài liệu công khai hoặc không nhạy cảm, có quyền sử dụng. Không hỗ trợ PDF scan, mật khẩu, bảng biểu hoặc bảo toàn bố cục; một số PDF có thể trích chữ thiếu/sai thứ tự. Nếu PDF lỗi hãy dùng TXT.
- Không có tài khoản, mã hóa, đồng bộ, phân quyền thực. Không lưu dữ liệu nhạy cảm; bản sao JSON không mã hóa. Tệp gốc không lưu, chỉ lưu văn bản trích xuất và thông tin tên/nhóm. Không cần API trả phí.
- V4.2 thử nghiệm: xem TEST-V4.2.txt và PILOT-V4.1.txt, kiểm thử bản riêng trước khi cập nhật website chính.

=== V4.3 SMART LEARNING ===
Học sinh / Tổng quan → Smart Learning. Chọn AI, Python hoặc kết hợp; chọn cấp AI ưu tiên và thời gian 10/20/30 phút. Python cần ít nhất 20 phút mỗi bài dự kiến. Hồ sơ không yêu cầu tên thật, chỉ lưu cục bộ sau khi chọn Lưu và tạo lịch. Lịch 7 ngày tự tính lại khi mở; ưu tiên bài AI đến hạn, chưa đạt, chưa thử; với Python ưu tiên bài đã thử nhưng chưa có AC. Lịch sử Python chỉ giữ 500 lượt nộp, do đó số bài có AC có thể giảm khi lịch sử cũ hết hạn. Số liệu không phải đánh giá năng lực chuẩn hóa.
Ôn tập AI: sau khi lưu điểm bài học, nếu Smart Learning đã bật thì tạo lịch. Khoảng cách 1/3/7/14/30 ngày; đạt >=4/5 đúng hạn hoặc sau hạn mới tăng bậc khi lần trước cũng đạt; ôn đạt trước hạn giữ hạn; dưới 4/5 đặt về 1 ngày. Không suy ra ngày ôn từ điểm V4.2. Lịch ôn chỉ áp dụng bài AI, chưa cho Python hay tài liệu cá nhân.
Tra cứu học liệu mở Knowledge Studio với tiêu đề bài, trả đoạn trích nếu có; không tự gửi câu hỏi cho mô hình AI. Trợ giảng Free và Local AI là chức năng kế thừa; mô hình không tự cá nhân hóa câu trả lời theo hồ sơ.
Sao lưu toàn bộ ở Dữ liệu; JSON không mã hóa. Khôi phục bản sao cũ thiếu khóa Smart Learning sẽ xóa hồ sơ mới (đã cảnh báo). Tắt Smart Learning sẽ xóa cấu hình/lịch ôn, giữ điểm và lịch sử Python. Xóa điểm AI cũng đặt lại lịch ôn. Không nhập thông tin cá nhân hoặc dữ liệu nhạy cảm.
Kiểm thử: node TEST-V4.3.cjs (Node.js 18+). Báo cáo TEST-V4.3.txt. Chưa thử trình duyệt thật, chưa triển khai GitHub. Dùng thử riêng trước khi thay bản chính. Đóng tất cả tab ứng dụng cũ để Service Worker cập nhật; không xóa dữ liệu website.

V4.4 — Connected Classroom (thử nghiệm)
Giữ toàn bộ V4.3, thêm cloud-config.js, connected-classroom.js và CLOUD-V4.4.sql.
Mặc định không kết nối mạng lớp học; chọn Tổng quan/Học sinh/Giáo viên > Lớp học kết nối.
Người quản trị xem CLOUD-SETUP-V4.4.txt để cấu hình dự án Supabase thử nghiệm và cấp tài khoản giả lập. Dùng publishable key, tuyệt đối không dùng service_role/secret. Chưa xác nhận RLS/RPC trên cơ sở dữ liệu thật. Không nhập dữ liệu thật, không thi chính thức. JSON sao lưu chỉ gồm dữ liệu cục bộ, không bao gồm cloud.

=== V4.5 AI AGENT BUILDER ===
Thêm agent-builder.js: sáu mẫu, tám công cụ theo danh sách cho phép, thiết kế chuỗi bước bằng nút, kho cấu hình 20 trợ lý, ghi chú tùy chọn, nhập/xuất JSON, tích hợp Knowledge Studio, Smart Learning, Teacher Studio và Local AI tùy chọn. Xem AGENT-BUILDER-V4.5.txt. Free Engine theo quy tắc, không tự hành, không thực thi mã hay công cụ cloud. Local AI chưa thử trên WebGPU thật. Sao lưu trước khi cập nhật. V4.4 cloud vẫn chỉ thử bằng dữ liệu giả. Xem TEST-V4.5.txt; triển khai bản thử nghiệm riêng trước.
Upgrade GPT Academy 365 to V5.0 AI Education Platform
