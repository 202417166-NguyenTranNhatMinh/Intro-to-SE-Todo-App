# AI Task Suggestion

## API

Host tạo bản nháp từ văn bản hoặc tài liệu và xác nhận sau khi chỉnh sửa. Phản hồi dùng status/message/data. Xem [UC-027](../../specs/ai-feature/use-cases.md).

Body dạng đối tượng dùng JSON, riêng upload dùng multipart/form-data. Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Yêu cầu cookie `session` hợp lệ (401). Tài khoản chưa chọn username nhận 403.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `POST /api/groups/{groupId}/ai/draft/text` — Tạo nháp từ văn bản

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId {text: string}`
- Kết quả: `200 {tasks: [{title: string, description: string/null, deadline: date-time/null, subtasks: [{title: string}]}]}`
- Mã lỗi: 400, 401, 403, 404, 429, 500, 503.

Text draft request:

```json
{
  "text": "Meeting notes and action items..."
}
```

### `POST /api/groups/{groupId}/ai/draft/file` — Tạo nháp từ PDF hoặc DOCX

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId; multipart/form-data {file: binary}`
- Kết quả: `200 {tasks: [{title: string, description: string/null, deadline: date-time/null, subtasks: [{title: string}]}]}`
- Mã lỗi: 400, 401, 403, 404, 413, 429, 500, 503.

Gửi một tệp PDF hoặc DOCX tối đa 20 MiB trong trường `file` (multipart/form-data).

