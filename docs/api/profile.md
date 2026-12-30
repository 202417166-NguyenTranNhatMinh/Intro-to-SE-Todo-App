# Profile và username

## API

Trang Profile dùng `GET /api/auth/me` để hiển thị tên, email, avatar và username của tài khoản đang đăng nhập. Với Google, tên, email và avatar lấy từ hồ sơ Google. Với tài khoản mật khẩu, tên và email lấy từ form đăng ký, avatarUrl có thể là null; trang hiện chưa hỗ trợ sửa các thông tin này.

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Yêu cầu cookie `session` hợp lệ (401). Chọn username lần đầu chỉ cần phiên đăng nhập. Đổi username khi chưa chọn lần đầu trả 403.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `GET /api/users/username-availability` — Kiểm tra username còn trống

**Quyền:** Người dùng đã đăng nhập.

- Đầu vào: `query: username`
- Kết quả: `200 {username: string, available: boolean}`
- Mã lỗi: 400, 401, 500.

Mở **Change Username**, nhập username mới. Frontend chuẩn hóa chữ thường, kiểm tra 3–30 chữ cái ASCII, chữ số hoặc dấu `_`, và đợi 500 ms sau lần nhập cuối trước khi gọi `GET /api/users/username-availability?username=...`. Request cũ bị hủy khi giá trị thay đổi. Nếu username trùng username hiện tại sau chuẩn hóa, form cảnh báo và không cho xác nhận. `available: true` chỉ là kiểm tra ban đầu; username có thể được người khác chọn trước khi xác nhận.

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

### `PATCH /api/users/me/username` — Chọn username lần đầu

**Quyền:** Người dùng đã đăng nhập.

- Đầu vào: `{username: string}`
- Kết quả: `200 {user: {id: uuid, email: string, displayName: string, avatarUrl: string/null, username: string/null, personalView: IMPORTANCE/TIME}}`
- Mã lỗi: 400, 401, 409, 500.

Sau khi đăng nhập bằng Google hoặc email và mật khẩu, người dùng chưa có username cần chọn username trước khi sử dụng các tính năng được bảo vệ. Username là duy nhất và có thể được đổi sau đó trong Profile.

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

### `PATCH /api/users/me/username/change` — Đổi username hiện tại

**Quyền:** Người dùng đã đăng nhập.

- Đầu vào: `{username: string}`
- Kết quả: `200 {user: {id: uuid, email: string, displayName: string, avatarUrl: string/null, username: string/null, personalView: IMPORTANCE/TIME}}`
- Mã lỗi: 400, 401, 403, 409, 500.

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

`PATCH /api/users/me/username` vẫn dành cho lần chọn ban đầu. Xem [OpenAPI](../design/openapi.yaml). Không cần migration mới: username duy nhất đã được bảo vệ bằng unique index hiện có.

## Technical

Hai API dưới đây yêu cầu cookie `session` hợp lệ. Response JSON có dạng `{ "status", "message", "data" }`.

### Quy tắc username

- Dài từ 3 đến 30 ký tự, chỉ gồm chữ cái Latin, số và dấu gạch dưới `_`.
- Backend bỏ khoảng trắng ở hai đầu và chuyển chữ hoa thành chữ thường trước khi kiểm tra và lưu. Ví dụ `" Minh_01 "` trở thành `"minh_01"`.
- Username đã được tài khoản khác sử dụng không thể chọn lại. Kiểm tra sẵn có không giữ chỗ; backend kiểm tra lại khi lưu.

### Điều hướng và kiểm thử

Sau đăng nhập, người chưa có username được chuyển đến `/choose-username`. Chọn thành công sẽ mở `/personal`, hoặc tiếp tục link lời mời nhóm đang chờ trong cùng tab nếu có.

Để kiểm thử bằng Postman, gọi `POST /api/auth/login` trong Postman để nhận cookie hoặc đăng nhập Google bằng trình duyệt và thêm cookie `session` của tài khoản vào Postman cho domain backend, rồi gọi API kiểm tra và xác nhận. Sau khi xác nhận, có thể gọi `GET /api/auth/me` để xem username đã lưu. Để kiểm thử luồng chọn lần đầu cần tài khoản chưa có username; luồng đổi username được mô tả trong [Profile](#api).

Schema username nằm trong migration `005_usernames.sql`. Nếu database local chưa cập nhật, chạy `npm run db:migrate` trong thư mục `backend/`.
