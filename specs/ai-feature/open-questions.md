# Open Questions: AI

Các quyết định dưới đây còn chờ chốt. Hành vi hiện có được ghi riêng để phân biệt với đề xuất.

## Feature đang cân nhắc

### Có lưu báo cáo tiến độ do AI tạo không?

### OQ-AI-01: AI có soạn email nhắc việc không?

**Rule đề xuất (chưa áp dụng):** Host được chỉnh sửa email trước khi gửi.

### OQ-AI-02: Có hỗ trợ nhận dạng chữ từ PDF scan hoặc hình ảnh, tệp .doc và tải nhiều tệp cùng lúc không?

### OQ-AI-03: AI có gợi ý người được giao cho task nháp không?

### OQ-AI-04: Có lưu bản nháp task để mở lại sau không?

### OQ-AI-05: Có hỗ trợ tóm tắt bình luận của task không?

### OQ-AI-06: Có tạo task từ văn bản trong chế độ cá nhân không?

## Câu hỏi về feature đã chốt

### OQ-AI-08: Giới hạn đầu vào và số task cho AI tạo task là bao nhiêu?

**Hiện tại:** Mỗi lần tải một PDF hoặc DOCX tối đa 20 MiB. Giới hạn này áp dụng cho tệp. Độ dài văn bản sau trích xuất và số task vẫn chưa chốt. Số lượt gọi đã chốt tại [BR-AI-09 và BR-AI-12](business-rules.md).

**Đề xuất chưa chốt:** Văn bản khoảng 5.000 từ và bản nháp tối đa 30 task; nếu có nhiều hơn 30 task thì giữ 30 task đầu và thông báo Host.

### OQ-AI-09: Ẩn thông tin trong văn bản gửi AI như thế nào?

Mục tiêu là ẩn email và ID; V1 chỉ nhận diện các mẫu được hỗ trợ, không bảo đảm che mọi dữ liệu cá nhân. [Bộ lọc hiện tại](../../docs/api/ai.md) thay email và mã nhận diện theo mẫu bằng `[EMAIL]` và `[ID]`. Họ tên và số điện thoại chưa có bộ lọc riêng. Cần xác định những dạng ID được nhận diện, cách ẩn mà vẫn giữ nội dung cần thiết và có ẩn tên thành viên vốn có trong văn bản hay không.

### OQ-AI-10: Có hỏi xác nhận trước khi đóng bản nháp đã chỉnh sửa không?

**Rule đề xuất (chưa áp dụng):** Hệ thống hỏi xác nhận trước khi đóng bản nháp có thay đổi chưa được chốt.

### OQ-AI-13: Màn hình bản nháp xử lý thế nào khi tạo task thất bại?

**Hiện tại:** Khi API trả lỗi, popup giữ nội dung để Host thử lại. Cần chốt cách xử lý khi mất phản hồi sau khi server đã lưu, tránh tạo trùng.
