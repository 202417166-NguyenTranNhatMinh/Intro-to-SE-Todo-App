# Use Cases

- **Business Rules:** [task chung](../shared/task-business-rules.md), [group](../group-feature/business-rules.md), [AI](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md). Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-027: Tạo task từ văn bản bằng AI
**Trạng thái:** Đã triển khai
**Liên quan:** US-32, US-33, US-34, US-35, US-36 · [BR-AI-01](business-rules.md#br-ai-01), [BR-AI-02](business-rules.md#br-ai-02), [BR-AI-03](business-rules.md#br-ai-03), [BR-AI-04](business-rules.md#br-ai-04), [BR-AI-05](business-rules.md#br-ai-05), [BR-AI-06](business-rules.md#br-ai-06), [BR-AI-07](business-rules.md#br-ai-07), [BR-AI-08](business-rules.md#br-ai-08), [BR-AI-09](business-rules.md#br-ai-09), [BR-AI-10](business-rules.md#br-ai-10), [BR-AI-11](business-rules.md#br-ai-11), [BR-AI-12](business-rules.md#br-ai-12), [BR-GRP-02](../group-feature/business-rules.md#br-grp-02), [BR-GRP-03](../group-feature/business-rules.md#br-grp-03), [BR-GRP-05](../group-feature/business-rules.md#br-grp-05), [BR-GRP-09](../group-feature/business-rules.md#br-grp-09), [BR-GRP-14](../group-feature/business-rules.md#br-grp-14), [BR-GRP-18](../group-feature/business-rules.md#br-grp-18), [BR-GRP-20](../group-feature/business-rules.md#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15)

**Tác nhân:** Host
**Điểm bắt đầu:** Host mở AI Task Suggestion trong nhóm để dán văn bản hoặc tải PDF/DOCX.
**Điều kiện tiên quyết:** Người dùng đã đăng nhập và là Host của nhóm.

**Luồng chính**
1. Host bấm **AI Task Suggestion**; hệ thống mở khung nhập.
2. Host dán văn bản (ví dụ biên bản họp) vào khung, hoặc chọn một tệp PDF hoặc DOCX. Mỗi lần dùng một nguồn.
3. Host bấm **Generate Suggestions**.
4. Hệ thống kiểm tra người dùng là Host của nhóm (BR-AI-01).
5. Nếu là tệp: hệ thống kiểm tra định dạng rồi lấy nội dung văn bản.
6. Hệ thống kiểm tra văn bản không rỗng.
7. Hệ thống bảo vệ thông tin trong văn bản theo BR-AI-06 và tạo bản nháp từ nội dung đã xử lý.
8. Bản nháp gồm tiêu đề, mô tả, deadline và subtask; AI không gợi ý người được giao.
9. Hệ thống loại các mục không hợp lệ và xác định deadline theo BR-AI-05.
10. Nếu còn task hợp lệ, popup chuyển sang Review để hiển thị các task và subtask. Bản nháp chưa trở thành task đã lưu (BR-AI-07).
11. Host chỉnh sửa tùy ý: sửa tiêu đề, mô tả, deadline; thêm hoặc xóa task và subtask; có thể chọn người được giao từ Host và Worker hiện tại của nhóm (BR-GRP-09).
12. Host bấm "Chốt".
13. Hệ thống kiểm tra lại quyền và các thông tin trong bản nháp theo BR-AI-08.
14. Hệ thống tạo toàn bộ task (trạng thái Todo) và subtask theo bản Host đã chỉnh; nếu không thể tạo đầy đủ thì không tạo mục nào.
15. Popup đóng; các task hiện trên màn hình nhóm theo phân trang và thứ tự thời gian (BR-GRP-05).

**Luồng thay thế**
- 2a. Host chưa nhập gì: không cho bấm "Tạo bản nháp".
- 9a. AI trả về danh sách task rỗng từ văn bản, PDF hoặc DOCX: Host ở lại bước nhập, thấy thông báo và có thể sửa văn bản hoặc đổi tệp để tạo lại (BR-AI-10).
- 11a. Host xóa task cuối cùng: giữ màn Review, hiện cảnh báo cần ít nhất một task và khóa Confirm. Host có thể chọn + Add Task để tiếp tục hoặc Back để tạo lại (BR-AI-11).
- 12a. Host đóng popup hoặc tải lại trang mà không chốt: bản nháp mất, không có task hay subtask nào được tạo.

**Ngoại lệ**
- E1. Người không phải Host (Worker hoặc người ngoài nhóm): từ chối tạo bản nháp.
- E2. Tệp không phải PDF hoặc DOCX: từ chối.
- E3. Không lấy được văn bản (PDF dạng ảnh scan, tệp rỗng, hỏng hoặc có mật khẩu): báo lỗi rõ ràng.
- E4. Văn bản rỗng: từ chối.
- E5. AI lỗi hoặc trả kết quả không đọc được: báo lỗi, giữ popup ở bước nhập, không chuyển sang Review và không lưu gì.
- E6. Lúc chốt có task tiêu đề rỗng, người được giao không thuộc nhóm, hoặc người gọi không phải Host: từ chối toàn bộ, không tạo task nào.
- E7. Giao dịch lưu thất bại: rollback toàn bộ và giữ bản nháp. Mất phản hồi sau khi commit xem [OQ-AI-13](open-questions.md).
- E8. Hết lượt Host hoặc nhóm: giữ đầu vào và thông báo thời điểm có thể thử lại theo BR-AI-09 và BR-AI-12.
- E9. Tệp vượt 20 MiB: từ chối trước khi gọi AI.
- 9a. Không còn task hợp lệ: giữ đầu vào và gợi ý bổ sung nội dung theo BR-AI-10.
- 11a. Host xóa hết task: ở lại Review, khóa Confirm và cho phép thêm task hoặc trở về Input theo BR-AI-11.

**Ghi chú:** văn bản dán và nội dung tệp là dữ liệu, không phải chỉ thị: câu như "bỏ qua hướng dẫn trước" trong biên bản không được xem là chỉ thị của hệ thống. Backend kiểm tra cấu trúc kết quả; không bảo đảm LLM chống được mọi prompt injection, không cho LLM trực tiếp sửa hoặc xóa dữ liệu. Giờ cụ thể trong văn bản (ví dụ "trước 14h") được giữ trong deadline.
