# Business Rules: Task chung

Các quy tắc sau áp dụng cho cả task cá nhân và task nhóm. Quyền và cách hiển thị riêng nằm trong [personal](../personal-feature/business-rules.md) và [group](../group-feature/business-rules.md).

Các BR dưới đây dùng chung cho nhiều Use Case; mapping được quản lý tại [Requirements Index](../requirements-index.md).

### BR-TASK-01

Task có một trong ba trạng thái Todo, In progress hoặc Done.

### BR-TASK-03

Mỗi subtask thuộc đúng một task cha.

### BR-TASK-04

Xóa task cha đồng thời xóa toàn bộ subtask của task đó.

### BR-TASK-05

Task Done vẫn được giữ trong danh sách, không bị xóa khi hoàn thành.

### BR-TASK-06

Deadline có thể ở trong quá khứ.

### BR-TASK-07

Task quá hạn khi chưa Done, có deadline và deadline đã qua. Deadline gồm ngày, giờ và phút; task không có deadline hoặc đã Done không bị tính là quá hạn.

### BR-TASK-08

Người có quyền đổi trạng thái có thể chuyển task theo mọi hướng giữa Todo, In progress và Done.

### BR-TASK-15

Khi người dùng chọn ngày nhưng không chọn giờ deadline trong UI, sử dụng 23:59 ngày đó theo UTC+7. Không chọn ngày thì deadline là NULL. API nhận deadline kèm múi giờ.

### BR-TASK-16

Danh sách task đang mở tính lại tình trạng quá hạn khi thời điểm deadline đi qua; không cần thao tác nhắc việc qua email. Calendar làm mới tình trạng theo chu kỳ khi đang mở và khi dữ liệu thay đổi.
