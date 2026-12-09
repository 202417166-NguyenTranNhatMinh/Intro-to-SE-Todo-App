# Personal task API

Các endpoint yêu cầu cookie `session` sau khi đăng nhập Google và tài khoản đã chọn username. Tài khoản chưa chọn username nhận lỗi 403. JSON dùng `{ "status", "message", "data" }`; lỗi validation có `data.errors` gồm `field` và `message`. Xem chi tiết trong [OpenAPI](openapi.yaml).

- `GET /api/tasks`: lấy task cá nhân cùng subtask; task chưa Done xếp theo deadline, task Done sau cùng theo lần cập nhật.
- `POST /api/tasks`: tạo task Todo và subtask trong một transaction; importance mặc định `NORMAL`.
- `GET /api/tasks/:id`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`: xem, sửa, xóa task của chính mình; xóa task xóa subtask.
- `PATCH /api/tasks/personal-view`: lưu `{ "personalView": "IMPORTANCE" | "TIME" }` vào tài khoản; `GET /api/auth/me` trả lại lựa chọn này.

Deadline là ISO 8601 kèm offset, ví dụ `2026-12-05T14:30:00+07:00`; `null` nghĩa là không có deadline. Khi UI chỉ chọn ngày, UI gửi 23:59 giờ Việt Nam. Task quá hạn sau thời điểm deadline và chưa Done.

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

Khi PATCH, nếu gửi `subtasks`, danh sách đó thay thế toàn bộ subtask hiện tại trong cùng transaction. Subtask đã có phải kèm `id`; subtask mới không gửi `id`. API từ chối ID không thuộc task, dữ liệu không hợp lệ và trường không được phép cập nhật.

UI hiển thị hai cách xem và tự cập nhật nhóm theo deadline. Task cá nhân không có lọc hoặc tìm kiếm.

## Lưu ý về request đồng thời

Hiện frontend cập nhật state task sau khi API thành công, nhưng chưa xếp hàng các request sửa cùng task. Nếu nhiều request chạy đồng thời, response có thể về khác thứ tự và khiến state tạm thời không khớp database. Việc gửi lại danh sách subtask cũ cũng có thể ghi đè thay đổi vừa lưu.

**Hướng cân nhắc, chưa triển khai:** xếp hàng request theo từng task ID trong frontend. Các thao tác trên cùng task được gửi lần lượt và lấy dữ liệu mới nhất khi xử lý; các task khác nhau vẫn có thể được cập nhật song song. Cần xác định cách báo lỗi và xử lý thao tác tiếp theo khi một request thất bại. State chính chỉ cập nhật sau khi API thành công.

Hàng đợi frontend chỉ điều phối trong một tab. Để phát hiện xung đột giữa nhiều tab hoặc thiết bị, cần cân nhắc thêm version/optimistic locking ở backend.
