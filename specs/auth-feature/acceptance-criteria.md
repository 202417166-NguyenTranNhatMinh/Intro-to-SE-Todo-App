# Acceptance Criteria

- **Business Rules:** [auth](business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-001-1 thuộc UC-001. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-001: Đăng nhập bằng Google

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
Giả sử: người dùng đã đăng nhập trước đó, sau đó email Google của họ đổi sang email chưa được tài khoản khác sử dụng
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

---

## UC-002: Chọn username lần đầu

### AC-002-1: Bắt buộc chọn username
Giả sử: người dùng đã đăng nhập bằng Google hoặc mật khẩu nhưng chưa có username
Khi: truy cập ứng dụng hoặc API nghiệp vụ
Thì: phải chọn username trước khi sử dụng

### AC-002-2: Kiểm tra và xác nhận username
Giả sử: người dùng nhập username hợp lệ
Khi: ngừng gõ 500 ms và xác nhận
Thì: frontend kiểm tra khả dụng; backend kiểm tra lại và lưu username duy nhất
Và: username được chuẩn hóa thành chữ thường và có thể đổi trong Profile

### AC-002-3: Username trùng hoặc không hợp lệ
Khi: xác nhận username trùng hoặc không đúng định dạng 3–30 chữ cái ASCII, chữ số, dấu gạch dưới
Thì: bị từ chối và có thể chọn username khác

---

## UC-003: Xem Profile

### AC-003-1: Xem thông tin cơ bản
Giả sử: người dùng đã đăng nhập và chọn username
Khi: mở Profile
Thì: thấy tên hiển thị, email, username và ảnh đại diện của tài khoản đang đăng nhập; nếu không tải được ảnh thì hiển thị ký tự thay thế

---

## UC-004: Đổi username

### AC-004-1: Đổi username hợp lệ
Giả sử: người dùng đã có username
Khi: nhập username mới khác, hợp lệ và chưa được sử dụng, rồi xác nhận
Thì: hệ thống kiểm tra sau 500 ms, lưu và hiển thị username mới trong Profile
Và: username cũ có thể được tài khoản khác chọn

### AC-004-2: Username không hợp lệ hoặc trùng
Khi: nhập username trùng hiện tại, sai định dạng hoặc đã được sử dụng
Thì: thông báo và không cho xác nhận

### AC-004-3: Username vừa được người khác chọn
Giả sử: username được báo khả dụng nhưng tài khoản khác chọn trước khi người dùng xác nhận
Khi: người dùng xác nhận
Thì: bị từ chối và username hiện tại không thay đổi

### AC-004-4: Task nhóm sau khi đổi username
Giả sử: người dùng được giao task trong nhóm
Khi: đổi username thành công và tải lại thông tin task
Thì: task vẫn được giao cho cùng tài khoản và hiển thị username mới

---

## UC-005: Đăng xuất

### AC-005-1: Đăng xuất
Giả sử: người dùng đang đăng nhập
Khi: đăng xuất
Thì: cookie phiên bị xóa
Và: trình duyệt không gửi cookie phiên sau đăng xuất thì bị từ chối khi gọi chức năng cần đăng nhập
Và: token đã sao chép trước đó không bị thu hồi và vẫn có hiệu lực đến khi hết hạn

---

## UC-028: Đăng ký và đăng nhập bằng mật khẩu

### AC-028-1
Đăng ký bằng Gmail hoặc email khác gửi link xác minh thành công, chưa tạo user. Mở link hợp lệ tạo tài khoản; đăng nhập đúng tạo phiên 7 ngày, sai mật khẩu trả 401. Đăng nhập đúng mật khẩu trước khi xác minh trả 403. Tài khoản mới cần chọn username.

### AC-028-2
Email trùng kể cả khác hoa thường bị từ chối khi đăng ký. Google có cùng email với tài khoản mật khẩu không được tạo tài khoản hoặc đăng nhập vào tài khoản đó.

### AC-028-3: Mật khẩu mới
Khi đăng ký, form và API chấp nhận `Abcde!`, từ chối `Abc!1`, `abcdef!`, `Abc123` và `Abc12 `. API trả 400 khi sai quy tắc.

### AC-028-4: Link xác minh
Token sai, hết hạn hoặc đã dùng trả 400. Đăng ký lại sau 30 phút tạo token và thông tin chờ mới; token cũ mất hiệu lực. Không có chức năng gửi lại link. Lỗi gửi email cho phép đăng ký lại; không tạo user trước xác minh.

### AC-028-5: Giới hạn yêu cầu xác thực
Trong cùng cửa sổ 60 giây, mỗi endpoint register, verify-email và login cho phép tối đa 10 yêu cầu từ cùng IP; yêu cầu tiếp theo nhận 429.

## UC-029: Khôi phục mật khẩu

### AC-029-0: Form hiện tại
Forgot Password chỉ yêu cầu email. Link mở form mật khẩu mới và xác nhận. Cancel về /login, giữ nguyên mật khẩu và hiệu lực link. Thành công về /login để đăng nhập lại.

### AC-029-1
Link hợp lệ thay đổi mật khẩu một lần. Link cũ, hết hạn hoặc đã dùng bị từ chối. Tài khoản chỉ đăng nhập qua Google không thể dùng luồng này để thêm mật khẩu.

### AC-029-2: Yêu cầu khôi phục
Yêu cầu hợp lệ trong hạn mức trả 202 ngay cả khi dịch vụ gửi thư chậm hoặc lỗi cho cả email chưa đăng ký, tài khoản Google và tài khoản mật khẩu. Chỉ tài khoản mật khẩu nhận được link. Sau khi đổi, mật khẩu cũ bị từ chối và mật khẩu mới đăng nhập được.


### AC-029-3
Mật khẩu mới sai BR-AUTH-01 bị từ chối và link vẫn còn hiệu lực.

**UC-029:** Màn hình xác nhận dùng chung. Email Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.

### AC-029-4: Phản hồi độc lập với việc gửi thư
Khi Resend chưa phản hồi, client đã nhận 202 và data.accepted=true. Nếu gửi thất bại, server ghi lỗi không kèm email hoặc token. Đăng ký trùng email vẫn trả 409 theo AC-028-2.

### AC-029-5: Giới hạn yêu cầu khôi phục
Cùng một IP gửi quá 3 yêu cầu forgot-password hoặc quá 10 yêu cầu reset-password trong cửa sổ 60 giây bị trả 429 tại endpoint tương ứng. Đây là giới hạn riêng với phản hồi 202 của yêu cầu khôi phục hợp lệ trong hạn mức.
