# Authentication

## API

Get Started → /login (Welcome back). Create an account → /register. Continue with Google → luồng Google. Các API đăng ký và đăng nhập bằng mật khẩu nhận JSON, trả {status, message, data}.

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `POST /api/auth/forgot-password` — Yêu cầu gửi email đặt lại mật khẩu

**Quyền:** Công khai.

- Đầu vào: `{email: email}`
- Kết quả: `202 {accepted: true}`
- Mã lỗi: 400, 429, 500.

Nhận email hợp lệ trong hạn mức, trả 202 data.accepted=true trước khi tra cứu và gửi thư. Lỗi gửi thư được ghi nhận ở server. Phản hồi chỉ xác nhận tiếp nhận yêu cầu. Email sai định dạng trả 400, vượt hạn mức trả 429.

### `POST /api/auth/reset-password` — Đặt mật khẩu mới

**Quyền:** Công khai.

- Đầu vào: `{token: string, password: string}`
- Kết quả: `200 {reset: true}`
- Mã lỗi: 400, 429, 500.

Nhận token (64 ký tự hex thường) và password theo BR-AUTH-01. Trả 400 nếu sai hoặc hết hạn, 200 data.reset=true nếu thành công. Link dùng một lần trong 15 phút.

### `POST /api/auth/register` — Đăng ký bằng email

**Quyền:** Công khai.

- Đầu vào: `{email: email, password: string, fullName: string}`
- Kết quả: `201 {registered: true, authenticated: false}` — đã gửi email xác minh, chưa tạo tài khoản trong `users`.
- Mã lỗi: 400, 409, 429, 500, 503.

### `POST /api/auth/verify-email` — Xác minh email

**Quyền:** Công khai.

- Đầu vào: `{token: string}` (64 ký tự hex thường).
- Kết quả: `200 {verified: true}` — tạo tài khoản và tiêu thụ token, không tạo session.
- Mã lỗi: 400 (sai, hết hạn hoặc đã dùng), 429, 500.

### `POST /api/auth/login` — Đăng nhập bằng mật khẩu

**Quyền:** Công khai.

- Đầu vào: `{email: email, password: string}`
- Kết quả: `200 {user: {id: uuid, email: string, displayName: string, avatarUrl: string/null, username: string/null, personalView: IMPORTANCE/TIME}}`
- Mã lỗi: 400, 401, 403 (đăng ký chờ xác minh, đúng mật khẩu), 429, 500.

### `GET /api/auth/google` — Bắt đầu đăng nhập Google

**Quyền:** Công khai.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `302 Location, Set-Cookie`
- Mã lỗi: 500.

### `GET /api/auth/google/callback` — Xử lý phản hồi Google

**Quyền:** Công khai.

- Đầu vào: `query: code?, state?; cookie: oauth_state?`
- Kết quả: `302 Location, Set-Cookie`
- Mã lỗi: 500.

### `GET /api/auth/me` — Đọc tài khoản và phiên hiện tại

