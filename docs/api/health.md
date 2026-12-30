# Kiểm tra backend và PostgreSQL

## API

Mã 500 áp dụng khi server gặp lỗi ngoài dự kiến. HTTP 204 không trả body.

Đối chiếu [OpenAPI](../design/openapi.yaml) để xem ràng buộc và giá trị mặc định. Dấu `?` chỉ trường tùy chọn. Với JSON thành công, dòng kết quả mô tả `data` trong `{status, message, data}`. Lỗi JSON dùng cùng cấu trúc. Khi backend trả `Validation failed`, `data.errors[]` có `field` và `message`. Các mã bên dưới áp dụng cho từng thao tác, ngoài lỗi JSON sai cú pháp (400) do middleware chung xử lý.

### `GET /api/health` — Kiểm tra kết nối PostgreSQL

**Quyền:** Công khai.

- Đầu vào: Không có tham số hoặc body bắt buộc.
- Kết quả: `200 {status: ok, dbTime: date-time}`
- Mã lỗi: 500.

`GET /api/health` kiểm tra kết nối PostgreSQL. Không yêu cầu đăng nhập. Phản hồi 200 có `data.status` là `ok` và `data.dbTime` là thời gian của database ở định dạng ISO 8601.

## Technical

Handler trong [app.ts](../../backend/src/app.ts) gọi SELECT NOW() và kiểm tra kết quả theo [contract](../../backend/src/contracts/health.ts). Kiểm tra này không xác nhận dịch vụ email hoặc AI đang hoạt động.
