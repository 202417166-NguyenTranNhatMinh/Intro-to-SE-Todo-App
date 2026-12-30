# My Tasks

## API

Các endpoint yêu cầu cookie `session` sau khi đăng nhập bằng Google hoặc email và mật khẩu và tài khoản đã chọn username. Tài khoản chưa chọn username nhận lỗi 403. JSON dùng `{ "status", "message", "data" }`; lỗi validation có `data.errors` gồm `field` và `message`. Xem chi tiết trong [OpenAPI](../design/openapi.yaml).

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Yêu cầu cookie `session` hợp lệ (401). Tài khoản chưa chọn username nhận 403.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `GET /api/tasks` — Xem task cá nhân và subtask

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 [{id: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, importance: NORMAL/IMPORTANT, deadline: date-time/null, isOverdue: boolean, createdAt: date-time, updatedAt: date-time, subtasks: [{id: uuid, title: string, status: TODO/IN_PROGRESS/DONE}]}]`
- Mã lỗi: 401, 403, 500.

Lấy task cá nhân cùng subtask; task chưa Done xếp theo deadline, task Done sau cùng theo lần cập nhật.

### `POST /api/tasks` — Tạo task kèm subtask

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `{title: string, description?: string/null, importance?: NORMAL/IMPORTANT, deadline?: date-time/null, subtasks?: [{id?: uuid, title: string, status?: TODO/IN_PROGRESS/DONE}]}`
- Kết quả: `201 {id: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, importance: NORMAL/IMPORTANT, deadline: date-time/null, isOverdue: boolean, createdAt: date-time, updatedAt: date-time, subtasks: [{id: uuid, title: string, status: TODO/IN_PROGRESS/DONE}]}`
- Mã lỗi: 400, 401, 403, 500.

Tạo task Todo và subtask trong một transaction; importance mặc định `NORMAL`.

Ví dụ tạo task:

```json
{
  "title": "Hoàn thành bài tập",
  "description": "Bài tập lớn",
  "importance": "IMPORTANT",
  "deadline": "2026-12-05T14:30:00+07:00",
  "subtasks": [{ "title": "Đọc đề", "status": "TODO" }]
}
```

### `GET /api/tasks/{id}` — Xem chi tiết task

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `path: id`
- Kết quả: `200 {id: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, importance: NORMAL/IMPORTANT, deadline: date-time/null, isOverdue: boolean, createdAt: date-time, updatedAt: date-time, subtasks: [{id: uuid, title: string, status: TODO/IN_PROGRESS/DONE}]}`
- Mã lỗi: 400, 401, 403, 404, 500.

### `PATCH /api/tasks/{id}` — Sửa task và danh sách subtask

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `path: id {title?: string, description?: string/null, status?: TODO/IN_PROGRESS/DONE, importance?: NORMAL/IMPORTANT, deadline?: date-time/null, subtasks?: [{id?: uuid, title: string, status?: TODO/IN_PROGRESS/DONE}]}`
- Kết quả: `200 {id: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, importance: NORMAL/IMPORTANT, deadline: date-time/null, isOverdue: boolean, createdAt: date-time, updatedAt: date-time, subtasks: [{id: uuid, title: string, status: TODO/IN_PROGRESS/DONE}]}`
- Mã lỗi: 400, 401, 403, 404, 500.

Khi PATCH, nếu gửi `subtasks`, danh sách đó thay thế toàn bộ subtask hiện tại trong cùng transaction. Subtask đã có phải kèm `id`; subtask mới không gửi `id`. API từ chối ID không thuộc task, dữ liệu không hợp lệ và trường không được phép cập nhật.

### `DELETE /api/tasks/{id}` — Xóa task cá nhân

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `path: id`
- Kết quả: `204 Không có body`
- Mã lỗi: 400, 401, 403, 404, 500.

### `PATCH /api/tasks/personal-view` — Lưu chế độ xem My Tasks

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `{personalView: IMPORTANCE/TIME}`
- Kết quả: `200 {personalView: IMPORTANCE/TIME}`
- Mã lỗi: 400, 401, 403, 500.

Lưu `{ "personalView": "IMPORTANCE" | "TIME" }` vào tài khoản; `GET /api/auth/me` trả lại lựa chọn này.

## Technical

Deadline là ISO 8601 kèm offset, ví dụ `2026-12-05T14:30:00+07:00`; `null` nghĩa là không có deadline. Khi UI chỉ chọn ngày, UI gửi 23:59 giờ Việt Nam. Task quá hạn sau thời điểm deadline và chưa Done.

Task mới không nhận ID subtask, mặc định status TODO và importance NORMAL. PATCH cần ít nhất một trường. Mỗi ID subtask chỉ xuất hiện một lần và phải thuộc task đang sửa, nếu sai trả 400. Deadline có múi giờ, cho phép null.

UI hiển thị hai cách xem và tự cập nhật nhóm theo deadline. Task cá nhân không có lọc hoặc tìm kiếm.

### Lưu ý về request đồng thời(race condition-out-of-order responses, stale response overwrite)

Hiện frontend cập nhật state task sau khi API thành công, nhưng chưa xếp hàng các request sửa cùng task. Nếu nhiều request chạy đồng thời, response có thể về khác thứ tự và khiến state tạm thời không khớp database. Việc gửi lại danh sách subtask cũ cũng có thể ghi đè thay đổi vừa lưu.

Hàng đợi frontend chỉ điều phối trong một tab. Để phát hiện xung đột giữa nhiều tab hoặc thiết bị, cần cân nhắc thêm version/optimistic locking ở backend.

### Đồng hồ deadline

My Tasks gọi useTaskDeadlineClock trong useTasks. Group Tasks và phần task nhóm trên Calendar gọi cùng hook trong useReferencedGroupTasks. Calendar kết hợp hai nguồn sau khi tính hạn. Màu thẻ và số Overdue dùng chung isOverdue (BR-TASK-07).

Mỗi danh sách đặt một setTimeout tại deadline gần nhất + 1 ms theo UTC+7. Khi timer chạy, evaluateTaskTiming tính lại toàn bộ danh sách, gồm cả task trùng hạn. React hủy timer cũ và đặt lại khi dữ liệu thay đổi, kể cả sau SSE. Khi tab hiện lại hoặc cửa sổ nhận focus, tính lại để bù thời gian trình duyệt tạm ngừng. Không gọi API cho mỗi nhịp đồng hồ. Task Done và task thiếu deadline không kích hoạt timer.

Trang từng nhóm dùng clockTick và nextOverdueDeadline để đồng bộ thêm thống kê toàn nhóm qua REST. Đồng hồ phút trên Calendar chỉ phục vụ thời gian hiện tại.

Kiểm tra: mở đồng thời Group Tasks và Calendar, để hai task cùng hạn đi qua deadline. Kiểm tra màu đỏ, bộ đếm, task Done vẫn xanh và trường hợp đổi deadline bằng SSE trước khi timer cũ chạy.
