# Teams và lời mời

## API

Tài liệu này mô tả luồng đang được triển khai. API dùng cookie `session` sau khi đăng nhập bằng Google hoặc email và mật khẩu; người gọi cũng phải chọn username. Các response có dạng `{ "status": number, "message": string, "data": ... }`. Chi tiết contract xem thêm trong OpenAPI tại [OpenAPI](../design/openapi.yaml).

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Yêu cầu cookie `session` hợp lệ (401). Tài khoản chưa chọn username nhận 403.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `POST /api/groups` — Tạo nhóm

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: `{name: string, description?: string}`
- Kết quả: `201 {id: uuid, name: string, description: string, hostId: uuid, createdAt: date-time, updatedAt: date-time}`
- Mã lỗi: 400, 401, 403, 500.

Create request:

```json
{
  "name": "Project Alpha",
  "description": "Optional group description"
}
```

`description` is optional and defaults to an empty string. Group creation returns the created group. The backend stores Host membership as a separate `group_members` row.

```json
{ "name": "Nhóm học tập", "description": "Cùng nhau học tập" }
```

Tên nhóm được loại bỏ khoảng trắng hai đầu và không được để trống. Backend lấy người dùng từ session, tạo nhóm với người đó là host và thêm host vào `group_members` trong cùng một transaction.

Response `201`:

```json
{
  "status": 201,
  "message": "Group created",
  "data": {
    "id": "e2c6b41f-2688-4939-bf5a-08a2863f9e4f",
    "name": "Nhóm học tập",
    "description": "Cùng nhau học tập",
    "hostId": "9d3947fb-5dc7-4d31-a8c1-9525e5c6197f",
    "createdAt": "2026-12-07T10:00:00.000Z",
    "updatedAt": "2026-12-07T10:00:00.000Z"
  }
}
```

