# Business Rules: Task chung

Các quy tắc sau áp dụng cho cả task cá nhân và task nhóm. Quyền và cách hiển thị riêng nằm trong [personal](../personal-feature/business-rules.md) và [group](../group-feature/business-rules.md).

- BR-TASK-01: Task có một trong ba trạng thái Todo, In progress hoặc Done.
- BR-TASK-03: Mỗi subtask thuộc đúng một task cha.
- BR-TASK-04: Xóa task cha đồng thời xóa toàn bộ subtask của task đó.
- BR-TASK-05: Task Done vẫn được giữ trong danh sách, không bị xóa khi hoàn thành.
- BR-TASK-06: Deadline có thể ở trong quá khứ.
- BR-TASK-07: Task quá hạn khi chưa Done, có deadline và deadline đã qua. Deadline gồm ngày, giờ và phút; task không có deadline hoặc đã Done không bị tính là quá hạn.
- BR-TASK-08: Người có quyền đổi trạng thái có thể chuyển task theo mọi hướng giữa Todo, In progress và Done.