### `POST /api/groups/{groupId}/ai/confirm` — Xác nhận và lưu bản đã chỉnh sửa

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId {tasks: [{title: string, description?: string/null, deadline?: date-time/null, assigneeId?: uuid/null, subtasks?: [{title: string}]}]}`
- Kết quả: `201 {taskIds: [uuid], createdTasks: integer, createdSubtasks: integer}`
- Mã lỗi: 400, 401, 403, 404, 500.

#### Xử lý lỗi tạo nháp

- 400: dữ liệu sai, file không đọc được hoặc không có chữ hay số. 413: file lớn hơn 20 MiB. 503: provider lỗi hoặc phản hồi không thể sử dụng. Mảng tasks rỗng hợp lệ vẫn trả 200.
- 429: đọc `Retry-After` và `data.retryAfter` theo giây. Nếu chạm hạn mức ngày có thêm `X-AI-Limit: daily` và `data.limit: "daily"`. Giới hạn ngắn hạn chỉ có retryAfter trong data.
- Confirm trả 400 khi danh sách rỗng hoặc assignee không thuộc nhóm. Confirm không trừ lượt và không chịu giới hạn tạo nháp.

Host xác nhận ít nhất một task. Backend lưu toàn bộ task và subtask trong cùng transaction.

## Technical

Task nháp gồm title, description, deadline ISO hoặc null và subtasks [{title}]. Confirm nhận thêm assigneeId UUID hoặc null. Thiếu quyền Host trả 403, người ngoài 404, sai đầu vào 400, file quá lớn 413, chưa cấu hình AI 503. Xem [Technical](#technical).

Phản hồi khi thiếu cấu hình AI, lỗi kết nối hoặc dữ liệu từ provider không hợp lệ là 503. Ví dụ quota ngày: `{"status":429,"message":"This team has used all 3 AI requests for today.","data":{"retryAfter":3600,"limit":"daily"}}`.

Bản nháp chỉ tồn tại trong bộ nhớ. Khi xác nhận, backend kiểm tra tiêu đề, deadline, subtask và tư cách thành viên của người được giao trước khi lưu. Xem [OpenAPI](../design/openapi.yaml) và [các giới hạn còn chờ chốt](../../specs/ai-feature/open-questions.md#oq-ai-08-giới-hạn-đầu-vào-và-số-task-cho-ai-tạo-task-là-bao-nhiêu).

Chạy `npm ci` tại backend. 20 MiB là giới hạn tệp tải lên, không phải giới hạn độ dài văn bản sau trích xuất. Gemini là mặc định. Chỉ cần cấu hình AI_API_KEY và AI_MODEL (nếu dùng OpenAI, thêm AI_PROVIDER=openai) trong backend/.env rồi restart. Chỉ Host có session và username. Không đưa khóa lên frontend.

### Trạng thái popup

API tạo nháp từ văn bản hoặc tệp trả 200 với `data.tasks: []` khi AI không tìm thấy công việc. Popup giữ đầu vào và gợi ý bổ sung chi tiết. Nếu Host xóa hết task ở Review, popup cảnh báo và khóa Confirm. API confirm trả 400 nếu nhận `tasks: []`. Khi xác nhận thất bại, giao diện giữ bản nháp. Xem [các quyết định còn mở](../../specs/ai-feature/open-questions.md).

Các service của tính năng nằm trong [backend/src/services/ai/](../../backend/src/services/ai).

GroupTasksPage mở AiTaskSuggestionModal cho Host theo groupId. Bước Input chọn Paste Text hoặc Upload File. Bước Review giữ draft trong React state; đổi nhóm tạo lại modal. Back cho phép Resume draft; tạo nháp mới cần xác nhận thay thế. Host sửa tiêu đề, mô tả, deadline UTC+7, người nhận và subtask. Chỉ Confirm & Create mới ghi DB.

### Hai trường hợp danh sách task rỗng

- **Input (BR-AI-10):** API tạo nháp trả 200 với `data.tasks: []`. AiTaskSuggestionModal giữ văn bản hoặc tệp đã chọn và hướng dẫn bổ sung nội dung ngay tại Input. Lượt gọi LLM vẫn tính theo BR-AI-09.
- **Review (BR-AI-11):** Khi Host xóa task cuối, popup hiện “Add at least one task to enable Confirm.” phía trên hàng nút, dùng màu vàng theo theme và `role="status"`. Confirm bị khóa nên không gửi yêu cầu lưu. + Add Task ẩn cảnh báo và bật lại Confirm, Back quay về Input. Nếu gọi trực tiếp với danh sách rỗng, API confirm trả 400 trước khi ghi DB. Cả hai luồng đều không phát SSE.

Xem [AC-027-25 và AC-027-28](../../specs/ai-feature/acceptance-criteria.md).

### Xử lý phía backend

aiRoutes → aiController → documentService (PDF.js hoặc Mammoth và Turndown) → aiDraftService → llmService (kiểm tra và che email, ID nhận diện được) → aiOutputValidationService và deadlineService. Văn bản dán bỏ qua bước đọc tệp. Không OCR. Bản nháp không có người được giao do AI chọn.

### Kiểm tra đầu vào trước khi gọi AI

Backend kiểm tra quyền Host và `groupId` dạng UUID. Hai endpoint tạo nháp dùng chung bước kiểm tra văn bản sau khi xử lý nguồn.

| Nguồn | Điều kiện và xử lý |
| --- | --- |
| Văn bản dán | [Schema Zod](../../backend/src/contracts/ai.ts) chỉ nhận đối tượng JSON có trường `text` là chuỗi không rỗng sau khi bỏ khoảng trắng hai đầu. |
| Tệp | [Middleware upload](../../backend/src/middlewares/aiFileUpload.ts) nhận một tệp ở trường `file`, giới hạn 20 MiB (vượt giới hạn trả 413). [documentService](../../backend/src/services/ai/documentService.ts) kiểm tra phần mở rộng và chữ ký đầu tệp: PDF bắt đầu bằng `%PDF-`, DOCX bắt đầu bằng `50 4B 03 04` của ZIP. Chữ ký ZIP chưa đủ chứng minh tệp là DOCX hợp lệ. Tệp phải đọc và trích xuất được văn bản. |
| Cả hai | [validateAiInputText](../../backend/src/services/ai/inputValidationService.ts) yêu cầu chuỗi, chuyển CRLF/CR thành LF, bỏ BOM và ký tự điều khiển ngoại trừ tab và xuống dòng, chuẩn hóa Unicode NFC rồi trim. Phải còn ít nhất một chữ cái hoặc chữ số Unicode. Ví dụ, đầu vào chỉ gồm dấu câu bị từ chối. |

Thiếu nội dung, sai định dạng hoặc không trích được văn bản trả 400. Các lỗi này xảy ra trước khi gọi LLM nên không trừ lượt tạo nháp (BR-AI-09). Sau khi kiểm tra, hệ thống che dữ liệu theo BR-AI-06.

### Che dữ liệu trước khi gọi LLM (BR-AI-06, AC-027-22)

Văn bản dán và Markdown trích từ PDF/DOCX cùng đi qua [prepareAiSourceText](../../backend/src/services/ai/inputValidationService.ts). Sau khi kiểm tra đầu vào, [redactSensitiveInfo](../../backend/src/services/ai/privacyService.ts) thay thế theo thứ tự dưới đây. [llmService](../../backend/src/services/ai/llmService.ts) gửi chuỗi đã lọc trong `sourceDocument`. Hệ thống không bổ sung danh sách thành viên vào prompt.

| Thứ tự | Mẫu nhận diện | Ví dụ trước → sau |
| --- | --- | --- |
| 1 | Email thông dụng, kể cả địa chỉ có dấu chấm, gạch dưới hoặc dấu cộng | `minh+team@example.com` → `[EMAIL]` |
| 2 | UUID dạng 8-4-4-4-12 ký tự thập lục phân | `550e8400-e29b-41d4-a716-446655440000` → `[ID]` |
| 3 | Mã có nhãn, giữ nguyên nhãn và dấu phân cách | `MSSV: 20240001` → `MSSV: [ID]` |
| 4 | 9 hoặc 12 chữ số liền nhau hoặc từng cụm 3 ngăn bởi khoảng trắng, dấu chấm hoặc gạch nối | `001 234 567 890` → `[ID]` |

Nhãn gồm ID, user/group/member/task ID, CCCD, CMND, căn cước (công dân), mã (số) định danh, mã (số) nhân viên, mã (số) sinh viên, MSSV, passport và hộ chiếu. Bộ lọc không phân biệt hoa thường. Sau nhãn cần có `:`, `=`, `#` hoặc từ `là`. Giá trị bắt đầu bằng chữ hoặc số, khớp tối đa 80 ký tự gồm chữ, số và các dấu `._/-`. Mọi giá trị cùng loại dùng chung ký hiệu thay thế.