### `GET /api/groups` — Liệt kê các nhóm đã tham gia

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 [{id: uuid, name: string, description: string, hostId: uuid, createdAt: date-time, updatedAt: date-time, role: HOST/WORKER, joinedAt: date-time, memberCount: integer, openTaskCount: integer, members: [{id: uuid, username: string/null, displayName: string, avatarUrl: string/null}], stats: {total: integer, done: integer, inProgress: integer, overdue: integer, nextOverdueDeadline: date-time/null, dueToday: integer, doneToday: integer}}]`
- Mã lỗi: 401, 403, 500.

Trả các nhóm user tham gia, role, thời điểm tham gia, số thành viên, số task chưa Done, thống kê task và tối đa ba thành viên tham gia đầu tiên để hiển thị. `stats.nextOverdueDeadline` là deadline sắp tới gần nhất của task chưa Done trong toàn nhóm, hoặc `null`; xem [group-tasks.md](group-tasks.md). `GET /api/invitations/pending/count` trả `{ "count": number }` chỉ tính lời mời Pending chưa hết hạn của tài khoản trong session. Lời mời vẫn được phản hồi qua link email.

There is currently no endpoint to fetch one group by ID, leave a group, delete a group, or transfer Host ownership.

### `POST /api/groups/{groupId}/invitations` — Gửi lời mời theo username

**Quyền:** Host của nhóm.

- Đầu vào: `path: groupId {username: string}`
- Kết quả: `201 {id: uuid, status: PENDING, expiresAt: date-time}`
- Mã lỗi: 400, 401, 403, 404, 409, 500, 503.

Create invitation request:

```json
{
  "username": "worker_name"
}
```

The API resolves the username to an existing account. It does not return the invitee's email to the Host. An invitation expires six days after creation. A second pending invitation to the same user and group is rejected. The token is stored as a hash in the database.

```json
{ "username": "member_name" }
```

Chỉ host của nhóm được mời. Người được mời phải có tài khoản và username; backend tra cứu email từ username và không trả email đó trong response. Người đã là thành viên không thể được mời lại. Lời mời đang chờ và chưa hết hạn cũng không thể gửi lại; sau khi hết hạn, host có thể gửi lời mời mới.

Response `201`:

```json
{
  "status": 201,
  "message": "Invitation sent",
  "data": {
    "id": "b8a4f309-2fb0-4926-ab17-09f117b48518",
    "status": "PENDING",
    "expiresAt": "2026-12-13T10:00:00.000Z"
  }
}
```

Lời mời có hiệu lực 6 ngày. Backend tạo token ngẫu nhiên riêng cho từng lời mời, lưu bản băm SHA-256 trong database và gửi link chứa token qua email. Email gồm link chấp nhận và từ chối; token không được trả cho host trong API response.

### `POST /api/invitations/{token}/respond` — Chấp nhận hoặc từ chối lời mời

**Quyền:** Tài khoản nhận lời mời đã chọn username.

- Đầu vào: `path: token {action: accept/reject}`
- Kết quả: `200 {groupId: uuid, groupName: string, status: ACCEPTED/REJECTED}`
- Mã lỗi: 400, 401, 403, 404, 409, 500.

Respond request:

```json
{
  "action": "accept"
}
```

`action` is `accept` or `reject`; the path token is 64 lowercase hexadecimal characters. Only the invited account can respond. Accepting adds the user to the group. Repeating the same response is idempotent; trying the opposite action after the invitation has been answered returns `409`.

Khi mở link `/invitations/:token?action=accept` hoặc `?action=reject`, frontend kiểm tra phiên đăng nhập. Nếu chưa đăng nhập hoặc chưa chọn username, link được lưu trong `sessionStorage` để tiếp tục sau khi người dùng hoàn tất bước tương ứng trong cùng tab.

Frontend gửi lựa chọn trong body:

```json
{ "action": "accept" }
```

Giá trị `action` là `accept` hoặc `reject`. Backend kiểm tra token, danh tính người được mời và thời hạn. Khi chấp nhận, backend thêm member và cập nhật trạng thái lời mời trong cùng transaction; khi từ chối, trạng thái chuyển thành `REJECTED`. Frontend hiển thị kết quả và liên kết về trang cá nhân.

Response `200` khi chấp nhận:

```json
{
  "status": 200,
  "message": "Invitation processed",
  "data": {
    "groupId": "e2c6b41f-2688-4939-bf5a-08a2863f9e4f",
    "groupName": "Nhóm học tập",
    "status": "ACCEPTED"
  }
}
```

### `GET /api/invitations/pending/count` — Đếm lời mời còn hiệu lực

**Quyền:** Người dùng đã đăng nhập và chọn username.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 {count: integer}`
- Mã lỗi: 401, 403, 500.

Khi người dùng bấm biểu tượng thông báo trên thanh điều hướng, frontend gọi API đếm và hiển thị kết quả trong popup. Popup hướng dẫn người dùng kiểm tra email; không có danh sách hoặc nút phản hồi lời mời trong ứng dụng. Mở lại popup sẽ tải lại số lượng.

There are currently no endpoints to list invitations, revoke an invitation, or resend an unexpired pending invitation.

## Technical

Khi đã vào nhóm, xem [task, phân quyền và SSE](group-tasks.md), [bình luận](comments.md) và [tạo task bằng AI](ai.md).

**Base path:** `/api`

**Authentication:** the `session` HttpOnly cookie, issued by Google or password sign-in. Group routes also require the signed-in user to have selected a username.

**Canonical contract:** [OpenAPI specification](../design/openapi.yaml)

This document summarizes the Group Mode API currently implemented by the backend. The source of truth for request and response schemas is the backend contract code and the OpenAPI document linked above.

### Quy ước chung