**Quyền:** Người dùng đã đăng nhập.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 {user: {id: uuid, email: string, displayName: string, avatarUrl: string/null, username: string/null, personalView: IMPORTANCE/TIME}}`
- Mã lỗi: 401, 500.

### `POST /api/auth/logout` — Đăng xuất và xóa cookie phiên

**Quyền:** Công khai.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `204 Không có body`
- Mã lỗi: 500.

## Technical

### Phiên và chuyển hướng

Google đặt cookie oauth_state trong 10 phút. Callback thiếu code hoặc state không khớp trả 302 về /?authError=invalid_state. Khi trùng email tài khoản mật khẩu, chuyển đến /login?authError=password. Thành công đặt session 7 ngày và chuyển đến /personal. Logout và reset thành công xóa cookie session. Forgot-password trả 202 trước khi gửi thư, kể cả email không tồn tại.

Email được trim và chuyển về chữ thường, tối đa 254 ký tự. fullName sau trim dài 1–100 ký tự. Mật khẩu đăng ký và đặt lại dài 6–128 ký tự, cần chữ hoa và dấu câu hoặc ký hiệu Unicode. Login chấp nhận mật khẩu 1–128 ký tự. Đăng ký trả 409 nếu email đã tồn tại, kể cả tài khoản Google. Đăng nhập trả 401 nếu thông tin không khớp hoặc tài khoản chỉ đăng nhập qua Google. Cả hai trả 400 khi sai cấu trúc đầu vào. Giới hạn theo IP và endpoint trong 60 giây trên mỗi tiến trình: forgot-password 3 lần, register/login/reset-password mỗi thao tác 10 lần. Vượt mức trả 429 với data null.

[Đối chiếu schema, headers và mã lỗi](../design/openapi.yaml). Khi đăng nhập thất bại, 401 áp dụng cả với email chỉ dùng Google.

### Phương thức đăng nhập và phiên

- Email được trim, chuyển chữ thường, tối đa 254 ký tự. Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ. API login nhận 1–128 ký tự, giữ nguyên khoảng trắng. fullName sau trim dài 1–100 ký tự. Xác nhận mật khẩu được kiểm tra ở form. Đăng ký thành công chưa xác minh hộp thư.
- GET /api/auth/google/callback nhận diện theo Google sub. Nếu email trùng tài khoản mật khẩu, chuyển về /login?authError=password. Nếu đã đăng ký bằng Google, POST /register với email đó trả 409, POST /login trả 401.
- GET /api/auth/me và POST /login trả cùng cấu trúc data.user. POST /logout trả 204. Tài khoản thiếu username tiếp tục [chọn username](profile.md) trước khi vào workspace.
- [OpenAPI](../design/openapi.yaml) · [ERD](../design/erd.md).

Các service của tính năng nằm trong [backend/src/services/auth/](../../backend/src/services/auth).

Landing Page chỉ có Get Started dẫn tới /login. [LoginForm](../../frontend/src/features/auth/components/LoginForm.tsx), RegisterPage dùng features/auth/api.ts. Backend đi qua authRoutes → authController → authService → userRepo. Contract Zod kiểm tra đầu vào. Sau đăng nhập, ProtectedRoute kiểm tra username và tiếp tục lời mời đang chờ.

Migration 012 cho phép google_id là NULL. CHECK bắt buộc đúng một trong google_id và password_hash. Unique index lower(trim(email)) chống trùng khi đăng ký đồng thời. Trước migration cần xử lý email cũ trùng sau chuẩn hóa. Không tự gộp dữ liệu. Google vẫn upsert theo sub, xung đột email chuyển về /login?authError=password.

Mật khẩu dùng scrypt-v1 (N=131072, r=8, p=1, salt ngẫu nhiên 16 byte, khóa 64 byte), so sánh timingSafeEqual. Chỉ trả thông tin công khai theo authUserSchema. JWT sub là users.id. Đăng ký bằng mật khẩu phải xác minh hộp thư và không tự tạo phiên.

### Xác minh email

Migration 015 tạo `pending_registrations` và `users.email_verified_at`. Register lưu email chuẩn hóa, tên, password hash và SHA-256 của token 32 byte trong bảng chờ, hết hạn sau 30 phút; gửi email qua Resend. Nếu gửi lỗi, xóa bản ghi chờ tương ứng để cho phép đăng ký lại. Mở link `FRONTEND_URL/verify-email#token=...` gọi POST /api/auth/verify-email. Backend xóa bản ghi chờ hợp lệ và tạo user trong cùng một câu lệnh SQL; token không dùng lại được, và user chỉ được tạo khi email chưa có tài khoản. Không có endpoint gửi lại link; đăng ký lại sau khi hết hạn thay thế thông tin chờ và token cũ. Đăng ký trùng tài khoản hoặc bản ghi chờ còn hạn trả 409. Google OAuth đã kiểm tra email_verified và không cần link. Tài khoản mật khẩu đã tồn tại trước migration vẫn đăng nhập bình thường; không coi NULL email_verified_at là đã xác minh.

UI dùng AuthPageLayout: Check your email, Email verified, Link expired or invalid. Link hết hạn dẫn đến /register. Kiểm thử Resend được giả lập, không gửi email thật.

### Khôi phục mật khẩu

Controller kiểm tra đầu vào rồi trả 202. Sự kiện finish của HTTP response kích hoạt forgotPassword trong cùng tiến trình. Mọi lỗi xử lý nền được ghi log chung, không ghi email hoặc token. Nếu process dừng, công việc có thể mất; chưa có hàng đợi bền vững hay tự thử lại. Giới hạn 3 yêu cầu/IP/phút. Register vẫn trả 409 khi trùng email.

ForgotPasswordPage → POST /api/auth/forgot-password → issueReset lưu SHA-256 của token ngẫu nhiên 32 byte vào reset_digest, reset_expires_at sau 15 phút (migration 012). Yêu cầu mới thay link cũ. Resend dùng RESEND_API_KEY và RESEND_FROM. Email có dấu tích trắng trên nền xanh cạnh tên PulseFlow, tiêu đề 27px, nội dung 14px và nút Reset password trỏ tới FRONTEND_URL/reset-password?token=... .

Mở link hoặc Cancel không tiêu thụ token. ResetPasswordPage kiểm tra mật khẩu và xác nhận, gửi token và mật khẩu tới POST /api/auth/reset-password. consumeReset cập nhật hash và xóa digest cùng hạn trong một UPDATE có điều kiện. Thành công xóa cookie session hiện tại và về /login. Cancel về /login. JWT đã sao chép vẫn có hiệu lực theo BR-AUTH-04.

Kiểm thử: backend/tests/auth/passwordIntegration.test.ts dùng PostgreSQL và giả lập Resend.

**Password recovery:** Màn hình xác nhận dùng chung. Tài khoản Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.

**Password recovery:** Màn hình xác nhận dùng chung. Email Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.
