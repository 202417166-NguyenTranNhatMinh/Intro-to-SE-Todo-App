# Câu hỏi mở và phạm vi tương lai

## Câu hỏi mở

1. Subtask trong task nhóm: đề xuất Host tạo, sửa, xóa (như một phần của sửa task), mọi thành viên đổi được trạng thái subtask (cùng tinh thần với trạng thái task). Cần xác nhận; BR-TASK-03 áp dụng cho cả hai chế độ nhưng chưa có luật nhóm.
2. Host rời nhóm hoặc xóa nhóm thì xử lý thế nào? Host có xóa được thành viên không?
3. Mời username đã là thành viên: API hiện từ chối; xác nhận chính sách sản phẩm. Lời mời Pending chưa hết hạn không gửi lại.
4. Xóa task nhóm giữ ảnh chụp task trong báo cáo đã lưu (để báo cáo sau nhận ra task bị xóa): xác nhận lại.
5. Đổi người được giao không được tính là thay đổi khi kiểm tra "chưa có gì mới" (BR-AI-11), nhưng báo cáo lại hiển thị số việc của từng thành viên, số task chưa giao và tên người đảm nhận trong gợi ý. Báo cáo cũ có thể hiển thị thông tin đã cũ.

## Out of Scope

- Quản lý tài liệu đính kèm (BR-DOC-DEF-01).
- Giới hạn số lượt dùng AI mỗi ngày.
- Nhiều Host trong một nhóm.
- Bình luận trả lời lồng nhau, sửa lịch sử bình luận, thông báo thời gian thực.

## Business Rules deferred

- BR-DOC-DEF-01: Document attachments for tasks and groups. Not decided yet; the spec marks it as optional.