- The backend derives the acting user from the verified session cookie. Clients cannot choose their own user ID or role.
- Group access is limited to the Host and accepted Workers. A caller who is not a member receives `404` for group resources.
- Host-only operations return `403` to a known Worker. Host and Worker can read group tasks, change task status, and manage group task subtasks and comments.
- Group tasks have no `importance` field. Status values are `TODO`, `IN_PROGRESS`, and `DONE`.
- Deadlines are ISO 8601 date-times with an explicit offset, or `null`. The API does not accept date-only strings.
- Success and error JSON responses use `{ "status": number, "message": string, "data": ... }`. Successful deletes and logout return `204` without a response body.
- Validation errors return `400` and may include `data.errors`. Missing/invalid authentication returns `401`; inaccessible resources return `404`; state conflicts return `409`; unexpected errors return a generic `500` response.

### Cấu hình và kiểm thử local

Trong `backend/.env`, cấu hình database, Google OAuth và các biến sau:

```env
FRONTEND_URL=http://localhost:5173
RESEND_API_KEY=re_your_api_key
RESEND_FROM="PulseFlow <onboarding@resend.dev>"
```

Chạy `npm run db:migrate` trong `backend/`, rồi khởi động backend và frontend. Địa chỉ gửi thử của Resend chỉ phù hợp để thử với email của tài khoản Resend; để gửi đến người nhận khác cần cấu hình domain gửi đã được xác thực. Link `localhost` phải được mở trên máy chạy frontend.

Để test bằng Postman:

1. Chuẩn bị hai tài khoản đã chọn username. Đăng nhập host trên trình duyệt và sao chép giá trị cookie `session` vào cookie của Postman cho `localhost`. Không chia sẻ cookie này.
2. Gọi `GET /api/auth/me` để xác nhận session, sau đó tạo nhóm và lưu `data.id`.
3. Gửi lời mời bằng username của tài khoản thứ hai. Với địa chỉ gửi thử ở trên, email của tài khoản được mời phải trùng email đăng ký Resend.
4. Mở link trong email, đăng nhập đúng tài khoản được mời và xác nhận kết quả. Có thể kiểm tra bảng `group_members` và `group_invitations` trong database.
5. Gửi lại lời mời đang chờ để kiểm tra `409`; tạo nhóm mới nếu cần thử lại sau khi đã chấp nhận.

Các lỗi thường gặp: `400` khi request không hợp lệ, `401` khi thiếu session, `403` khi chưa có username hoặc không đủ quyền, `404` khi không tìm thấy nhóm/người dùng/lời mời, `409` khi trạng thái xung đột và `503` khi dịch vụ email chưa cấu hình hoặc gửi thất bại.

### Giới hạn hiện tại

Trang My Teams tải các nhóm thực tế qua API; Host có thể tạo nhóm và mời thành viên bằng các hộp thoại trên trang. Người nhận phản hồi lời mời qua liên kết trong email. Giao diện và API xóa thành viên khỏi nhóm chưa được triển khai.

## Plan

Chỉ áp dụng cho phần còn thiếu của luồng thành viên và lời mời.

- Rời nhóm: bỏ giao các task và xóa membership trong cùng transaction.

### Xem trạng thái và thu hồi lời mời Pending

Khi triển khai, chỉ Host có thể thu hồi lời mời còn Pending. Cách thể hiện lời mời đã thu hồi còn chờ [OQ-GRP-07](../../specs/group-feature/open-questions.md).

Host chưa có màn hình hoặc API xem trạng thái các lời mời đã gửi; chức năng này sẽ được bổ sung sau. Hiện lời mời quá hạn được coi là hết hiệu lực khi kiểm tra thời hạn và không còn được tính vào số lời mời chờ, nhưng bản ghi `PENDING` chỉ được chuyển sang `EXPIRED` khi Host mời lại cùng người vào cùng nhóm. Khi thiết kế chức năng theo dõi trạng thái, cần xử lý sự khác biệt này để lời mời quá hạn được hiển thị chính xác.

Kiểm thử hiện có: [phân quyền, người nhận, hết hạn và rollback khi gửi thư lỗi](../../backend/tests/invitations/invitationIntegration.test.ts). Cần mở rộng kiểm thử khi có API thu hồi.
