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

API tạo nháp từ văn bản hoặc tệp trả 200 với `data.tasks: []` khi AI không tìm thấy công việc. Popup giữ đầu vào và gợi ý bổ sung chi tiết. Nếu Host xóa hết task ở Review, popup cảnh báo và khóa Confirm. API confirm trả 400 nếu nhận `tasks: []`. Khi xác nhận thất bại, giao diện giữ bản nháp. Xem [các quyết định còn mở](../../../specs/ai-feature/open-questions.md).

## Future work
Chốt giới hạn văn bản sau trích xuất, và số task theo Open Questions trước khi mở rộng tải.

[Đặc tả AI](../../../specs/ai-feature/use-cases.md)


### BR-AI-09: Giới hạn tạo nháp

Host có tối đa 3 lượt tích lũy, hồi 1 lượt mỗi 20 giây theo token bucket. Văn bản, PDF và DOCX dùng chung hạn mức theo Host trên mọi nhóm. Chỉ trừ lượt ngay trước khi gọi LLM, kể cả khi provider trả lỗi. Xác nhận lưu không trừ lượt. Khi hết lượt, backend trả 429 với Retry-After theo giây; popup giữ đầu vào, hiển thị đếm ngược màu đỏ trên hàng nút và khóa Generate Suggestions đến hết thời gian chờ.
Bộ đếm nằm trong RAM từng process, mất khi khởi động lại. Giới hạn này độc lập với hạn mức nhóm tại BR-AI-12.


### BR-AI-12: Hạn mức tạo nháp theo nhóm

Mỗi nhóm được gọi AI tối đa 3 lần trong một ngày theo giờ Việt Nam (00:00 đến trước 00:00 hôm sau). Host dùng chung 3 lượt cho văn bản, PDF và DOCX trong nhóm. Nhóm khác có hạn mức ngày riêng. Không cộng dồn lượt thừa. Tính lượt ngay trước khi gọi nhà cung cấp, kể cả phản hồi rỗng hoặc lỗi. Đầu vào bị từ chối, yêu cầu bị chặn và Confirm không trừ lượt.

Migration 014 tạo group_ai_usage, một dòng cho mỗi nhóm. PostgreSQL dùng INSERT ... ON CONFLICT DO UPDATE với điều kiện calls < 3 trong cùng ngày hoặc đặt lại 1 khi sang ngày mới. Lượt ngày được lưu độc lập với process. Nếu không đặt được lượt ngày, hoàn lại token ngắn hạn. Khi cả hai giới hạn cùng chặn, ưu tiên thông báo hạn mức ngày.

HTTP 429 trả X-AI-Limit: daily và Retry-After theo giây tới nửa đêm. Popup giữ đầu vào, khóa Generate Suggestions đến hết thời gian chờ và hiện “This team has used all 3 AI requests for today. Try again at midnight (UTC+7).” phía trên hàng nút, 14px, độ đậm 600, đỏ đậm ở light mode và đỏ nhạt ở dark mode.
