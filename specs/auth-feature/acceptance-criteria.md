# Acceptance Criteria

- **Business Rules:** [auth](business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-001: Đăng nhập và đăng xuất bằng Google

### AC-001-1: Đăng nhập lần đầu
Giả sử: chưa có tài khoản, Google xác nhận email đã xác minh
Khi: người dùng đăng nhập bằng Google
Thì: hệ thống tạo người dùng mới gắn với `google_id`
Và: tạo phiên 7 ngày trong cookie HttpOnly

### AC-001-2: Đăng nhập lại
Giả sử: người dùng đã có tài khoản
Khi: đăng nhập lại bằng Google
Thì: dùng lại tài khoản cũ, không tạo thêm người dùng

### AC-001-3: Nhận diện theo google_id
Giả sử: người dùng đã đăng nhập trước đó, sau đó email Google của họ đổi
Khi: đăng nhập
Thì: vẫn vào đúng tài khoản cũ

### AC-001-4: Email chưa xác minh
Giả sử: Google trả về email chưa xác minh
Khi: đăng nhập
Thì: từ chối, không tạo người dùng, không tạo phiên

### AC-001-5: Phiên hết hạn
Giả sử: phiên được tạo cách đây hơn 7 ngày
Khi: gọi chức năng cần đăng nhập
Thì: bị từ chối và yêu cầu đăng nhập lại

### AC-001-6: Đăng xuất
Giả sử: người dùng đang đăng nhập
Khi: đăng xuất
Thì: cookie phiên bị xóa
Và: trình duyệt không gửi cookie phiên sau đăng xuất thì bị từ chối khi gọi chức năng cần đăng nhập
Và: token đã sao chép trước đó không bị thu hồi và vẫn có hiệu lực đến khi hết hạn

---

### AC-001-7: Bắt buộc chọn username
Giả sử: người dùng đã đăng nhập Google nhưng chưa có username
Khi: truy cập ứng dụng hoặc API nghiệp vụ
Thì: phải chọn username trước khi sử dụng

### AC-001-8: Kiểm tra và xác nhận username
Giả sử: người dùng nhập username hợp lệ
Khi: ngừng gõ 500 ms và xác nhận
Thì: frontend kiểm tra khả dụng; backend kiểm tra lại và lưu username duy nhất
Và: username được chuẩn hóa thành chữ thường và có thể đổi trong Profile

### AC-001-9: Username trùng hoặc không hợp lệ
Khi: xác nhận username trùng hoặc không đúng định dạng 3–30 chữ cái ASCII, chữ số, dấu gạch dưới
Thì: bị từ chối và có thể chọn username khác


### AC-001-10: Đổi username trong Profile
Giả sử: người dùng đã có username
Khi: chọn username mới khác, hợp lệ và chưa được sử dụng
Thì: kiểm tra sau 500 ms, xác nhận và lưu username mới; hiển thị username mới trong Profile
Và: username trùng hiện tại, sai định dạng hoặc đã sử dụng không được xác nhận
