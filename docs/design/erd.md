# ERD và trạng thái triển khai

[Mã Mermaid của ERD](erd.mmd) phản ánh schema sau khi chạy migrations 001–011 và giữ `reminder_logs_PLANNED` cho tính năng nhắc việc. Bảng này là thiết kế dự kiến, chưa có migration; tên và cấu trúc có thể thay đổi khi triển khai.

Một số ràng buộc PostgreSQL không thể diễn tả đầy đủ bằng ký hiệu ERD:

- Tasks thuộc đúng một phạm vi: task cá nhân có owner_user_id; task nhóm có group_id. Chỉ task nhóm có thể có assignee_id.
- (group_id, assignee_id) là khóa ngoại kép tham chiếu group_members(group_id, user_id); khi membership bị xóa thì assignee_id được đặt thành NULL.
- Importance bắt buộc cho task cá nhân và phải là NULL cho task nhóm.
- Username có thể NULL trước khi được chọn, hợp lệ theo ^[a-z0-9_]{3,30}$, và được bảo vệ bởi unique index cho các giá trị khác NULL.
- Mỗi cặp nhóm và người nhận chỉ có tối đa một invitation có trạng thái PENDING; lời mời hết hạn được chuyển trạng thái trước khi tạo lời mời thay thế.
- Xóa nhóm xóa các bản ghi thành viên của nhóm, invitation và task nhóm; tài khoản người dùng vẫn được giữ. Xóa task xóa subtask và comment.
- Khi triển khai nhắc việc, lịch sử nhắc việc dự kiến thuộc task và bị xóa khi task bị xóa; xem [Business Rules nhóm](../../specs/group-feature/business-rules.md).
