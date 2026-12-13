# Open Questions & Future Scope

## Open Questions

Không còn câu hỏi mở về định dạng deadline.

## Out of Scope

- Lọc và tìm kiếm trong danh sách cá nhân.

## Out-of-Scope Details

- BR-PER-01: Thêm task nhóm vào danh sách cá nhân dưới dạng tham chiếu, không phải bản sao. Lý do: cần bảng liên kết, xử lý quyền truy cập ở cách xem liên kết và quy tắc xóa, đồng bộ trạng thái.
- BR-PER-02: Task định kỳ tạo một task độc lập mới, có trạng thái riêng, tại mỗi lần lặp theo ngày, tuần hoặc tháng. Lý do: chưa thiết kế luồng tạo, bao gồm cách tương tác với vị trí.
- BR-PER-03: Task định kỳ tạo lần xuất hiện tiếp theo theo lịch ngay cả khi lần trước chưa Done. Deadline của lần mới là ngày được lên lịch; ví dụ task hằng tuần tạo mỗi thứ Hai có deadline vào thứ Hai đó. Lý do: giống BR-PER-02.
