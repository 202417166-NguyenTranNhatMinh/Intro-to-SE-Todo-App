# Use Cases: Personal

- **Business Rules:** [personal](business-rules.md), [task chung](../shared/task-business-rules.md).
- **Tiêu chí chấp nhận:** [acceptance-criteria.md](acceptance-criteria.md).
- **Danh mục use case:** [use-case-index.md](../use-case-index.md). UC-003 và UC-007 được mô tả riêng theo phạm vi cá nhân và nhóm.

## UC-002: Quản lý task cá nhân

**Liên quan:** US-03 đến US-06 · BR-TASK-01 đến BR-TASK-06

1. Người dùng nhập tiêu đề, mô tả, deadline và mức quan trọng, mặc định Normal.
2. Hệ thống kiểm tra tiêu đề không rỗng và tạo task Todo.
3. Task xuất hiện theo cách xem hiện tại (UC-003).

Người dùng có thể sửa hoặc xóa task và quản lý subtask. Xóa task xóa các subtask của task đó. Task không tồn tại hoặc không thuộc người dùng thì bị từ chối truy cập. Deadline trong quá khứ vẫn hợp lệ.

## UC-003: Xem danh sách task cá nhân

**Liên quan:** US-07 đến US-10 · BR-TASK-05, BR-TASK-07, BR-TASK-09 đến BR-TASK-14

1. Hệ thống tải task cá nhân của người dùng và sắp xếp theo cách xem đã lưu, mặc định theo mức quan trọng.
2. Task chưa Done được hiển thị trước; task Done ở phần riêng phía sau và được gạch ngang. Deadline của task quá hạn được hiển thị bằng màu khác.
3. Người dùng có thể chuyển giữa cách xem theo mức quan trọng và thời gian; lựa chọn được ghi nhớ theo tài khoản.
4. Khi deadline đã qua, task chưa Done trở thành quá hạn và chuyển nhóm theo cách xem. Danh sách rỗng hiển thị trạng thái trống.

Các quy tắc chi tiết về thứ tự và quá hạn nằm trong Business Rules. Danh sách cá nhân không có lọc hoặc tìm kiếm.

## UC-007: Đổi trạng thái task cá nhân

**Liên quan:** US-11 · BR-TASK-01, BR-TASK-05, BR-TASK-07, BR-TASK-08, BR-TASK-12

1. Chủ task chọn Todo, In progress hoặc Done.
2. Hệ thống kiểm tra quyền sở hữu và cập nhật trạng thái.
3. Task Done xuống phần Done; khi mở lại, task trở về vị trí theo cách xem. Task chưa Done có deadline đã qua là quá hạn.

Người dùng khác không được đổi trạng thái task cá nhân này.

## UC-013: Xem task cá nhân trên Calendar

**Tác nhân:** Người dùng đã đăng nhập.

1. Người dùng mở Calendar và chọn cách xem Day, Week hoặc Month.
2. Calendar hiển thị các task cá nhân có deadline theo ngày giờ Việt Nam; task không có deadline không xuất hiện trên lịch.
3. Người dùng chọn task để xem thông tin trong popup chỉ đọc. Khi một ô không hiện hết task, người dùng chọn View all để xem toàn bộ task trong ô và chọn từng task.
4. Khi tạo, sửa, xóa hoặc đổi trạng thái task cá nhân thành công, Calendar phản ánh dữ liệu tương ứng khi được xem trong cùng phiên.

Muốn sửa task hiện có, người dùng thực hiện tại My Tasks. Task Todo, In progress và Done được phân biệt bằng màu; Day at a glance thể hiện số task đến hạn, đã Done và quá hạn của ngày được chọn.
