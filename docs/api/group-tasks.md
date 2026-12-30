# Task và subtask nhóm

## API

Các endpoint yêu cầu cookie `session` hợp lệ và người dùng đã chọn username. Host và Worker đều được xem task và quản lý subtask; chỉ Host được tạo, sửa, giao và xóa task nhóm. Người ngoài nhóm nhận `404`. Response JSON có dạng `{ "status": 200, "message": "Success", "data": ... }`; xóa thành công trả `204` không có body. Đặc tả đầy đủ tại [openapi.yaml](../design/openapi.yaml).

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Yêu cầu cookie `session` hợp lệ (401). Tài khoản chưa chọn username nhận 403.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `GET /api/users/me/group-tasks/events` — Theo dõi thay đổi task được giao

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 assigned-tasks.changed → {}`
- Mã lỗi: 401, 403, 500.

### `GET /api/users/me/group-tasks` — Xem task được giao trên tất cả nhóm

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `query: startDate?, endDate?, page?`
- Kết quả: `200 {items: [{id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}, {groupName: string}], pagination: {page: integer, limit: 20, total: integer}}`
- Mã lỗi: 400, 401, 403, 500.

Lấy task gốc của các nhóm người dùng hiện tại còn tham gia và được giao, kể cả Done. Yêu cầu session và username. Query tùy chọn: `page` (mặc định 1), `startDate`, `endDate` (YYYY-MM-DD, tính cả hai ngày theo UTC+7). Khoảng ngược hoặc ngày sai trả 400. Response data gồm `items` (task nhóm kèm `groupName`) và `pagination: {page, limit, total}`. Mỗi trang 20 task, xếp theo deadline, thời điểm tạo, rồi ID. Task không deadline ở cuối khi không lọc ngày.

### `GET /api/groups/{groupId}/members` — Liệt kê thành viên để chọn người nhận

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId`
- Kết quả: `200 [{id: uuid, username: string, displayName: string, avatarUrl: string/null, role: HOST/WORKER}]`
- Mã lỗi: 400, 401, 403, 404, 500.

Trả toàn bộ thành viên đã tham gia, gồm Host, để frontend hiển thị username trong dropdown. Người dùng chọn từ danh sách, không cần nhập chữ. Response gồm `id`, `username`, `displayName`, `avatarUrl`, `role`; không trả email. Frontend tự thêm lựa chọn **None**, không phải một thành viên.

### `GET /api/groups/{groupId}/tasks` — Lọc và phân trang task trong nhóm

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId; query: status?, assigneeId?, assigneeUsername?, page?, limit?`
- Kết quả: `200 {items: [{id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}], pagination: {page: integer, limit: integer, total: integer}}`
- Mã lỗi: 400, 401, 403, 404, 500.

#### Bộ lọc và phân trang

- `status`: `TODO`, `IN_PROGRESS`, or `DONE`;
- `assigneeId`: a member UUID or `unassigned`;
- `assigneeUsername`: normalized username matched literally. The literal unassigned here is a username. Use `assigneeId=unassigned` to select unassigned tasks;
- `page`: positive integer, default `1`;
- `limit`: integer from `1` to `100`, default `20`.

Provided filters are combined with AND. The response data contains `items` and `pagination` (`page`, `limit`, `total`). Tasks are ordered by deadline ascending, with tasks that have no deadline last; creation time and ID break ties.

The list API does not currently support date-range or text-search filters.

Danh sách phân trang. Bộ lọc tùy chọn: `status`, `assigneeUsername` (username chính xác, không phân biệt hoa thường), `assigneeId` (UUID hoặc `unassigned`), `page` và `limit`. Task được xếp theo deadline tăng dần bất kể trạng thái; không deadline nằm cuối.

Ví dụ lọc task chưa giao: `GET /api/groups/:groupId/tasks?assigneeId=unassigned`. Username `unassigned` vẫn có thể được tìm riêng bằng `assigneeUsername=unassigned`.

Dropdown lọc có các lựa chọn **All**, **Unassigned** và username của từng thành viên. Chọn All thì bỏ tham số assignee; chọn Unassigned gửi `assigneeId=unassigned`; chọn một thành viên gửi `assigneeId` là `id` tương ứng.

### `POST /api/groups/{groupId}/tasks` — Tạo task và giao việc

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId {title: string, description?: string/null, deadline?: date-time/null, assigneeId?: uuid/null, assigneeUsername?: string/null}`
- Kết quả: `201 {id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}`
- Mã lỗi: 400, 401, 403, 404, 500.

Create request example:

```json
{
  "title": "Prepare the demo",
  "description": "Review the release checklist",
  "deadline": "2026-12-10T17:00:00+07:00",
  "assigneeUsername": "worker_name"
}
```

