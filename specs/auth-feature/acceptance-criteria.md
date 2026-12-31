# Acceptance Criteria

**Truy vết:** [Requirements Index](../requirements-index.md) · [Test AC Index](../../docs/testing/test-ac-index.md).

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

## UC-028: Đăng ký tài khoản bằng email

### AC-028-1: Tạo đăng ký chờ

Email hợp lệ (Gmail hoặc email khác) và mật khẩu hợp lệ tạo đăng ký chờ, gửi link, hiện Check your email; chưa tạo user hoặc phiên.

### AC-028-2: Từ chối email trùng

Email đã có tài khoản hoặc đăng ký chờ còn hạn bị từ chối, kể cả khác chữ hoa thường.

### AC-028-3: Mật khẩu mới

Form và API chấp nhận Abcde!, từ chối Abc!1, abcdef!, Abc123 và Abc12 có dấu cách cuối. API trả 400 khi sai quy tắc BR-AUTH-01.

### AC-028-4: Đăng ký lại để lấy link mới

Không có resend. Sau 30 phút, đăng ký lại tạo thông tin chờ và token mới, token cũ mất hiệu lực. Nếu gửi email lỗi, có thể đăng ký lại; chưa tạo user.

### AC-028-5: Hạn mức đăng ký

Trong 60 giây, register cho phép 10 yêu cầu từ cùng IP; yêu cầu tiếp theo trả 429.

## UC-029: Yêu cầu khôi phục mật khẩu

### AC-029-0: Form yêu cầu khôi phục

Forgot Password chỉ yêu cầu email.

### AC-029-2: Phản hồi chung và gửi link phù hợp

Yêu cầu hợp lệ trong hạn mức nhận 202 dùng chung cho email chưa đăng ký, tài khoản Google và tài khoản mật khẩu. Chỉ tài khoản mật khẩu nhận link reset; Google nhận hướng dẫn Continue with Google; email chưa đăng ký không nhận thư.

### AC-029-4: Phản hồi độc lập với việc gửi thư

Khi Resend chưa phản hồi, client đã nhận 202 và data.accepted=true. Nếu gửi thất bại, server ghi lỗi không kèm email hoặc token.

### AC-029-5: Hạn mức yêu cầu khôi phục

Cùng IP gửi quá 3 yêu cầu forgot-password trong 60 giây nhận 429, thay vì 202.

## UC-035: Xác minh email đăng ký

### AC-035-1: Xác minh thành công

Mở link hợp lệ tạo user và tiêu thụ đăng ký chờ, không tạo phiên; Email verified cho phép Continue to login.

### AC-035-2: Từ chối link không hợp lệ

Token sai, hết hạn hoặc đã dùng trả 400, không tạo user mới; UI chỉ cho phép đăng ký lại, không resend.

### AC-035-3: Hạn mức xác minh

Verify-email cho phép tối đa 10 yêu cầu mỗi IP trong 60 giây; tiếp theo trả 429.

## UC-036: Đăng nhập bằng email và mật khẩu

### AC-036-1: Đăng nhập thành công

Tài khoản mật khẩu đã xác minh đăng nhập đúng tạo phiên 7 ngày; tài khoản chưa có username chuyển đến UC-002.

### AC-036-2: Mật khẩu sai

Đăng nhập sai mật khẩu trả 401, không tạo phiên.

### AC-036-3: Chưa xác minh email

Đăng nhập đúng mật khẩu khi chỉ có đăng ký chờ trả 403, không tạo phiên.

### AC-036-4: Không tự liên kết phương thức

Google có cùng email tài khoản mật khẩu không tạo tài khoản hay đăng nhập vào tài khoản đó; hướng dẫn dùng mật khẩu.

### AC-036-5: Hạn mức đăng nhập

Login cho phép tối đa 10 yêu cầu mỗi IP trong 60 giây; tiếp theo trả 429.

## UC-037: Đặt lại mật khẩu qua link

### AC-037-1: Token dùng một lần

Link hợp lệ cho phép đổi mật khẩu một lần; link cũ, hết hạn hoặc đã dùng bị từ chối, không đổi mật khẩu. Tài khoản chỉ có Google không dùng luồng này để thêm mật khẩu.

### AC-037-2: Form và hủy đặt lại

Link mở form mật khẩu mới và xác nhận. Cancel về /login, giữ mật khẩu và hiệu lực link. Thành công về /login.

### AC-037-3: Đăng nhập sau khi đổi mật khẩu

Sau khi đổi thành công, mật khẩu cũ bị từ chối, mật khẩu mới đăng nhập được.

### AC-037-4: Mật khẩu mới không hợp lệ

Mật khẩu mới sai BR-AUTH-01 bị từ chối, link vẫn còn hiệu lực.

### AC-037-5: Hạn mức đặt lại

Cùng IP gửi quá 10 yêu cầu reset-password trong 60 giây nhận 429.
