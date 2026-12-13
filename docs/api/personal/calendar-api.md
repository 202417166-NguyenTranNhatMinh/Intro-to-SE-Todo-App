# Calendar và API task cá nhân

Calendar là một cách hiển thị task cá nhân, không có API hoặc bảng calendar riêng. Dữ liệu task được lấy từ PostgreSQL thông qua các API task cá nhân. Các request yêu cầu cookie `session` hợp lệ; người dùng phải chọn username.

## Tải và đồng bộ task

Sau khi đăng nhập và chọn username, frontend tải danh sách bằng `GET /api/tasks`. My Tasks và Calendar dùng chung state của `TasksProvider` trong phiên hiện tại. Calendar chỉ đưa các task có `deadline` lên lịch, theo ngày và giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7). Task không có deadline vẫn ở My Tasks.

Khi chuyển giữa My Tasks và Calendar trong cùng tab, frontend dùng lại state và không gọi lại API danh sách. Sau khi tạo, sửa hoặc xóa thành công, state chung được cập nhật bằng kết quả API nên cả hai trang cùng phản ánh thay đổi. Tải lại website tạo state mới và tải lại danh sách. State không được chia sẻ giữa các tab hoặc thiết bị; hiện chưa có đồng bộ tức thời qua WebSocket.

## Các thao tác

| Thao tác | API | Cách calendar cập nhật |
| --- | --- | --- |
| Đăng nhập vào khu vực cá nhân | `GET /api/tasks` | Tải task vào state chung cho My Tasks và Calendar. |
| Chuyển giữa My Tasks và Calendar | Không gọi API danh sách | Dùng task đã có trong state chung. |
| Chọn New Task trong calendar | `POST /api/tasks` | Thêm task được backend trả về vào danh sách; nếu có deadline, task xuất hiện trên lịch. |
| Tạo, sửa, xóa task tại My Tasks | `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id` | State chung cập nhật sau khi API thành công; Calendar phản ánh thay đổi khi mở. |
| Xem task trong calendar | Không gọi API riêng | Mở popup chỉ đọc từ dữ liệu task đã tải. Muốn sửa task hiện có, sử dụng My Tasks. |

API task trả JSON dạng `{ "status", "message", "data" }`; API xóa thành công trả `204` không có body. Xem chi tiết request, response và lỗi trong [openapi.yaml](../../openapi/openapi.yaml) và [personal-task-api.md](personal-task-api.md).

## Cách hiển thị

- Calendar có chế độ Day, Week và Month; dấu ngày trên mini calendar biểu thị ngày có task đến hạn.
- Trong Day/Week, mỗi ô giờ hiển thị tối đa ba task. `View all` mở toàn bộ task đến hạn trong giờ đó. Trong Month, `View all` mở toàn bộ task của ngày.
- Màu hiển thị theo trạng thái: Todo màu cam, In progress màu xanh biển, Done màu xanh lá. Popup chi tiết chỉ đọc.
- Day at a glance thống kê số task đến hạn, Done và quá hạn của ngày được chọn; thanh tiến độ là số task Done chia cho tổng số task đến hạn. Ngày không có task đến hạn hiển thị trạng thái trống.

Đồng hồ calendar cập nhật hiển thị thời gian mỗi phút trên frontend. Việc này không gửi request API theo chu kỳ. Trạng thái quá hạn của task được tính ở frontend theo deadline và trạng thái Done.