`title` is required. `description` and `deadline` are optional; both can be set to `null`. An assignee can be selected with `assigneeId` or `assigneeUsername`, but not both. The selected user must be a member of this group. Omit the assignee to leave the task unassigned; use `null` to clear an assignment when updating.

Ví dụ khác theo username:

```json
{
  "title": "Viết báo cáo",
  "description": "Tổng hợp kết quả",
  "deadline": "2026-12-20T18:00:00+07:00",
  "assigneeUsername": "minh"
}
```

Chỉ `title` bắt buộc. Khi chọn một thành viên, frontend có thể gửi `assigneeId` bằng `id` của lựa chọn (hoặc `assigneeUsername` bằng username trả về); không gửi đồng thời hai field. Người dùng không cần nhập ID. Chọn **None** khi tạo: bỏ qua assignee hoặc gửi `assigneeId: null`. Chọn None khi sửa: gửi `assigneeId: null` để bỏ giao. Chỉ thành viên hiện tại của nhóm mới được giao. Deadline là thời điểm ISO 8601 có timezone hoặc `null`.

### `GET /api/groups/{groupId}/tasks/{taskId}` — Xem chi tiết task

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId`
- Kết quả: `200 {id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}`
- Mã lỗi: 400, 401, 403, 404, 500.

### `PATCH /api/groups/{groupId}/tasks/{taskId}` — Sửa thông tin hoặc giao lại task

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId, taskId {title?: string, description?: string/null, deadline?: date-time/null, assigneeId?: uuid/null, assigneeUsername?: string/null}`
- Kết quả: `200 {id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}`
- Mã lỗi: 400, 401, 403, 404, 500.

Host sửa một hoặc nhiều trường `title`, `description`, `deadline`, `assigneeId` hoặc `assigneeUsername`. Body phải có ít nhất một trường; không gửi đồng thời hai trường assignee. Gửi assignee `null` để bỏ giao. Thành công trả `200` cùng task đã cập nhật; thành viên không phải Host nhận `403`, người ngoài nhóm nhận `404`.

### `DELETE /api/groups/{groupId}/tasks/{taskId}` — Xóa task và dữ liệu phụ thuộc

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId, taskId`
- Kết quả: `204 Không có body`
- Mã lỗi: 400, 401, 403, 404, 500.

Host xóa task và các subtask.

### `PATCH /api/groups/{groupId}/tasks/{taskId}/status` — Đổi trạng thái task

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId {status: TODO/IN_PROGRESS/DONE}`
- Kết quả: `200 {id: uuid, groupId: uuid, title: string, description: string/null, status: TODO/IN_PROGRESS/DONE, deadline: date-time/null, isOverdue: boolean, assignee: {id: uuid, username: string, displayName: string, avatarUrl: string/null}/null, subtasks: [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}], createdAt: date-time, updatedAt: date-time}`
- Mã lỗi: 400, 401, 403, 404, 500.

Task status is set through the status endpoint:

```json
{
  "status": "IN_PROGRESS"
}
```

Mọi thành viên đổi trạng thái bằng `{ "status": "TODO" | "IN_PROGRESS" | "DONE" }`.

### `GET /api/groups/{groupId}/tasks/{taskId}/subtasks` — Liệt kê subtask

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId`
- Kết quả: `200 [{id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}]`
- Mã lỗi: 400, 401, 403, 404, 500.

Mọi thành viên đều có thể quản lý subtask, kể cả khi task cha được giao cho người khác.

### `POST /api/groups/{groupId}/tasks/{taskId}/subtasks` — Thêm subtask

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId {title: string}`
- Kết quả: `201 {id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}`
- Mã lỗi: 400, 401, 403, 404, 500.

Create request:

```json
{
  "title": "Confirm the test data"
}
```

`{ "title": "Kiểm tra số liệu" }`; trạng thái ban đầu `TODO`.

### `PATCH /api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` — Xem một subtask

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId, subtaskId {titleVersion?: integer, title?: string, status?: TODO/IN_PROGRESS/DONE}`
- Kết quả: `200 {id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}`
- Mã lỗi: 400, 401, 403, 404, 409, 500.

Khi đổi tiêu đề gửi cả title và titleVersion. Khi chỉ đổi trạng thái chỉ gửi status. Nếu phiên bản cũ nhưng kết quả đã trùng thì trả 200. Nếu task hoặc subtask đã bị xóa trả 404; xung đột tiêu đề trả 409.

Chi tiết subtask.

### `GET /api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` — Sửa tiêu đề hoặc trạng thái subtask

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId, subtaskId`
- Kết quả: `200 {id: uuid, title: string, titleVersion: integer, status: TODO/IN_PROGRESS/DONE}`
- Mã lỗi: 400, 401, 403, 404, 500.

Updating a title requires the current `titleVersion` so concurrent title edits can be detected:

