# Acceptance Criteria: Workspace

**Truy vết:** [Requirements Index](../requirements-index.md) · [Test AC Index](../../docs/testing/test-ac-index.md).

Các tiêu chí là mô tả hành vi V1, không phải kết quả test đã chạy.

## UC-030: Thiết lập giao diện Light/Dark

### AC-030-1: Chọn theme
Giả sử tài khoản chưa lưu theme, khi mở Settings thì Light được chọn. Khi chọn Dark, giao diện đổi ngay và Dark được chọn; chọn lại Light thì giao diện đổi tương ứng.

### AC-030-2: Nhớ lựa chọn theo tài khoản và trình duyệt
Giả sử A chọn Dark, khi tải lại trang hoặc đăng nhập lại A trong cùng trình duyệt, lựa chọn được giữ. B chưa chọn theme vẫn sử dụng Light. Không yêu cầu giữ theme ở thiết bị khác.

### AC-030-3: Không lưu được theme
Khi localStorage không thể lưu, giao diện đổi theo lựa chọn hiện tại và thông báo không lưu được theme; không tạo dữ liệu backend.

## UC-031: Tra cứu Help & Docs

### AC-031-1: Hướng dẫn và FAQ
Khi mở Help & Docs không có bộ lọc, người dùng xem được hướng dẫn bắt đầu, các guide và FAQ; chọn liên kết guide mở chức năng tương ứng.

### AC-031-2: Tìm kiếm và lọc chủ đề
Khi chọn chủ đề và nhập từ khóa, chỉ guide hoặc FAQ thuộc chủ đề và khớp từ khóa xuất hiện. Tìm kiếm không phân biệt hoa thường. Khi không có kết quả, hiển thị trạng thái trống; reset bộ lọc trả về danh sách ban đầu.

### AC-031-3: FAQ tương tác
Khi chọn câu hỏi, nội dung câu trả lời được mở hoặc đóng; có thể mở/đóng tất cả FAQ đang hiển thị.
