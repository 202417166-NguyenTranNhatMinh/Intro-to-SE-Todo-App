# API chọn username

Sau khi đăng nhập bằng Google hoặc email và mật khẩu, người dùng chưa có username cần chọn username trước khi sử dụng các tính năng được bảo vệ. Username là duy nhất và có thể được đổi sau đó trong Profile.

Hai API dưới đây yêu cầu cookie `session` hợp lệ. Response JSON có dạng `{ "status", "message", "data" }`.

## Quy tắc username

- Dài từ 3 đến 30 ký tự, chỉ gồm chữ cái Latin, số và dấu gạch dưới `_`.
- Backend bỏ khoảng trắng ở hai đầu và chuyển chữ hoa thành chữ thường trước khi kiểm tra và lưu. Ví dụ `" Minh_01 "` trở thành `"minh_01"`.
- Username đã được tài khoản khác sử dụng không thể chọn lại. Kiểm tra sẵn có không giữ chỗ; backend kiểm tra lại khi lưu.

## Kiểm tra username

```http
GET /api/users/username-availability?username=minh_01
```

Response `200`:

```json
{
  "status": 200,
  "message": "Success",
  "data": {
    "username": "minh_01",
    "available": true
  }
}
```

`available: false` nghĩa là username đã được sử dụng. Request không hợp lệ trả `400`; thiếu session hoặc session không hợp lệ trả `401`.

Trên màn hình chọn username, frontend chờ **500 ms sau lần nhập cuối** trước khi gọi API. Nếu người dùng tiếp tục thay đổi, timer và request cũ được hủy để tránh áp dụng kết quả lỗi thời. Khoảng chờ này thuộc frontend, không phải giới hạn của API.(debounce API)

## Xác nhận username

```http
PATCH /api/users/me/username
Content-Type: application/json
```

```json
{
  "username": "minh_01"
}
```

Response `200`:

```json
{
  "status": 200,
  "message": "Username selected",
  "data": {
    "user": {
      "id": "9d3947fb-5dc7-4d31-a8c1-9525e5c6197f",
      "email": "minh@example.com",
      "displayName": "Minh",
      "avatarUrl": null,
      "username": "minh_01",
      "personalView": "IMPORTANCE"
    }
  }
}
```

- `400`: username hoặc body không hợp lệ.
- `401`: thiếu session hợp lệ hoặc tài khoản không còn tồn tại.
- `409`: username đã được chọn bởi tài khoản khác, hoặc tài khoản hiện tại đã chọn username và phải dùng API đổi username.

Database có unique index để đảm bảo không có hai tài khoản cùng lưu một username, kể cả khi hai người xác nhận gần như đồng thời.

## Điều hướng và kiểm thử

Sau đăng nhập, người chưa có username được chuyển đến `/choose-username`. Chọn thành công sẽ mở `/personal`, hoặc tiếp tục link lời mời nhóm đang chờ trong cùng tab nếu có.

Để kiểm thử bằng Postman, gọi `POST /api/auth/login` trong Postman để nhận cookie hoặc đăng nhập Google bằng trình duyệt và thêm cookie `session` của tài khoản vào Postman cho domain backend, rồi gọi API kiểm tra và xác nhận. Sau khi xác nhận, có thể gọi `GET /api/auth/me` để xem username đã lưu. Để kiểm thử luồng chọn lần đầu cần tài khoản chưa có username; luồng đổi username được mô tả trong [profile-api.md](profile-api.md).

Schema username nằm trong migration `005_usernames.sql`. Nếu database local chưa cập nhật, chạy `npm run db:migrate` trong thư mục `backend/`.
