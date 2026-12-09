# ERD và trạng thái triển khai

(erd.mmd) phản ánh schema sau khi chạy migrations 001–010. Các entity có hậu tố _PLANNED được giữ từ ERD thiết kế ban đầu cho comment và báo cáo AI: đó là thiết kế dự kiến, chưa có bảng hoặc migration tương ứng. Tên và cấu trúc của chúng có thể thay đổi khi triển khai.

Một số ràng buộc PostgreSQL không thể diễn tả đầy đủ bằng ký hiệu ERD:

- Tasks thuộc đúng một phạm vi: task cá nhân có owner_user_id; task nhóm có group_id. Chỉ task nhóm có thể có assignee_id.
- (group_id, assignee_id) là khóa ngoại kép tham chiếu group_members(group_id, user_id); khi membership bị xóa thì assignee_id được đặt thành NULL.
- Importance bắt buộc cho task cá nhân và phải là NULL cho task nhóm.
- Username có thể NULL trước khi được chọn, hợp lệ theo ^[a-z0-9_]{3,30}$, và được bảo vệ bởi unique index cho các giá trị khác NULL.
- Mỗi cặp nhóm và người nhận chỉ có tối đa một invitation có trạng thái PENDING; lời mời hết hạn được chuyển trạng thái trước khi tạo lời mời thay thế.
- Xóa nhóm sẽ xóa các member của nhóm đó, invitation và task nhóm; xóa task xóa subtask.