**Giới hạn:** Bộ lọc có thể bỏ sót `MSSV 20240001` vì thiếu dấu phân cách, hoặc che nhầm mã đơn hàng 9 chữ số. Họ tên, số điện thoại, địa chỉ, mật khẩu và API key không có quy tắc riêng và có thể được gửi nguyên văn nếu xuất hiện trong tài liệu. Ví dụ, `Minh – minh@example.com – 0912345678` trở thành `Minh – [EMAIL] – 0912345678`.

[Kiểm thử bộ lọc](../../backend/tests/ai/privacyService.test.ts) bao gồm văn bản Markdown, giữ nguyên ngày và nội dung task, và lọc lặp lại.

### Kiểm tra đầu ra trước khi hiển thị Review

1. [llmService](../../backend/src/services/ai/llmService.ts) kiểm tra phản hồi của nhà cung cấp và phân tích JSON. Nếu thiếu nội dung, kết quả bị cắt do giới hạn độ dài hoặc JSON không đọc được, backend trả 503. Popup giữ bước Input (AC-027-26).
2. [aiOutputValidationService](../../backend/src/services/ai/aiOutputValidationService.ts) yêu cầu đối tượng có mảng `tasks`. Thiếu mảng hoặc sai kiểu trả 503. `meetingDate` phải đúng dạng YYYY-MM-DD và là ngày có thật, kể cả năm nhuận. Ngày không hợp lệ trở thành `null`.
3. Với từng task và subtask, bỏ mục không phải đối tượng hoặc có tiêu đề không phải chuỗi hay rỗng sau trim. Mô tả và `deadlineText` trống hoặc sai kiểu trở thành `null`. Nếu `subtasks` không phải mảng, dùng `[]`.
4. [deadlineService](../../backend/src/services/ai/deadlineService.ts) xác định hạn từ `deadlineText` và ngày họp. Nếu không xác định được ngày, giờ sai hoặc có cả ngày tuyệt đối lẫn tương đối, trả `null`.
5. [aiDraftService](../../backend/src/services/ai/aiDraftService.ts) chỉ lấy `title`, `description`, `deadline` và `subtasks` cho mỗi task. Không chuyển tiếp người được giao do AI đề xuất. Zod kiểm tra từng task bằng `safeParse`, bỏ mục không đạt rồi kiểm tra toàn bộ phản hồi bằng `parse`. Nếu không còn task hợp lệ, trả 200 với `data.tasks: []` và xử lý theo BR-AI-10.

