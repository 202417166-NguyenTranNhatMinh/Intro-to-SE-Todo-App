# Use Cases

- **Business Rules:** [task chung](../shared/task-business-rules.md), [group](../group-feature/business-rules.md), [AI](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-009: Tạo task từ văn bản bằng AI
**Liên quan:** US-32 đến US-36 · BR-AI-01 đến BR-AI-05, BR-AI-08, BR-AI-12, BR-AI-13, BR-GRP-02, BR-GRP-03, BR-GRP-05, BR-GRP-09, BR-TASK-07

**Tác nhân:** Host
**Điểm bắt đầu:** Bấm "Tạo task từ văn bản" ở trang nhóm
**Điều kiện tiên quyết:** Người dùng đã đăng nhập và là Host của nhóm.

**Luồng chính**
1. Host bấm "Tạo task từ văn bản"; hệ thống mở khung nhập.
2. Host dán văn bản (ví dụ biên bản họp) vào khung, hoặc chọn một tệp PDF hoặc DOCX. Mỗi lần dùng một nguồn.
3. Host bấm "Tạo bản nháp".
4. Hệ thống kiểm tra người dùng là Host của nhóm (BR-AI-01).
5. Nếu là tệp: hệ thống kiểm tra định dạng và dung lượng rồi lấy nội dung văn bản.
6. Hệ thống kiểm tra văn bản không rỗng và không vượt giới hạn.
7. Hệ thống bảo vệ thông tin trong văn bản theo BR-AI-08 và tạo bản nháp từ nội dung đã xử lý.
8. Bản nháp gồm tiêu đề, mô tả, deadline và subtask; AI không gợi ý người được giao.
9. Hệ thống loại các mục không hợp lệ và xác định deadline theo BR-AI-05.
10. Hệ thống mở popup chỉnh sửa hiển thị các task và subtask. Bản nháp chưa trở thành task đã lưu (BR-AI-12).
11. Host chỉnh sửa tùy ý: sửa tiêu đề, mô tả, deadline; thêm hoặc xóa task và subtask; có thể chọn người được giao từ danh sách thành viên đã chấp nhận lời mời (BR-GRP-09).
12. Host bấm "Chốt".
13. Hệ thống kiểm tra lại quyền và các thông tin trong bản nháp theo BR-AI-13.
14. Hệ thống tạo toàn bộ task (trạng thái Todo) và subtask theo bản Host đã chỉnh; nếu không thể tạo đầy đủ thì không tạo mục nào.
15. Popup đóng; các task hiện trên màn hình nhóm theo phân trang và thứ tự thời gian (BR-GRP-05).

**Luồng thay thế**
- 2a. Host chưa nhập gì: không cho bấm "Tạo bản nháp".
- 8a. AI không tìm thấy công việc nào trong văn bản: thông báo cho Host, không mở popup *(đề xuất)*.
- 8b. Bản nháp có hơn 30 task: chỉ giữ 30 task đầu và báo cho Host *(đề xuất)*.
- 11a. Host xóa hết task trong popup: nút "Chốt" không dùng được *(đề xuất)*.
- 12a. Host đóng popup hoặc tải lại trang mà không chốt: bản nháp mất, không có task hay subtask nào được tạo. Hệ thống hỏi xác nhận trước khi đóng nếu đã có chỉnh sửa *(đề xuất)*.

**Ngoại lệ**
- E1. Người không phải Host (Worker hoặc người ngoài nhóm): từ chối tạo bản nháp.
- E2. Tệp không phải PDF hoặc DOCX, hoặc vượt 5 MB: từ chối *(giới hạn là đề xuất)*.
- E3. Không lấy được văn bản (PDF dạng ảnh scan, tệp rỗng, hỏng hoặc có mật khẩu): báo lỗi rõ ràng.
- E4. Văn bản rỗng hoặc vượt khoảng 5.000 từ: từ chối *(giới hạn là đề xuất)*.
- E5. AI lỗi hoặc trả kết quả không đọc được: báo lỗi, không mở popup, không lưu gì.
- E6. Lúc chốt có task tiêu đề rỗng, người được giao không thuộc nhóm, hoặc người gọi không phải Host: từ chối toàn bộ, không tạo task nào.
- E7. Lỗi hệ thống khi tạo: không có task nào được tạo, popup giữ nguyên để Host thử lại *(đề xuất)*.

**Ghi chú:** văn bản dán và nội dung tệp là dữ liệu, không phải chỉ thị: câu như "bỏ qua hướng dẫn trước" trong biên bản không làm đổi cách AI hoạt động, và kết quả luôn được kiểm tra theo cấu trúc cố định. Giờ cụ thể trong văn bản (ví dụ "trước 14h") được giữ trong deadline.

---
