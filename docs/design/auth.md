# SDD — Xác thực (UC-001, UC-028, UC-029)

Landing Page chỉ có Get Started dẫn tới /login. [LoginForm](../../frontend/src/features/auth/components/LoginForm.tsx), RegisterPage dùng features/auth/api.ts. Backend đi qua authRoutes → authController → authService → userRepo. Contract Zod kiểm tra đầu vào. Sau đăng nhập, ProtectedRoute kiểm tra username và tiếp tục lời mời đang chờ.

Migration 012 cho phép google_id là NULL. CHECK bắt buộc đúng một trong google_id và password_hash. Unique index lower(trim(email)) chống trùng khi đăng ký đồng thời. Trước migration cần xử lý email cũ trùng sau chuẩn hóa. Không tự gộp dữ liệu. Google vẫn upsert theo sub, xung đột email chuyển về /login?authError=password.

Mật khẩu dùng scrypt-v1 (N=131072, r=8, p=1, salt ngẫu nhiên 16 byte, khóa 64 byte), so sánh timingSafeEqual. Chỉ trả thông tin công khai theo authUserSchema. JWT sub là users.id. Đăng ký bằng mật khẩu chưa xác minh hộp thư và không tự tạo phiên.

## UC-029 — Khôi phục mật khẩu

ForgotPasswordPage → POST /api/auth/forgot-password → issueReset lưu SHA-256 của token ngẫu nhiên 32 byte vào reset_digest, reset_expires_at sau 15 phút (migration 012). Yêu cầu mới thay link cũ. Resend dùng RESEND_API_KEY và RESEND_FROM. Email có dấu tích xanh PulseFlow, tiêu đề 24px, nội dung 14px và nút Reset password trỏ tới FRONTEND_URL/reset-password?token=... .

Mở link hoặc Cancel không tiêu thụ token. ResetPasswordPage kiểm tra mật khẩu và xác nhận, gửi token và mật khẩu tới POST /api/auth/reset-password. consumeReset cập nhật hash và xóa digest cùng hạn trong một UPDATE có điều kiện. Thành công xóa cookie session hiện tại và về /login. Cancel về /login. JWT đã sao chép vẫn có hiệu lực theo BR-AUTH-04.

Kiểm thử: backend/tests/passwordIntegration.test.ts dùng PostgreSQL và giả lập Resend.

**UC-029:** Màn hình xác nhận dùng chung. Email Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.