Kiểm tra cấu trúc không xác minh từng đề xuất có đúng với tài liệu gốc hay không. Host cần xem lại nội dung và deadline trước khi lưu.

### Kiểm tra dữ liệu khi Host xác nhận

[Schema Confirm](../../backend/src/contracts/ai.ts) kiểm tra lại toàn bộ danh sách sau khi Host chỉnh sửa. Phải có ít nhất một task. Tiêu đề task và subtask phải là chuỗi không rỗng sau trim. Nếu có giá trị, deadline phải là ngày giờ ISO hợp lệ kèm múi giờ, assigneeId phải là UUID. Thiếu subtasks thì dùng danh sách rỗng. Trường ngoài schema hoặc một mục sai khiến toàn bộ yêu cầu bị từ chối với 400 trước khi ghi dữ liệu.

aiConfirmService kiểm tra Host, validate danh sách không rỗng. aiConfirmRepo kiểm tra lại Host và thành viên, ghi tasks và subtasks trong cùng transaction. Sau COMMIT, phát task.changed theo task cho nhóm và assigned-tasks.changed một lần cho mỗi assignee khác nhau. Client tải lại dữ liệu theo bộ lọc, trang và khoảng ngày. Rollback không phát sự kiện. Các kết nối SSE nằm trong một process.

Kiểm thử: [AI API](../../backend/tests/ai/aiApiIntegration.test.ts) và [AI File API](../../backend/tests/ai/aiFileApiIntegration.test.ts) dùng LLM giả lập, [comment integration](../../backend/tests/groups/commentIntegration.test.ts) kiểm tra DB và SSE. Xem [API](.).

### Giới hạn tạo nháp

Host có tối đa 3 lượt tích lũy, hồi 1 lượt mỗi 20 giây theo token bucket. Văn bản, PDF và DOCX dùng chung hạn mức theo Host trên mọi nhóm. Chỉ trừ lượt ngay trước khi gọi LLM, kể cả khi provider trả lỗi. Xác nhận lưu không trừ lượt. Khi hết lượt, backend trả 429 với Retry-After theo giây; popup giữ đầu vào, hiển thị đếm ngược màu đỏ trên hàng nút và khóa Generate Suggestions đến hết thời gian chờ.
Bộ đếm nằm trong RAM từng process, mất khi khởi động lại. Giới hạn này độc lập với hạn mức nhóm tại BR-AI-12.

### Hạn mức tạo nháp theo nhóm

Mỗi nhóm được gọi AI tối đa 3 lần trong một ngày theo giờ Việt Nam (00:00 đến trước 00:00 hôm sau). Host dùng chung 3 lượt cho văn bản, PDF và DOCX trong nhóm. Nhóm khác có hạn mức ngày riêng. Không cộng dồn lượt thừa. Tính lượt ngay trước khi gọi nhà cung cấp, kể cả phản hồi rỗng hoặc lỗi. Đầu vào bị từ chối, yêu cầu bị chặn và Confirm không trừ lượt.

Migration 014 tạo group_ai_usage, một dòng cho mỗi nhóm. PostgreSQL dùng INSERT ... ON CONFLICT DO UPDATE với điều kiện calls < 3 trong cùng ngày hoặc đặt lại 1 khi sang ngày mới. Lượt ngày được lưu độc lập với process. Nếu không đặt được lượt ngày, hoàn lại token ngắn hạn. Khi cả hai giới hạn cùng chặn, ưu tiên thông báo hạn mức ngày.

HTTP 429 trả X-AI-Limit: daily và Retry-After theo giây tới nửa đêm. Popup giữ đầu vào, khóa Generate Suggestions đến hết thời gian chờ và hiện “This team has used all 3 AI requests for today. Try again at midnight (UTC+7).” phía trên hàng nút, 14px, độ đậm 600, đỏ đậm ở light mode và đỏ nhạt ở dark mode.
