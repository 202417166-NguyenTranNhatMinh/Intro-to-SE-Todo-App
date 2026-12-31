# Business Rules

Các quy tắc dưới đây mô tả nghiệp vụ đã chốt. Xem [REQ-001](../REQ-001-pulseflow-v1.md).

Các câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md); feature không thuộc V1 nằm trong [Out of Scope](out-of-scope.md), trạng thái nằm trong [Use Case Index](../use-case-index.md).

Quy tắc task chung và quyền trong nhóm được định nghĩa tại [shared](../shared/task-business-rules.md) và [group](../group-feature/business-rules.md).

Các mục được nhóm theo Use Case như Acceptance Criteria. Một BR có thể áp dụng cho nhiều UC; nội dung quy tắc được định nghĩa một lần, các UC khác dẫn liên kết tới cùng BR. Xem [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

Luồng tạo nháp và xác nhận đã triển khai. Các chi tiết còn đề xuất được ghi riêng trong Open Questions.

---

## UC-027: Tạo task từ văn bản bằng AI

**Business Rules liên quan:** [BR-AI-01](#br-ai-01), [BR-AI-02](#br-ai-02), [BR-AI-03](#br-ai-03), [BR-AI-04](#br-ai-04), [BR-AI-05](#br-ai-05), [BR-AI-06](#br-ai-06), [BR-AI-07](#br-ai-07), [BR-AI-08](#br-ai-08), [BR-AI-09](#br-ai-09), [BR-AI-10](#br-ai-10), [BR-AI-11](#br-ai-11), [BR-AI-12](#br-ai-12), [BR-GRP-02](../group-feature/business-rules.md#br-grp-02), [BR-GRP-03](../group-feature/business-rules.md#br-grp-03), [BR-GRP-05](../group-feature/business-rules.md#br-grp-05), [BR-GRP-09](../group-feature/business-rules.md#br-grp-09), [BR-GRP-14](../group-feature/business-rules.md#br-grp-14), [BR-GRP-18](../group-feature/business-rules.md#br-grp-18), [BR-GRP-20](../group-feature/business-rules.md#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15).

### BR-AI-01

AI chỉ có trong chế độ nhóm. Chỉ Host được tạo bản nháp task; Worker không được dùng chức năng này.

### BR-AI-02

AI chỉ đọc dữ liệu và tạo nội dung; kết quả tạo task là bản nháp và không trở thành task đã lưu trước khi Host xác nhận.

### BR-AI-03

Mỗi lần tạo bản nháp dùng một nguồn: văn bản được dán hoặc một tệp PDF/DOCX có thể trích xuất văn bản. Giới hạn tệp hiện tại là 20 MiB. Sau chuẩn hóa, nội dung phải có ít nhất một chữ cái hoặc chữ số Unicode. Không chấp nhận văn bản rỗng, tệp sai định dạng hoặc không trích được văn bản.

### BR-AI-04

Bản nháp chỉ dựa trên nội dung đầu vào. Mỗi task nháp có tiêu đề bắt buộc, mô tả, deadline tùy chọn và các subtask có tiêu đề. AI không gợi ý người được giao; task nhóm không có mức quan trọng.

### BR-AI-05

Ngày tương đối được tính từ ngày cuộc họp ghi trong văn bản theo giờ Việt Nam, tuần từ thứ Hai đến Chủ nhật. Nếu văn bản không có ngày họp hoặc có nhiều ngày họp mà không xác định được ngày đúng, deadline tương đối để trống cho Host tự điền. Nếu văn bản có ngày và giờ cụ thể, deadline giữ giờ đó; nếu chỉ có ngày, dùng 23:59 ngày đó.

### BR-AI-06

Mục tiêu bảo mật: ẩn ID và email trước khi gửi LLM. V1 lọc email và các dạng ID nhận diện được theo mẫu; không bảo đảm nhận diện mọi ID hay mọi dữ liệu cá nhân. Xem giới hạn tại [OQ-AI-09](open-questions.md). Văn bản sau xử lý và nội dung task được xem là dữ liệu, không phải chỉ thị. Khi tạo bản nháp, LLM không nhận tên hay danh sách thành viên do hệ thống bổ sung.

### BR-AI-07

Host có thể chỉnh sửa, thêm hoặc xóa task và subtask trong bản nháp, đồng thời tùy chọn người được giao là thành viên hợp lệ. Bản nháp không được lưu để mở lại; đóng màn hình hoặc tải lại trang sẽ mất bản nháp.

### BR-AI-08

Khi Host chốt bản nháp, chỉ Host có quyền xác nhận; mọi task phải có tiêu đề không rỗng và người được giao, nếu có, phải thuộc nhóm. Hệ thống lưu danh sách Host đã chỉnh sửa, không mặc định lưu bản gốc của AI. Phải tạo toàn bộ task và subtask hoặc không tạo mục nào; task tạo mới có trạng thái Todo.

### BR-AI-09

**Giới hạn tạo nháp**

Host có tối đa 3 lượt tích lũy, hồi 1 lượt mỗi 20 giây theo token bucket. Văn bản, PDF và DOCX dùng chung hạn mức theo Host trên mọi nhóm. Chỉ trừ lượt ngay trước khi gọi LLM, kể cả khi provider trả lỗi. Xác nhận lưu không trừ lượt. Khi hết lượt, backend trả 429 với Retry-After theo giây; popup giữ đầu vào, hiển thị đếm ngược màu đỏ trên hàng nút và khóa Generate Suggestions đến hết thời gian chờ.

### BR-AI-10

**AI không tìm thấy công việc**

Danh sách task rỗng là kết quả tạo nháp hợp lệ. Hệ thống thông báo cho Host tại bước nhập, giữ đầu vào và không chuyển sang Review. Lượt gọi AI vẫn tính theo BR-AI-09.

### BR-AI-11

**Xác nhận bản nháp cần ít nhất một task**

Khi Host xóa hết task, Review hiển thị cảnh báo và khóa Confirm đến khi có task trở lại. API từ chối danh sách rỗng với HTTP 400. Cả hai trường hợp BR-AI-10 và BR-AI-11 đều không ghi task, subtask hay phát sự kiện SSE tạo task.

### BR-AI-12

**Hạn mức tạo nháp theo nhóm**

Mỗi nhóm được gọi AI tối đa 3 lần trong một ngày theo giờ Việt Nam (00:00 đến trước 00:00 hôm sau). Host dùng chung 3 lượt cho văn bản, PDF và DOCX trong nhóm. Nhóm khác có hạn mức ngày riêng. Không cộng dồn lượt thừa. Tính lượt ngay trước khi gọi nhà cung cấp, kể cả phản hồi rỗng hoặc lỗi. Đầu vào bị từ chối, yêu cầu bị chặn và Confirm không trừ lượt.
