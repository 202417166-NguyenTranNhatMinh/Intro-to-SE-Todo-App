# API task nhóm

Các endpoint yêu cầu cookie `session` hợp lệ và người dùng đã chọn username. Host và Worker đều được xem task và quản lý subtask; chỉ Host được tạo, sửa, giao và xóa task nhóm. Người ngoài nhóm nhận `404`. Response JSON có dạng `{ "status": 200, "message": "Success", "data": ... }`; xóa thành công trả `204` không có body. Đặc tả đầy đủ tại [openapi.yaml](../../openapi/openapi.yaml).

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
- `PATCH /api/groups/:groupId/tasks/:taskId`: Host sửa một hoặc nhiều trường `title`, `description`, `deadline`, `assigneeId` hoặc `assigneeUsername`. Body phải có ít nhất một trường; không gửi đồng thời hai trường assignee. Gửi assignee `null` để bỏ giao. Thành công trả `200` cùng task đã cập nhật; thành viên không phải Host nhận `403`, người ngoài nhóm nhận `404`.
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

Subtask response có `id`, `title`, `status`. Backend kiểm tra task thuộc nhóm và subtask thuộc task tương ứng. API và giao diện bình luận được mô tả trong [comment-api.md](comment-api.md).

## Cập nhật khi đến deadline

`GET /api/groups` trả thêm `stats.nextOverdueDeadline`: deadline sắp tới gần nhất của task chưa Done trong toàn nhóm, hoặc `null`. Màn hình nhóm đặt timer theo deadline này, deadline của các task đang hiện và thời điểm sang ngày theo giờ Việt Nam. Khi timer chạy, frontend cập nhật hiển thị và tải lại dữ liệu nhóm, thống kê và trang task hiện tại; không gọi API theo chu kỳ cố định. Deadline của task Done vẫn ảnh hưởng đến mục Overdue/Upcoming nhưng không làm tăng thống kê task quá hạn.

## Đồng bộ trực tiếp qua SSE

`GET /api/groups/:groupId/events` mở luồng `text/event-stream`, yêu cầu session, username và quyền thành viên nhóm. Server gửi `task.changed` với JSON `{ "type": "task.changed", "groupId": "...", "taskId": "..." }` sau khi tạo, sửa, xóa, đổi trạng thái task hoặc tạo, sửa, xóa subtask thành công. Sự kiện chỉ là tín hiệu: frontend tải lại danh sách task và thống kê qua REST, giữ bộ lọc và trang nếu còn hợp lệ. Task đang mở chat cũng được tải lại; nếu bị xóa, giao diện hiển thị lỗi và nút quay lại.

SSE gửi heartbeat mỗi 25 giây và đóng khi session hết hạn. Frontend đóng stream khi rời nhóm, tự kết nối lại và tải lại dữ liệu để bù thay đổi bị lỡ. Cấu hình proxy phải cho phép streaming và không buffer response. Danh sách kết nối hiện nằm trong bộ nhớ của một backend instance; chạy nhiều instance cần pub/sub dùng chung. Luồng không phát lại lịch sử sự kiện.

Bình luận dùng cùng stream, xem [comment-api.md](comment-api.md). Việc ghi vẫn dùng API REST và giữ các kiểm tra quyền hiện tại.

## Migration

Chạy `npm run db:migrate` trong `backend/`. Migration `009_group_task_importance.sql` chuyển `importance` của task nhóm hiện có về `NULL`, bảo toàn giá trị của task cá nhân và thêm constraint cho hai phạm vi. Không sửa các migration đã áp dụng.

## Task nhóm được giao cho tôi

`GET /api/users/me/group-tasks` lấy task gốc của các nhóm người dùng hiện tại còn tham gia và được giao, kể cả Done. Yêu cầu session và username. Query tùy chọn: `page` (mặc định 1), `startDate`, `endDate` (YYYY-MM-DD, tính cả hai ngày theo UTC+7). Khoảng ngược hoặc ngày sai trả 400. Response data gồm `items` (task nhóm kèm `groupName`) và `pagination: {page, limit, total}`. Mỗi trang 20 task, xếp theo deadline, thời điểm tạo, rồi ID. Task không deadline ở cuối khi không lọc ngày.

`GET /api/users/me/group-tasks/events` mở SSE theo tài khoản trong session, yêu cầu username. Sự kiện `assigned-tasks.changed` chứa `{}`. Sau khi ghi task thành công, backend thông báo người được giao liên quan, gồm cả hai tài khoản khi giao lại. Client tải lại trang và khoảng ngày hiện tại ở nền khi nhận tín hiệu hoặc mở lại kết nối. Stream dùng chung quy tắc heartbeat, hết hạn và giới hạn một backend instance như stream nhóm.

POST, PATCH và DELETE subtask thành công cũng phát `assigned-tasks.changed` tới người được giao task cha (nếu có). Group Tasks tải lại trang hiện tại ở nền, giữ các thẻ đang mở rộng.

Group Tasks tự tính lại hạn tại deadline gần nhất theo [đồng hồ deadline](../../design/deadline-clock.md), giữ bộ lọc và trang hiện tại.


## Optimistic locking cho tiêu đề subtask

Sau migration 013, mỗi subtask nhóm có `titleVersion` bắt đầu từ 1. PATCH đổi tên cần gửi `{title, titleVersion}` từ lúc mở ô sửa. Thiếu phiên bản trả 400. Backend so sánh phiên bản và tăng nó khi đổi tên trong cùng câu UPDATE. PATCH chỉ gửi `{status}` không đổi phiên bản. Nếu tên đã khớp và không cần đổi trạng thái, trả 200 mà không phát thêm SSE. Nếu xung đột trả 409, nếu đã xóa trả 404. Client tải lại task khi gặp 409 và dùng phiên bản vừa được người dùng xem khi chọn Save mine.
