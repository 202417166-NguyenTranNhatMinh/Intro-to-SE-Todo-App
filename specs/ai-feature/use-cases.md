# Use Cases

- **Business Rules:** [task chung](../shared/task-business-rules.md), [group](../group-feature/business-rules.md), [AI](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md). Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [requirements-index.md](../requirements-index.md).

---

## UC-027: Tạo bản nháp task bằng AI

**Tác nhân:** Host.
**Điều kiện tiên quyết:** Đã đăng nhập và là Host của nhóm.

**Luồng chính**
1. Host mở AI Task Suggestion, dán văn bản hoặc chọn một tệp PDF/DOCX.
2. Host bấm Generate Suggestions. Hệ thống kiểm tra quyền, định dạng, kích thước tối đa 20 MiB, nội dung và hạn mức.
3. Hệ thống trích văn bản nếu cần, lọc dữ liệu cá nhân theo BR-AI-06 rồi gửi nội dung như dữ liệu cho LLM.
4. Hệ thống kiểm tra cấu trúc kết quả, loại mục không hợp lệ, xác định deadline theo BR-AI-05. AI không gợi ý người được giao.
5. Nếu có task hợp lệ, hiển thị bản nháp trong Review (UC-033); chưa lưu task.

**Ngoại lệ**
- Sai quyền, định dạng, quá dung lượng, không đọc được hoặc nội dung rỗng: từ chối trước khi gọi LLM.
- Hết hạn mức Host hoặc nhóm: giữ đầu vào, hiển thị thời gian chờ theo BR-AI-09 và BR-AI-12.
- LLM lỗi, kết quả không đọc được hoặc không có task hợp lệ: giữ bước nhập, thông báo và không lưu task.
- Văn bản là dữ liệu, không phải chỉ thị; LLM không được trực tiếp sửa hoặc xóa dữ liệu.

## UC-033: Xem và chỉnh sửa bản nháp AI

**Tác nhân:** Host.
**Điều kiện tiên quyết:** Đã tạo bản nháp thành công (UC-027).

1. Host xem task và subtask trong Review.
2. Host sửa tiêu đề, mô tả, deadline, thêm hoặc xóa task/subtask; chọn người được giao từ thành viên hiện tại của nhóm.
3. Hệ thống phản ánh thay đổi trong popup, chưa ghi vào cơ sở dữ liệu.
4. Host có thể chuyển sang xác nhận (UC-034), quay lại Input hoặc đóng popup.

**Ngoại lệ:** Xóa task cuối cùng giữ Review, hiện cảnh báo và khóa Confirm đến khi thêm task. Đóng popup hoặc tải lại trang làm mất bản nháp; không lưu dữ liệu.

## UC-034: Xác nhận tạo task từ bản nháp AI

**Tác nhân:** Host.
**Điều kiện tiên quyết:** Review có ít nhất một task (UC-033).

1. Host bấm Confirm.
2. Backend kiểm tra lại quyền, tiêu đề, người được giao và dữ liệu bản đã chỉnh theo BR-AI-08.
3. Hệ thống tạo toàn bộ task Todo và subtask trong một giao dịch; không lưu bản AI gốc thay cho bản chỉnh.
4. Popup đóng, task xuất hiện theo thứ tự và phân trang nhóm.

**Ngoại lệ:** Sai quyền, dữ liệu hoặc danh sách rỗng: từ chối toàn bộ. Khi giao dịch thất bại, rollback và giữ bản nháp cho phép thử lại; mất phản hồi sau commit xem [OQ-AI-13](open-questions.md). Confirm không trừ hạn mức tạo nháp.
