# Entity Model — PulseFlow V1

Mô hình nghiệp vụ hiện tại tương ứng với 9 bảng sau migrations 001–015. Xem [ERD](../docs/design/erd.md), [ERD Mermaid](../docs/design/erd.mmd) và [REQ-001](REQ-001-pulseflow-v1.md). Các thuộc tính dưới đây dùng tên tương ứng schema; PK, FK, kiểu dữ liệu và ràng buộc chi tiết nằm trong migration.

## Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| Host | Người tạo nhóm, là thành viên đầu tiên và Host duy nhất; mời thành viên, CRUD/giao task, dùng AI. |
| Worker | Thành viên không phải Host; xem task, đổi trạng thái, quản lý subtask và bình luận trên mọi task của nhóm. |
| Người được giao | Một thành viên (bao gồm Host) được giao trách nhiệm chính; không cấp thêm quyền. |
| Task đang mở | Task Todo hoặc In progress. |
| Quá hạn | Task chưa Done có deadline đã qua theo UTC+7; task Done hoặc thiếu deadline không tính quá hạn. |

## Các entity lưu trong PostgreSQL

### User — `users`

- Định danh: `id` (PK); `google_id` hoặc `password_hash` khác NULL, đúng một phương thức.
- Thông tin: `email` duy nhất theo lower(trim(email)), `display_name`, `avatar_url` có thể NULL, `username` có thể NULL trước onboarding, duy nhất và lưu chữ thường.
- Xác thực: `email_verified_at` có thể NULL với tài khoản cũ; `reset_digest`, `reset_expires_at` có thể NULL, dùng cho đặt lại mật khẩu.
- Tùy chọn: `personal_view` (IMPORTANCE hoặc TIME, mặc định IMPORTANCE).
- `created_at`, `updated_at`. Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới.

### Pending Registration — `pending_registrations`

- `email` chuẩn hóa (PK), `display_name`, `password_hash`, `verification_digest` duy nhất (SHA-256), `expires_at` (30 phút).
- Không liên kết FK tới User: User chưa được tạo. Xác minh hợp lệ tiêu thụ bản ghi và tạo User nguyên tử; sau khi hết hạn, đăng ký lại thay thế thông tin chờ. Không gửi lại link; lỗi gửi email gỡ bản ghi chờ để đăng ký lại.

### Group — `groups`

- `id`, `name` bắt buộc, `description` (mặc định chuỗi rỗng), `host_id` tham chiếu User, `created_at`, `updated_at`.
- Một Host duy nhất, nhiều Membership, Invitation và Group Task. Vai trò không phải bảng riêng: Host được xác định theo host_id.

### Membership — `group_members`

- Khóa chính kép (`group_id`, `user_id`) đồng thời tham chiếu Group và User; `joined_at`.
- Host có membership lúc tạo nhóm; người được mời có membership khi chấp nhận lời mời. Không có membership cho lời mời chưa chấp nhận.

### Invitation — `group_invitations`

- `id`, `group_id`, `invited_user_id`, `status` (PENDING, ACCEPTED, REJECTED, EXPIRED), `token_hash` duy nhất, `created_at`, `expires_at` (6 ngày), `responded_at` có thể NULL.
- Mỗi nhóm/người nhận tối đa một lời mời trạng thái PENDING; lời mời hết hạn được đánh dấu EXPIRED trước khi mời thay thế. Lời mời hết hiệu lực theo thời điểm hết hạn dù trạng thái lưu vẫn PENDING. Chỉ đúng người được mời được phản hồi.

### Task — `tasks`

- `id`, `title`, `description` tùy chọn, `due_at` tùy chọn, `status` (TODO, IN_PROGRESS, DONE), `importance`, `created_at`, `updated_at`.
- Task thuộc đúng một phạm vi: `owner_user_id` (cá nhân) hoặc `group_id` (nhóm). Chỉ task nhóm có `assignee_id` tùy chọn tham chiếu thành viên của chính nhóm; chỉ task cá nhân có importance NORMAL/IMPORTANT (mặc định NORMAL).
- Task có nhiều subtask; task nhóm có nhiều comment. Xóa task xóa subtask và comment. Task Done vẫn được giữ, có thể mở lại.

### Subtask — `subtasks`

- `id`, `task_id` tham chiếu Task, `title`, `status` (TODO, IN_PROGRESS, DONE), `created_at`, `updated_at`, `title_version` mặc định 1.
- Thuộc đúng một task cha. Task cá nhân dùng checkbox Todo/Done; task nhóm hỗ trợ sửa tiêu đề có kiểm tra phiên bản. Đổi trạng thái không tăng title_version; API cá nhân không yêu cầu phiên bản này. Xem [BR-GRP-12/21/22](group-feature/business-rules.md).

### Comment — `comments`

- `id`, `task_id` tham chiếu task nhóm, `author_id` tham chiếu User, `content`, `created_at`.
- Người gửi là thành viên hợp lệ khi bình luận; mọi thành viên gửi được trên bất kỳ task nào của nhóm. Không hỗ trợ sửa, xóa riêng hoặc trả lời lồng nhau trong V1.

### Group AI Usage — `group_ai_usage`

- `group_id` (PK, FK), `usage_day` (ngày UTC+7), `calls` từ 1 đến 3.
- Mỗi nhóm có tối đa một bản ghi; tạo ở lượt đầu và dùng lại khi sang ngày mới. Xóa nhóm xóa bản ghi theo FK. Token bucket theo Host nằm trong RAM, không phải bảng riêng ([BR-AI-09, BR-AI-12](ai-feature/business-rules.md)).

## Quan hệ tóm tắt

- User 1 — 0..n Group (Host); User 1 — 0..n Membership; Group 1 — 1..n Membership.
- Group 1 — 0..n Invitation; User 1 — 0..n Invitation (người nhận).
- User 1 — 0..n Task cá nhân; Group 1 — 0..n Task nhóm; mỗi task thuộc đúng một trong hai phạm vi. Task nhóm có 0..1 người được giao (Membership).
- Task 1 — 0..n Subtask; Task nhóm 1 — 0..n Comment; User 1 — 0..n Comment (tác giả).
- Group 1 — 0..1 Group AI Usage; Pending Registration độc lập.

## Đối tượng không lưu thành bảng

- **Session:** JWT chứa định danh User và hạn 7 ngày trong cookie HttpOnly. Logout chỉ xóa cookie hiện tại; token đã sao chép không bị thu hồi trước khi hết hạn.
- **AI Draft:** danh sách task/subtask (tiêu đề, mô tả, deadline tùy chọn, Host có thể chọn người giao) tồn tại trong popup, không có bảng lưu nháp hay file/văn bản gốc. Confirm tạo các task Todo và subtask trong một transaction; đóng màn hình hoặc tải lại thì mất nháp.
- **Theme:** Light/Dark lưu trong localStorage theo user và trình duyệt, không có bảng Settings. Tài liệu Help & Docs là dữ liệu tích hợp frontend.

ReminderLog, task định kỳ và các chức năng quản lý lời mời đi chưa có entity triển khai; xem [Future Development](REQ-001-pulseflow-v1.md#future-development--ngoài-phạm-vi-v1).
