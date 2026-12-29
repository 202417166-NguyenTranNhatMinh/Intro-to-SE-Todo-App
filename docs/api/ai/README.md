# AI nhóm — UC-027

Chạy `npm ci` tại backend. 20 MiB là giới hạn tệp tải lên, không phải giới hạn độ dài văn bản sau trích xuất. Gemini là mặc định. Chỉ cần cấu hình AI_API_KEY và AI_MODEL (nếu dùng OpenAI, thêm AI_PROVIDER=openai) trong backend/.env rồi restart. Chỉ Host có session và username. Không đưa khóa lên frontend.

POST dưới /api/groups/{groupId}/ai, response theo envelope status/message/data.

| Route | Input | Output |
|---|---|---|
| /draft/text | JSON {text} | 200 data.tasks |
| /draft/file | multipart/form-data, trường file PDF hoặc DOCX tối đa 20 MiB | 200 data.tasks |
| /confirm | JSON {tasks} sau khi Host sửa, ít nhất 1 task | 201 data.taskIds, data.createdTasks, data.createdSubtasks |

Task nháp gồm title, description, deadline ISO hoặc null và subtasks [{title}]. Confirm nhận thêm assigneeId UUID hoặc null. Thiếu quyền Host trả 403, người ngoài 404, sai đầu vào 400, file quá lớn 413, chưa cấu hình AI 503. Xem [SDD](../../design/ai.md).

## Trạng thái popup

Khi AI trả danh sách rỗng, Host vẫn ở bước nhập. Khi xác nhận thất bại, giao diện giữ bản nháp. API trả 400 khi xác nhận danh sách rỗng. Các quyết định sản phẩm còn mở tại [OQ-AI-08 đến OQ-AI-13](../../../specs/ai-feature/open-questions.md).

## Future work
Chốt giới hạn văn bản sau trích xuất, quota gọi AI và số task theo Open Questions trước khi mở rộng tải.

[Đặc tả AI](../../../specs/ai-feature/use-cases.md)


### BR-AI-09: Giới hạn tạo nháp

Host có tối đa 3 lượt tích lũy, hồi 1 lượt mỗi 20 giây theo token bucket. Văn bản, PDF và DOCX dùng chung hạn mức theo Host trên mọi nhóm. Chỉ trừ lượt ngay trước khi gọi LLM, kể cả khi provider trả lỗi. Xác nhận lưu không trừ lượt. Khi hết lượt, backend trả 429 với Retry-After theo giây; popup giữ đầu vào, hiển thị đếm ngược màu đỏ trên hàng nút và khóa Generate Suggestions đến hết thời gian chờ.
Bộ đếm nằm trong RAM từng process, mất khi khởi động lại. Giới hạn này độc lập với quota theo ngày trong OQ-AI-07.
