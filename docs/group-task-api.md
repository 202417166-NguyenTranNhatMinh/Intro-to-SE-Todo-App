# API task nhóm

Các endpoint yêu cầu cookie `session` hợp lệ và người dùng đã chọn username. Host và Worker đều được xem task và quản lý subtask; chỉ Host được tạo, sửa, giao và xóa task nhóm. Người ngoài nhóm nhận `404`. Response JSON có dạng `{ "status": 200, "message": "Success", "data": ... }`; xóa thành công trả `204` không có body. Đặc tả đầy đủ tại [openapi.yaml](openapi.yaml).

## Thành viên và giao việc

`GET /api/groups/:groupId/members` trả toàn bộ thành viên đã tham gia, gồm Host, để frontend hiển thị username trong dropdown. Người dùng chọn từ danh sách, không cần nhập chữ. Response gồm `id`, `username`, `displayName`, `avatarUrl`, `role`; không trả email. Frontend tự thêm lựa chọn **None**, không phải một thành viên.

Host tạo task bằng `POST /api/groups/:groupId/tasks`:

```json
{
  "title": "Viết báo cáo",
  "description": "Tổng hợp kết quả",
  "deadline": "2026-12-20T18:00:00+07:00",
  "assigneeUsername": "minh"
}
```

Chỉ `title` bắt buộc. Khi chọn một thành viên, frontend có thể gửi `assigneeId` bằng `id` của lựa chọn (hoặc `assigneeUsername` bằng username trả về); không gửi đồng thời hai field. Người dùng không cần nhập ID. Chọn **None** khi tạo: bỏ qua assignee hoặc gửi `assigneeId: null`. Chọn None khi sửa: gửi `assigneeId: null` để bỏ giao. Chỉ thành viên hiện tại của nhóm mới được giao. Deadline là thời điểm ISO 8601 có timezone hoặc `null`.

Task nhóm không có mức quan trọng: `importance` trong database là `NULL` và không xuất hiện trong response. Response task có `assignee` (chứa username, không chứa email) và `subtasks`.

## Danh sách và trạng thái

- `GET /api/groups/:groupId/tasks`: danh sách phân trang. Bộ lọc tùy chọn: `status`, `assigneeUsername` (username chính xác, không phân biệt hoa thường), `assigneeId` (UUID hoặc `unassigned`), `page` và `limit`. Task được xếp theo deadline tăng dần bất kể trạng thái; không deadline nằm cuối.
- `GET /api/groups/:groupId/tasks/:taskId`: chi tiết task.
- `PATCH /api/groups/:groupId/tasks/:taskId/status`: mọi thành viên đổi trạng thái bằng `{ "status": "TODO" | "IN_PROGRESS" | "DONE" }`.
- `DELETE /api/groups/:groupId/tasks/:taskId`: Host xóa task và các subtask.

Ví dụ lọc task chưa giao: `GET /api/groups/:groupId/tasks?assigneeId=unassigned`. Username `unassigned` vẫn có thể được tìm riêng bằng `assigneeUsername=unassigned`.

Dropdown lọc có các lựa chọn **All**, **Unassigned** và username của từng thành viên. Chọn All thì bỏ tham số assignee; chọn Unassigned gửi `assigneeId=unassigned`; chọn một thành viên gửi `assigneeId` là `id` tương ứng.

## Subtask

Các API sau áp dụng cho mọi thành viên của nhóm, kể cả người không được giao task cha:

- `GET /api/groups/:groupId/tasks/:taskId/subtasks`: danh sách.
- `POST /api/groups/:groupId/tasks/:taskId/subtasks`: `{ "title": "Kiểm tra số liệu" }`; trạng thái ban đầu `TODO`.
- `GET /api/groups/:groupId/tasks/:taskId/subtasks/:subtaskId`: chi tiết subtask.
- `PATCH /api/groups/:groupId/tasks/:taskId/subtasks/:subtaskId`: sửa `title`, `status` hoặc cả hai.
- `DELETE /api/groups/:groupId/tasks/:taskId/subtasks/:subtaskId`: xóa subtask.

Subtask response có `id`, `title`, `status`. Backend kiểm tra task thuộc nhóm và subtask thuộc task tương ứng. Bình luận chưa được triển khai; giao diện team chat hiện có chưa kết nối API hoặc lưu dữ liệu.

## Future work: đồng bộ giữa các thành viên

Hiện tại, sau khi một thành viên thêm, sửa hoặc xóa task hay subtask, màn hình của người đó tải lại dữ liệu từ API sau khi thao tác thành công. Màn hình của các thành viên khác đang mở cùng nhóm không tự nhận thay đổi; họ cần tải lại dữ liệu, chẳng hạn bằng cách reload trang, đổi bộ lọc hoặc chuyển trang.

Trong tương lai, có thể bổ sung đồng bộ theo thời gian thực bằng WebSocket hoặc Server-Sent Events. Backend thông báo thay đổi cho các thành viên có quyền truy cập nhóm; frontend cập nhật dữ liệu hoặc tải lại trang task hiện tại, vẫn giữ bộ lọc và phân trang. Cần xử lý kết nối lại và đồng bộ dữ liệu sau khi mất kết nối. Đây là hướng cân nhắc, chưa được triển khai.

## Migration

Chạy `npm run db:migrate` trong `backend/`. Migration `009_group_task_importance.sql` chuyển `importance` của task nhóm hiện có về `NULL`, bảo toàn giá trị của task cá nhân và thêm constraint cho hai phạm vi. Không sửa các migration đã áp dụng.
