# Settings / Appearance

## API

Settings dùng [danh sách task cá nhân](personal-tasks.md#api) để hiển thị thống kê My Tasks. Lựa chọn theme được lưu trên trình duyệt, không có endpoint lưu theme riêng.

## Technical

### Phạm vi và luồng

Người dùng đã đăng nhập và có username mở Settings từ General trên sidebar của AppShell. Route /settings dùng ProtectedRoute và TasksProvider hiện có. Hai lựa chọn Light và Dark hiển thị cùng dữ liệu thống kê My Tasks qua PersonalOverview. Các bản xem trước chỉ dùng để chọn giao diện, mỗi bản có bảng màu độc lập.

Chọn một theme áp dụng ngay cho toàn bộ giao diện. Mặc định Light. Khi đổi màn hình hoặc tải lại, hệ thống khôi phục lựa chọn theo ID tài khoản trên trình duyệt hiện tại.

### Thiết kế frontend

- useTheme đọc và ghi localStorage với khóa pulseflow:theme:<userId>. Chỉ lưu light hoặc dark. Giá trị khác được xử lý như light.
- ProtectedRoute cung cấp theme qua outlet context. Thuộc tính data-theme trên html đặt color-scheme cho CSS light-dark(), bao gồm hộp thoại và các điều khiển trình duyệt.
- Sự kiện storage đồng bộ các tab cùng tài khoản. Khi trình duyệt chặn lưu, giao diện vẫn đổi trong phiên và Settings báo lỗi lưu.
- Dữ liệu chỉ nằm trong trình duyệt. Đăng xuất đưa giao diện về mặc định và giữ lựa chọn riêng để khôi phục khi đăng nhập lại. Không cần migration hay endpoint.

### Kiểm chứng

1. Tài khoản mới thấy Light. Chọn Dark và kiểm tra sidebar, My Tasks, Calendar, Team, Group Tasks, Profile và dialog.
2. Tải lại, mở tab thứ hai và đổi Light. Kiểm tra cả hai tab hiển thị cùng theme và hai preview vẫn khác nhau.
3. Đăng xuất, đăng nhập tài khoản khác và kiểm tra lựa chọn độc lập. Kiểm tra điều hướng radio bằng bàn phím và bố cục một cột trên màn nhỏ.
