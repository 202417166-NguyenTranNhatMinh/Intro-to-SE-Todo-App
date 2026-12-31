# ERD và trạng thái triển khai

[Mã Mermaid của ERD](erd.mmd) chỉ phản ánh schema đã triển khai sau khi chạy migrations 001–015. Tính năng nhắc việc chưa triển khai vẫn được theo dõi trong [Future Development của REQ-001](../../specs/REQ-001-pulseflow-v1.md#future-development--ngoài-phạm-vi-v1).

Một số ràng buộc PostgreSQL không thể diễn tả đầy đủ bằng ký hiệu ERD:

- Theo [migration 012](../../backend/db/migrations/012_password_auth.sql), mỗi user có đúng một trong hai trường `google_id` và `password_hash` khác NULL (CHECK `users_single_provider`). Khóa chính vẫn là `users.id`.
- Email duy nhất theo `lower(trim(email))` qua index `users_email_canonical`.
- UC-028/UC-035: `pending_registrations` lưu email chuẩn hóa (PK), tên, password hash, verification digest duy nhất và hạn 30 phút. Bảng này độc lập, không có FK tới `users` vì tài khoản chưa tồn tại. Xác minh tiêu thụ bản ghi và tạo `users` nguyên tử. `users.email_verified_at` lưu thời điểm xác minh mới; tài khoản cũ có thể NULL.
- UC-029/UC-037: `reset_digest` là SHA-256 của token đặt lại mật khẩu, duy nhất khi có giá trị. `reset_expires_at` lưu hạn dùng. Cả hai cho phép NULL và được xóa khi đặt lại thành công. Xem [SDD Auth](../api/auth.md).
- Tasks thuộc đúng một phạm vi: task cá nhân có owner_user_id; task nhóm có group_id. Chỉ task nhóm có thể có assignee_id.
- (group_id, assignee_id) là khóa ngoại kép tham chiếu group_members(group_id, user_id); khi membership bị xóa thì assignee_id được đặt thành NULL.
- Importance bắt buộc cho task cá nhân và phải là NULL cho task nhóm.
- Username có thể NULL trước khi được chọn, hợp lệ theo ^[a-z0-9_]{3,30}$, và được bảo vệ bởi unique index cho các giá trị khác NULL.
- Mỗi cặp nhóm và người nhận chỉ có tối đa một invitation có trạng thái PENDING; lời mời hết hạn được chuyển trạng thái trước khi tạo lời mời thay thế.
- Xóa nhóm xóa các bản ghi thành viên của nhóm, invitation và task nhóm; tài khoản người dùng vẫn được giữ. Xóa task xóa subtask và comment.
