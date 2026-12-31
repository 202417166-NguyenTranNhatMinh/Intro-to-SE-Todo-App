# Business Rules

Các quy tắc dưới đây giữ nguyên mã BR. Chức năng dự kiến chưa nhất thiết đã được triển khai; xem [REQ-001](../REQ-001-pulseflow-v1.md).

Các câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md); feature không thuộc V1 nằm trong [Out of Scope](out-of-scope.md).


---

Các định nghĩa BR được lưu một lần. Quan hệ với UC được quản lý tại [Requirements Index](../requirements-index.md).

Chưa có BR riêng cho thao tác xem Profile.

## Business Rule Definitions

### BR-AUTH-01

Mỗi email sau khi bỏ khoảng trắng hai đầu và chuyển chữ thường chỉ thuộc một tài khoản. Google nhận diện bằng google_id. Tài khoản mật khẩu dùng email và mật khẩu. Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ. Không tự liên kết hai phương thức.

### BR-AUTH-02

Phiên đăng nhập có thời hạn 7 ngày; người dùng phải đăng nhập lại sau khi phiên hết hạn.

### BR-AUTH-03

Đăng nhập qua Google yêu cầu email được Google xác minh.

### BR-AUTH-05

Sau khi đăng nhập thành công, người chưa có username, kể cả tài khoản cũ, phải chọn username duy nhất trước khi sử dụng ứng dụng. Người dùng có thể đổi username; username mới phải khác username hiện tại và chưa được sử dụng.

### BR-AUTH-06

Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới. Username được chuẩn hóa thành chữ thường và duy nhất không phân biệt chữ hoa, chữ thường.

### BR-AUTH-04

Đăng xuất xóa cookie phiên trên thiết bị hiện tại. Token đã được sao chép không bị thu hồi và vẫn có hiệu lực đến khi hết hạn.

### BR-AUTH-09

Đăng ký mật khẩu mới phải xác minh email qua link dùng một lần, hạn 30 phút. Khi chưa xác minh, chỉ có bản ghi đăng ký chờ, chưa tạo user hoặc phiên. Token lưu dạng SHA-256. Không gửi lại link; sau hạn người dùng đăng ký lại, token và thông tin chờ cũ bị thay thế. Google xác minh email qua OAuth; tài khoản cũ không bị khóa bởi migration.

### BR-AUTH-10

Backend giới hạn yêu cầu theo từng endpoint và IP trong cửa sổ 60 giây: forgot-password tối đa 3, register/verify-email/login/reset-password tối đa 10 cho từng endpoint. Vượt hạn mức trả HTTP 429. Bộ đếm nằm trong RAM của backend; đây không phải hạn mức theo tài khoản.

### BR-AUTH-07

Link đặt lại mật khẩu có hạn 15 phút và dùng một lần. Yêu cầu mới thay thế link cũ. Chỉ tài khoản mật khẩu nhận link.

### BR-AUTH-08

Yêu cầu khôi phục hợp lệ trong hạn mức nhận cùng phản hồi 202 trước khi tra tài khoản và gửi email. Lỗi gửi được xử lý phía server. Đăng ký trùng email vẫn báo lỗi 409.
