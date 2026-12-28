# API bình luận task nhóm

Host và mọi thành viên nhóm đều có thể xem và gửi bình luận trên bất kỳ task nhóm nào, kể cả task chưa giao. Các endpoint yêu cầu cookie session hợp lệ và tài khoản đã chọn username. Người ngoài nhóm hoặc task không thuộc nhóm nhận `404`.

## Lấy bình luận

`GET /api/groups/:groupId/tasks/:taskId/comments` trả toàn bộ bình luận theo thời gian tạo tăng dần; khi trùng thời gian, sắp xếp theo ID. Danh sách rỗng được trả dưới dạng `[]`. Hiện chưa phân trang.

## Gửi bình luận

`POST /api/groups/:groupId/tasks/:taskId/comments` nhận:

```json
{ "content": "Mình đã kiểm tra phần này." }
```

Nội dung phải là chuỗi không rỗng sau khi bỏ khoảng trắng đầu và cuối. Người gửi được lấy từ session; request không được gửi thêm author ID. Response `201`:

```json
{
  "status": 201,
  "message": "Comment created",
  "data": {
    "id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "taskId": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "content": "Mình đã kiểm tra phần này.",
    "createdAt": "2026-12-10T10:30:00.000Z",
    "author": {
      "id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "username": "minh",
      "displayName": "Minh",
      "avatarUrl": null
    }
  }
}
```

GET trả cùng định dạng comment trong mảng `data`. Thông tin tác giả lấy theo tài khoản hiện tại nên username mới được hiển thị khi tải lại; email không được trả về. Lỗi gồm `400` khi dữ liệu không hợp lệ, `401` khi chưa đăng nhập, `403` khi chưa chọn username và `404` khi không có quyền truy cập nhóm hoặc task không thuộc nhóm. Chi tiết tại [OpenAPI](../../openapi/openapi.yaml).

Mở chat sẽ tải bình luận từ API. Gửi thành công sẽ thêm comment từ response vào giao diện; lỗi được hiển thị và nội dung chưa gửi được giữ lại. Đường dẫn chat giữ ID task để có thể reload. Xóa task cũng xóa comment của task.

## Migration

Chạy `npm run db:migrate` trong `backend/` để áp dụng `011_create_comments.sql`.

## Đồng bộ live qua SSE

Sau khi lưu comment thành công, server gửi `comment.created` trên `GET /api/groups/:groupId/events` với `groupId` và `taskId`. Thành viên đang mở chat của task đó tải lại danh sách; người gửi vẫn nhận response REST và comment không bị lặp. Sau khi kết nối lại, chat đang mở tải lại dữ liệu. Stream chỉ dành cho thành viên có session và username hợp lệ; chi tiết vận hành tại [group-task-api.md](group-task-api.md).

## Future work

Phân trang comment và sửa, xóa hoặc trả lời lồng nhau chưa được triển khai.
