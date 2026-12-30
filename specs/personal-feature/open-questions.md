# Open Questions: Personal

## Feature đang cân nhắc

### OQ-PER-03: Có bổ sung tìm kiếm và lọc deadline cho danh sách task cá nhân?

Group Tasks đã có bộ lọc ngày. Xem đề xuất Personal Task Board trong `x-personal-proposal` của [OpenAPI](../../docs/design/openapi.yaml).

### OQ-PER-01: Có hiển thị task nhóm trong danh sách cá nhân không?

**Rule đề xuất (chưa áp dụng):** Hiển thị task nhóm dưới dạng tham chiếu tới task gốc, không tạo bản sao.

Câu hỏi này nói về việc đưa task nhóm vào My Tasks, khác với nơi tổng hợp task nhóm được giao đã triển khai tại [UC-026](../group-feature/use-cases.md#uc-026-xem-các-task-nhóm-được-giao).

### OQ-PER-04: Có nên tuần tự hóa cập nhật task và tách API subtask cá nhân?

**Hướng cân nhắc, chưa triển khai:** xếp hàng request theo từng task ID trong frontend. Các thao tác trên cùng task được gửi lần lượt và lấy dữ liệu mới nhất khi xử lý; các task khác nhau vẫn có thể được cập nhật song song. Cần xác định cách báo lỗi và xử lý thao tác tiếp theo khi một request thất bại. State chính chỉ cập nhật sau khi API thành công.

#### Hướng mở rộng API subtask

**Đề xuất cho tương lai, chưa triển khai:** tách các thao tác trên một subtask thành endpoint riêng để tránh gửi lại toàn bộ danh sách khi chỉ thay đổi một mục:

```text
POST   /api/tasks/:taskId/subtasks
PATCH  /api/tasks/:taskId/subtasks/:subtaskId
DELETE /api/tasks/:taskId/subtasks/:subtaskId
```

Ví dụ, đổi trạng thái một subtask có thể gửi `{ "status": "DONE" }`. Backend cần kiểm tra task thuộc người dùng và subtask thuộc task trước khi xử lý. Cách này giảm dữ liệu gửi và nguy cơ một thao tác trên subtask ghi đè thay đổi của subtask khác.

Cần thiết kế riêng cách lưu khi người dùng chỉnh sửa task và nhiều subtask trong cùng 1 lần popup: gọi các API riêng hoặc dùng một API lưu toàn bộ trong transaction. Nếu giữ cách gửi cả danh sách, vẫn cần xử lý xung đột khi dữ liệu trong popup đã cũ. Hiện tại API `PATCH /api/tasks/:id` vẫn thay thế danh sách subtask khi request có trường `subtasks`.

## Câu hỏi về feature đã chốt

### OQ-PER-02: Task định kỳ được tạo và tính deadline như thế nào?

Task định kỳ là backlog ngoài V1, chưa có cam kết phiên bản hoặc thời điểm triển khai. **Rule đề xuất (chưa áp dụng):** Mỗi lần lặp theo ngày, tuần hoặc tháng tạo một task độc lập, kể cả khi lần trước chưa Done; deadline của task mới là ngày được lên lịch.
