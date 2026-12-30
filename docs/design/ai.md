# SDD — UC-027: AI Task Suggestion

Các service của tính năng nằm trong [backend/src/services/ai/](../../backend/src/services/ai/).

GroupTasksPage mở AiTaskSuggestionModal cho Host theo groupId. Bước Input chọn Paste Text hoặc Upload File. Bước Review giữ draft trong React state; đổi nhóm tạo lại modal. Back cho phép Resume draft; tạo nháp mới cần xác nhận thay thế. Host sửa tiêu đề, mô tả, deadline UTC+7, người nhận và subtask. Chỉ Confirm & Create mới ghi DB.

## Hai trường hợp danh sách task rỗng

- **Input (BR-AI-10):** API tạo nháp trả 200 với `data.tasks: []`. AiTaskSuggestionModal giữ văn bản hoặc tệp đã chọn và hướng dẫn bổ sung nội dung ngay tại Input. Lượt gọi LLM vẫn tính theo BR-AI-09.
- **Review (BR-AI-11):** Khi Host xóa task cuối, popup hiện “Add at least one task to enable Confirm.” phía trên hàng nút, dùng màu vàng theo theme và `role="status"`. Confirm bị khóa nên không gửi yêu cầu lưu. + Add Task ẩn cảnh báo và bật lại Confirm, Back quay về Input. Nếu gọi trực tiếp với danh sách rỗng, API confirm trả 400 trước khi ghi DB. Cả hai luồng đều không phát SSE.

Xem [AC-027-25 và AC-027-28](../../specs/ai-feature/acceptance-criteria.md).

## Xử lý phía backend

aiRoutes → aiController → documentService (PDF.js hoặc Mammoth và Turndown) → aiDraftService → llmService (kiểm tra và che email, ID nhận diện được) → aiOutputValidationService và deadlineService. Văn bản dán bỏ qua bước đọc tệp. Không OCR. Bản nháp không có người được giao do AI chọn.

aiConfirmService kiểm tra Host, validate danh sách không rỗng. aiConfirmRepo kiểm tra lại Host và thành viên, ghi tasks và subtasks trong cùng transaction. Sau COMMIT, phát task.changed theo task cho nhóm và assigned-tasks.changed một lần cho mỗi assignee khác nhau. Client tải lại dữ liệu theo bộ lọc, trang và khoảng ngày. Rollback không phát sự kiện. Các kết nối SSE nằm trong một process.

Kiểm thử: backend/tests/aiApiIntegration.test.ts và aiFileApiIntegration.test.ts dùng LLM giả lập, commentIntegration.test.ts kiểm tra DB và SSE. Xem [API](../api/ai/README.md).


### BR-AI-09: Giới hạn tạo nháp

Host có tối đa 3 lượt tích lũy, hồi 1 lượt mỗi 20 giây theo token bucket. Văn bản, PDF và DOCX dùng chung hạn mức theo Host trên mọi nhóm. Chỉ trừ lượt ngay trước khi gọi LLM, kể cả khi provider trả lỗi. Xác nhận lưu không trừ lượt. Khi hết lượt, backend trả 429 với Retry-After theo giây; popup giữ đầu vào, hiển thị đếm ngược màu đỏ trên hàng nút và khóa Generate Suggestions đến hết thời gian chờ.
Bộ đếm nằm trong RAM từng process, mất khi khởi động lại. Giới hạn này độc lập với quota theo ngày trong OQ-AI-07.
