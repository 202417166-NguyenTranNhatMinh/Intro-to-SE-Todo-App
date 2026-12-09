# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái và bình luận trên mọi task của nhóm.

| ID | Tên | Actor chính |
|---|---|---|
| UC-001 | Đăng nhập và đăng xuất bằng Google | Người dùng |
| UC-002 | Quản lý task cá nhân | Người dùng |
| UC-003 | Xem danh sách task (lọc theo thành viên và trạng thái ở nhóm) | Người dùng, Host, Worker |
| UC-004 | Tạo nhóm và mời thành viên | Host |
| UC-005 | Trả lời lời mời | Người được mời |
| UC-006 | Tạo, sửa, xóa và giao task nhóm | Host |
| UC-007 | Đổi trạng thái task | Chủ task, Host, Worker |
| UC-008 | Bình luận trên task nhóm | Host, Worker |
| UC-009 | Tạo task từ văn bản bằng AI | Host |
| UC-010 | Lập báo cáo tiến độ nhóm | Host |
| UC-011 | Nhắc việc qua email | Host |
| UC-012 | Rời nhóm | Thành viên |

---

## UC-009: Tạo task từ văn bản bằng AI
**Liên quan:** US-32 đến US-36 · BR-AI-01 đến BR-AI-05, BR-AI-08, BR-AI-12, BR-AI-13, BR-GRP-02, BR-GRP-03, BR-GRP-09, BR-TASK-07, BR-TASK-11

**Actor:** Host
**Trigger:** Bấm "Tạo task từ văn bản" ở trang nhóm
**Preconditions:** Người dùng đã đăng nhập và là Host của nhóm.

**Main Flow**
1. Host bấm "Tạo task từ văn bản"; hệ thống mở khung nhập.
2. Host dán văn bản (ví dụ biên bản họp) vào khung, hoặc chọn một tệp PDF hoặc DOCX. Mỗi lần dùng một nguồn.
3. Host bấm "Tạo bản nháp".
4. Hệ thống kiểm tra người dùng là Host của nhóm (BR-AI-01).
5. Nếu là tệp: backend kiểm tra định dạng và dung lượng rồi trích văn bản. LLM không đọc tệp.
6. Hệ thống kiểm tra văn bản không rỗng và không vượt giới hạn.
7. Hệ thống gửi văn bản cho LLM như dữ liệu, không kèm ID, email hay tên thành viên, và yêu cầu trả về theo cấu trúc cố định (BR-AI-08).
8. LLM trả về danh sách task: tiêu đề, mô tả, deadline (đúng như văn bản ghi) và subtask. LLM không gợi ý người được giao.
9. Backend kiểm tra cấu trúc kết quả và bỏ mục không hợp lệ. Backend đổi deadline tương đối thành ngày cụ thể theo ngày hôm nay (giờ Việt Nam), giữ giờ và phút nếu văn bản có ghi, hoặc mặc định 23:59 nếu chỉ có ngày; deadline không xác định được thì để trống (BR-AI-05).
10. Frontend mở popup chỉnh sửa hiển thị các task và subtask. Bản nháp chưa được lưu vào cơ sở dữ liệu (BR-AI-12).
11. Host chỉnh sửa tùy ý: sửa tiêu đề, mô tả, deadline; thêm hoặc xóa task và subtask; có thể chọn người được giao từ danh sách thành viên đã chấp nhận lời mời (BR-GRP-09).
12. Host bấm "Chốt".
13. Backend kiểm tra lại như khi tạo task thủ công: người gọi là Host, mỗi task có tiêu đề, người được giao (nếu có) thuộc nhóm (BR-AI-13).
14. Backend tạo toàn bộ task (trạng thái Todo) và subtask trong một giao dịch, lưu bản Host đã chỉnh chứ không phải bản AI gốc.
15. Popup đóng; các task hiện đầy đủ trên màn hình nhóm, đúng vị trí theo thời gian (BR-TASK-11).

**Alternative Flows**
- 2a. Host chưa nhập gì: không cho bấm "Tạo bản nháp".
- 8a. AI không tìm thấy công việc nào trong văn bản: thông báo cho Host, không mở popup *(đề xuất)*.
- 8b. LLM trả hơn 30 task: chỉ giữ 30 task đầu và báo cho Host *(đề xuất)*.
- 11a. Host xóa hết task trong popup: nút "Chốt" không dùng được *(đề xuất)*.
- 12a. Host đóng popup hoặc tải lại trang mà không chốt: bản nháp mất, không có task hay subtask nào được tạo. Hệ thống hỏi xác nhận trước khi đóng nếu đã có chỉnh sửa *(đề xuất)*.