```json
{
  "title": "Confirm test data",
  "titleVersion": 1
}
```

Status-only updates accept `{ "status": "DONE" }`. A stale edit returns `409` unless its requested title and any requested status already match the stored values. Both Host and Worker can use these endpoints.

Sửa `title`, `status` hoặc cả hai. Khi gửi `title` phải kèm `titleVersion` lấy lúc mở ô sửa. Chỉ cập nhật trạng thái thì bỏ qua phiên bản.

### `DELETE /api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` — Xóa subtask

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId, taskId, subtaskId`
- Kết quả: `204 Không có body`
- Mã lỗi: 400, 401, 403, 404, 500.

### `GET /api/groups/{groupId}/events` — Theo dõi thay đổi task và bình luận của nhóm

**Quyền:** Host hoặc Worker trong nhóm.

- Đầu vào: `path: groupId`
- Kết quả: `200 task.changed / comment.created → {type, groupId, taskId}`
- Mã lỗi: 400, 401, 403, 404, 500.

The endpoint uses the authenticated session cookie and returns an SSE stream with heartbeat comments. The stream closes when the session expires or the client disconnects. Events are scoped to the group.

## Technical

### Dữ liệu task và subtask

Task responses include `id`, `groupId`, `title`, `description`, `status`, `deadline`, `isOverdue`, `assignee`, `subtasks`, `createdAt`, and `updatedAt`. Each subtask includes `id`, `title`, `titleVersion`, and `status`. `isOverdue` is true only when a non-Done task's deadline has passed.

Task nhóm không có mức quan trọng: `importance` trong database là `NULL` và không xuất hiện trong response. Response task có `assignee` (chứa username, không chứa email) và `subtasks`.

Subtask response có `id`, `title`, `titleVersion`, `status`. Backend kiểm tra task thuộc nhóm và subtask thuộc task tương ứng. API và giao diện bình luận được mô tả trong [comments.md](comments.md).

Danh sách nhóm nhận page từ 1 và limit từ 1 đến 100, mặc định 20. Danh sách cá nhân được giao chỉ nhận startDate, endDate, page (1–100000000), cố định 20 dòng. Cả hai từ chối query lạ. Hai stream trả text/event-stream, không bọc status/message/data. Token hết hạn ngay khi mở stream có thể trả 401 không body.

Xem [API bình luận](comments.md) và [API AI](ai.md) để biết các thao tác khác cũng phát sự kiện nhóm.

### Cập nhật khi đến deadline

Trả thêm `stats.nextOverdueDeadline`: deadline sắp tới gần nhất của task chưa Done trong toàn nhóm, hoặc `null`. Màn hình nhóm đặt timer theo deadline này, deadline của các task đang hiện và thời điểm sang ngày theo giờ Việt Nam. Khi timer chạy, frontend cập nhật hiển thị và tải lại dữ liệu nhóm, thống kê và trang task hiện tại; không gọi API theo chu kỳ cố định. Deadline của task Done vẫn ảnh hưởng đến mục Overdue/Upcoming nhưng không làm tăng thống kê task quá hạn.

### Đồng bộ trực tiếp qua SSE

Stream của nhóm mở luồng `text/event-stream`, yêu cầu session, username và quyền thành viên nhóm. Server gửi `task.changed` với JSON `{ "type": "task.changed", "groupId": "...", "taskId": "..." }` sau khi tạo, sửa, xóa, đổi trạng thái task hoặc tạo, sửa, xóa subtask thành công. Sự kiện chỉ là tín hiệu: frontend tải lại danh sách task và thống kê qua REST, giữ bộ lọc và trang nếu còn hợp lệ. Task đang mở chat cũng được tải lại; nếu bị xóa, giao diện hiển thị lỗi và nút quay lại.

SSE gửi heartbeat mỗi 25 giây và đóng khi session hết hạn. Frontend đóng stream khi rời nhóm, tự kết nối lại và tải lại dữ liệu để bù thay đổi bị lỡ. Cấu hình proxy phải cho phép streaming và không buffer response. Danh sách kết nối hiện nằm trong bộ nhớ của một backend instance; chạy nhiều instance cần pub/sub dùng chung. Luồng không phát lại lịch sử sự kiện.

Bình luận dùng cùng stream, xem [comments.md](comments.md). Việc ghi vẫn dùng API REST và giữ các kiểm tra quyền hiện tại.

### SSE của người được giao

Stream cá nhân mở SSE theo tài khoản trong session, yêu cầu username. Sự kiện `assigned-tasks.changed` chứa `{}`. Sau khi ghi task thành công, backend thông báo người được giao liên quan, gồm cả hai tài khoản khi giao lại. Client tải lại trang và khoảng ngày hiện tại ở nền khi nhận tín hiệu hoặc mở lại kết nối. Stream dùng chung quy tắc heartbeat, hết hạn và giới hạn một backend instance như stream nhóm.

POST, PATCH và DELETE subtask thành công cũng phát `assigned-tasks.changed` tới người được giao task cha (nếu có). Group Tasks tải lại trang hiện tại ở nền, giữ các thẻ đang mở rộng.

### Migration

Chạy `npm run db:migrate` trong `backend/`. Migration `009_group_task_importance.sql` chuyển `importance` của task nhóm hiện có về `NULL`, bảo toàn giá trị của task cá nhân và thêm constraint cho hai phạm vi. Không sửa các migration đã áp dụng.

Group Tasks tự tính lại hạn tại deadline gần nhất theo [đồng hồ deadline](#đồng-hồ-deadline), giữ bộ lọc và trang hiện tại.

### Optimistic locking cho tiêu đề subtask

Sau migration 013, mỗi subtask nhóm có `titleVersion` bắt đầu từ 1. PATCH đổi tên cần gửi `{title, titleVersion}` từ lúc mở ô sửa. Thiếu phiên bản trả 400. Backend so sánh phiên bản và tăng nó khi đổi tên trong cùng câu UPDATE. PATCH chỉ gửi `{status}` không đổi phiên bản. Nếu tên đã khớp và không cần đổi trạng thái, trả 200 mà không phát thêm SSE. Nếu xung đột trả 409, nếu đã xóa trả 404. Client tải lại task khi gặp 409 và dùng phiên bản vừa được người dùng xem khi chọn Save mine.

GroupSubtasks trong GroupTasksPage giữ riêng bản đang nhập và phiên bản tiêu đề lúc mở. SSE tải lại danh sách nhưng giữ bản đang gõ. Confirm gửi PATCH theo [hợp đồng API](group-tasks.md). Khi gặp 409, tải lại task và hiển thị tên mới dưới ô sửa. Use latest title lấy tên và phiên bản mới. Save mine gửi lại bản đang gõ với phiên bản vừa xem. Migration 013 thêm title_version, chỉ tăng khi tiêu đề thay đổi.

### Xác nhận xóa

Bấm thùng rác đặt deleteId và thay nội dung dòng bằng Delete “…”? cùng Cancel và Delete. Focus ban đầu ở Cancel. Tên dài được rút gọn và có tooltip. Nền dòng đỏ nhạt ở light mode và đỏ sẫm ở dark mode. Nút Delete dùng nền đỏ dịu, chữ tương phản và đậm màu hơn khi hover. Cancel, Esc hoặc bấm ra ngoài hủy trước khi gửi.

Delete khóa thao tác khi chờ phản hồi. Sau 204, tải lại danh sách. Khi SSE cho thấy subtask đang sửa hoặc đang chờ xác nhận bị xóa, hoặc API trả 404 khi lưu hay xóa, hiển thị “This subtask was deleted by another team member.” ở góc dưới bên phải, 14px, độ đậm 500, trong 4 giây rồi mờ dần 300ms. Không báo xóa từ xa khi chính người dùng xóa thành công.

[Xem tiêu chí BR-GRP-21 và BR-GRP-22](../../specs/group-feature/acceptance-criteria.md).

### Đồng hồ deadline

My Tasks gọi useTaskDeadlineClock trong useTasks. Group Tasks và phần task nhóm trên Calendar gọi cùng hook trong useReferencedGroupTasks. Calendar kết hợp hai nguồn sau khi tính hạn. Màu thẻ và số Overdue dùng chung isOverdue (BR-TASK-07).

Mỗi danh sách đặt một setTimeout tại deadline gần nhất + 1 ms theo UTC+7. Khi timer chạy, evaluateTaskTiming tính lại toàn bộ danh sách, gồm cả task trùng hạn. React hủy timer cũ và đặt lại khi dữ liệu thay đổi, kể cả sau SSE. Khi tab hiện lại hoặc cửa sổ nhận focus, tính lại để bù thời gian trình duyệt tạm ngừng. Không gọi API cho mỗi nhịp đồng hồ. Task Done và task thiếu deadline không kích hoạt timer.

Trang từng nhóm dùng clockTick và nextOverdueDeadline để đồng bộ thêm thống kê toàn nhóm qua REST. Đồng hồ phút trên Calendar chỉ phục vụ thời gian hiện tại.

Kiểm tra: mở đồng thời Group Tasks và Calendar, để hai task cùng hạn đi qua deadline. Kiểm tra màu đỏ, bộ đếm, task Done vẫn xanh và trường hợp đổi deadline bằng SSE trước khi timer cũ chạy.

## Plan

Nhắc việc qua email (UC-024): cần lưu lịch sử gửi theo task để kiểm tra khoảng cách giữa hai lần gửi. Chưa có endpoint gửi nhắc việc.
