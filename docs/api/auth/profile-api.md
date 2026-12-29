# Profile và đổi username

Trang Profile dùng `GET /api/auth/me` để hiển thị tên, email, avatar và username của tài khoản đang đăng nhập. Với Google, tên, email và avatar lấy từ hồ sơ Google. Với tài khoản mật khẩu, tên và email lấy từ form đăng ký, avatarUrl có thể là null; trang hiện chưa hỗ trợ sửa các thông tin này.

## Kiểm tra username mới

Mở **Change Username**, nhập username mới. Frontend chuẩn hóa chữ thường, kiểm tra 3–30 chữ cái ASCII, chữ số hoặc dấu `_`, và đợi 500 ms sau lần nhập cuối trước khi gọi `GET /api/users/username-availability?username=...`. Request cũ bị hủy khi giá trị thay đổi. Nếu username trùng username hiện tại sau chuẩn hóa, form cảnh báo và không cho xác nhận. `available: true` chỉ là kiểm tra ban đầu; username có thể được người khác chọn trước khi xác nhận.

## Xác nhận thay đổi

```http
PATCH /api/users/me/username/change
Content-Type: application/json
```

```json
{ "username": "minh_moi" }
```

Endpoint yêu cầu cookie `session` và tài khoản đã chọn username ban đầu. Backend kiểm tra định dạng và tính duy nhất khi cập nhật; username phải khác username hiện tại. Khi thành công trả `200` với `{ "status": 200, "message": "Username updated", "data": { "user": { ... } } }`. Frontend dùng user mới cập nhật state tài khoản, không cần tải lại trang. Quan hệ nhóm, task và lời mời liên kết theo user ID nên không bị thay đổi.

- `400`: request hoặc username không hợp lệ.
- `401`: không có session hợp lệ hoặc tài khoản không còn tồn tại.
- `403`: tài khoản chưa chọn username ban đầu.
- `409`: username trùng username hiện tại hoặc đã có tài khoản khác sử dụng.

`PATCH /api/users/me/username` vẫn dành cho lần chọn ban đầu. Xem [username-api.md](username-api.md) và [openapi.yaml](../../openapi/openapi.yaml). Không cần migration mới: username duy nhất đã được bảo vệ bằng unique index hiện có.
