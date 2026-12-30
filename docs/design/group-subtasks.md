# SDD — UC-022: Subtask nhóm

GroupSubtasks trong GroupTasksPage giữ riêng bản đang nhập và phiên bản tiêu đề lúc mở. SSE tải lại danh sách nhưng giữ bản đang gõ. Confirm gửi PATCH theo [hợp đồng API](../api/group/group-task-api.md). Khi gặp 409, tải lại task và hiển thị tên mới dưới ô sửa. Use latest title lấy tên và phiên bản mới. Save mine gửi lại bản đang gõ với phiên bản vừa xem. Migration 013 thêm title_version, chỉ tăng khi tiêu đề thay đổi.

## Xác nhận xóa

Bấm thùng rác đặt deleteId và thay nội dung dòng bằng Delete “…”? cùng Cancel và Delete. Focus ban đầu ở Cancel. Tên dài được rút gọn và có tooltip. Nền dòng đỏ nhạt ở light mode và đỏ sẫm ở dark mode. Nút Delete dùng nền đỏ dịu, chữ tương phản và đậm màu hơn khi hover. Cancel, Esc hoặc bấm ra ngoài hủy trước khi gửi.

Delete khóa thao tác khi chờ phản hồi. Sau 204, tải lại danh sách. Khi SSE cho thấy subtask đang sửa hoặc đang chờ xác nhận bị xóa, hoặc API trả 404 khi lưu hay xóa, hiển thị “This subtask was deleted by another team member.” ở góc dưới bên phải, 14px, độ đậm 500, trong 4 giây rồi mờ dần 300ms. Không báo xóa từ xa khi chính người dùng xóa thành công.

[Xem tiêu chí BR-GRP-21 và BR-GRP-22](../../specs/group-feature/acceptance-criteria.md).