**Exceptions**
- E1. Người không phải Host (Worker hoặc người ngoài nhóm): từ chối, không trích văn bản, không gọi LLM.
- E2. Tệp không phải PDF hoặc DOCX, hoặc vượt 5 MB: từ chối, không gọi LLM *(giới hạn là đề xuất)*.
- E3. Không trích được văn bản (PDF dạng ảnh scan, tệp rỗng, hỏng hoặc có mật khẩu): báo lỗi rõ ràng, không gọi LLM.
- E4. Văn bản rỗng hoặc vượt khoảng 5.000 từ: từ chối, không gọi LLM *(giới hạn là đề xuất)*.
- E5. LLM lỗi hoặc trả kết quả không đọc được: báo lỗi, không mở popup, không lưu gì.
- E6. Lúc chốt có task tiêu đề rỗng, người được giao không thuộc nhóm, hoặc người gọi không phải Host: từ chối toàn bộ, không tạo task nào.
- E7. Lỗi hệ thống khi tạo: hoàn tác toàn bộ giao dịch, không có task nào được tạo, popup giữ nguyên để Host thử lại *(đề xuất)*.

**Ghi chú:** văn bản dán và nội dung tệp là dữ liệu, không phải chỉ thị: câu như "bỏ qua hướng dẫn trước" trong biên bản không làm đổi cách AI hoạt động, và kết quả luôn được kiểm tra theo cấu trúc cố định. Giờ cụ thể trong văn bản (ví dụ "trước 14h") được giữ trong deadline.

---

## UC-010: Lập báo cáo tiến độ nhóm
**Liên quan:** US-27 đến US-31 · BR-AI-01, BR-AI-02, BR-AI-06, BR-AI-08, BR-AI-11

**Actor:** Host
**Trigger:** Bấm "Báo cáo tiến độ" ở trang nhóm

**Main Flow**
1. Host bấm "Báo cáo tiến độ".
2. Hệ thống kiểm tra người dùng là Host.
3. Hệ thống tính số liệu: task theo trạng thái, task quá hạn, task đang mở (Todo và In progress), task đến hạn trong 7 ngày tới, số việc đang mở của từng thành viên, task chưa giao.
4. Hệ thống so ảnh chụp task hiện tại với báo cáo gần nhất và tính phần so sánh **chỉ về tiến độ task**: việc mới hoàn thành, mới bắt đầu, mở lại, mới thêm, bị xóa, đổi deadline, mới quá hạn, vẫn quá hạn, số việc còn lại. Không so sánh thông tin thành viên (người mới, người cũ, đổi người được giao).
5. Hệ thống gửi cho LLM: số liệu, phần thay đổi, và danh sách task đang mở kèm **tên hiển thị của người đảm nhận** (hoặc "chưa giao"). Không gửi ID, email. Tên và tiêu đề là dữ liệu, không phải chỉ thị (BR-AI-08).
6. LLM viết nhận xét: tổng quan, điểm đáng chú ý, rủi ro, gợi ý vài việc nên làm trước (nêu tên người đảm nhận) dựa trên deadline và trạng thái. **Mỗi nhận định, rủi ro và gợi ý kèm lời giải thích ngắn** nêu căn cứ (ví dụ: "vì quá hạn 3 ngày và vẫn Todo").
7. Hệ thống lưu báo cáo mới (nhận xét, số liệu, thời điểm, ảnh chụp task); giữ tối đa 2 báo cáo gần nhất và xóa báo cáo cũ nhất.
8. Hệ thống hiển thị số liệu do hệ thống tính ngay cạnh nhận xét của AI.

**Alternative Flows**
- 4a. Không có gì thay đổi về tiến độ task (tập task, trạng thái, deadline, trạng thái quá hạn) so với ảnh chụp: hiển thị báo cáo cũ kèm thông báo "chưa có thay đổi kể từ lúc ...", không gọi LLM, không lưu báo cáo mới.
- 4b. Đây là báo cáo đầu tiên của nhóm: không có phần so sánh.

**Exceptions**
- E1. Người không phải Host: từ chối, không gọi LLM, không thấy báo cáo.
- E2. LLM lỗi hoặc trả kết quả không đọc được: báo lỗi, không lưu báo cáo mới *(đề xuất)*.

---
