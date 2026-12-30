# Open Questions: Group

Các rule đề xuất trong file này chưa được chốt và chưa áp dụng.

## Feature đang cân nhắc

### OQ-GRP-08: Có chuyển quyền Host hoặc gửi lại lời mời thủ công?

Chuyển quyền khác với việc Host rời nhóm ở OQ-GRP-01. Gửi lại thư khác với gửi lời mời mới khi lời mời cũ đã hết hạn.

### OQ-GRP-01: Host có thể rời nhóm, xóa nhóm hoặc xóa thành viên không?

Cần xác định riêng từng thao tác và cách xử lý dữ liệu liên quan:

- Host rời nhóm.
- Host xóa nhóm.
- Host xóa thành viên khỏi nhóm.

### OQ-GRP-02: Có phân trang, sửa, xóa hoặc trả lời lồng nhau cho bình luận không?

Hiện chỉ có xem và gửi bình luận theo task. [API hiện tại](../../docs/api/comments.md) trả danh sách không phân trang.

### OQ-GRP-03: Có gửi thông báo chủ động qua chuông hoặc push khi có bình luận hay thay đổi task không?

### OQ-GRP-04: Có hỗ trợ tệp đính kèm cho task và nhóm không?

## Câu hỏi về feature đã chốt

### OQ-GRP-05 — Đã giải quyết trong V1

Backend từ chối mời người đã là thành viên (409), ghi thành BR-GRP-08 và AC-015-10.

### OQ-GRP-06: Xử lý nhắc việc cho task chưa được giao như thế nào?

**Rule đề xuất (chưa áp dụng):** Không gửi email nhắc việc khi task chưa được giao cho ai.

### OQ-GRP-07: Lời mời đã thu hồi được thể hiện như thế nào?

Thu hồi lời mời là backlog ngoài V1; chưa chốt trạng thái và cách hiển thị lời mời sau khi thu hồi.
