# Auth API — UC-028

Get Started → /login (Welcome back). Create an account → /register. Continue with Google → GET /api/auth/google. Tất cả POST dưới đây nhận JSON, trả {status, message, data}.

| POST /api/auth | Body | Thành công |
|---|---|---|
| /register | fullName, email, password | 201 registered=true, authenticated=false. Tiếp tục Sign In |
| /login | email, password | 200 data.user và cookie session HttpOnly 7 ngày |

400 dữ liệu sai, 401 sai email/mật khẩu, 409 email đã tồn tại, 429 vượt giới hạn theo IP mỗi phút (10 lần mỗi thao tác trên một tiến trình).

GET /api/auth/me đọc session. POST /api/auth/logout xóa cookie. Xem [SDD](design/auth.md).

## Phương thức đăng nhập và phiên

- Email được trim, chuyển chữ thường, tối đa 254 ký tự. Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ. API login nhận 1–128 ký tự, giữ nguyên khoảng trắng. fullName sau trim dài 1–100 ký tự. Xác nhận mật khẩu được kiểm tra ở form. Đăng ký thành công chưa xác minh hộp thư.
- GET /api/auth/google/callback nhận diện theo Google sub. Nếu email trùng tài khoản mật khẩu, chuyển về /login?authError=password. Nếu đã đăng ký bằng Google, POST /register với email đó trả 409, POST /login trả 401.
- GET /api/auth/me và POST /login trả cùng cấu trúc data.user. POST /logout trả 204. Tài khoản thiếu username tiếp tục [chọn username](api/auth/username-api.md) trước khi vào workspace.
- [OpenAPI](openapi/openapi.yaml) · [ERD](design/erd.md).

## UC-029
- POST /api/auth/forgot-password nhận email hợp lệ trong hạn mức, trả 202 data.accepted=true trước khi tra cứu và gửi thư. Lỗi gửi thư được ghi nhận ở server. Phản hồi chỉ xác nhận tiếp nhận yêu cầu. Email sai định dạng trả 400, vượt hạn mức trả 429.
- POST /api/auth/reset-password nhận token (64 ký tự hex thường) và password theo BR-AUTH-01. Trả 400 nếu sai hoặc hết hạn, 200 data.reset=true nếu thành công. Link dùng một lần trong 15 phút.

**UC-029:** Màn hình xác nhận dùng chung. Email Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.
