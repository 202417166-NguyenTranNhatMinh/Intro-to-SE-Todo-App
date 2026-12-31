# Business Rules: Workspace

Xem [Use Cases](use-cases.md) và [REQ-001](../REQ-001-pulseflow-v1.md).


---

Các định nghĩa BR được lưu một lần. Quan hệ với UC được quản lý tại [Requirements Index](../requirements-index.md).

## Business Rule Definitions

### BR-WS-01

V1 hỗ trợ Light và Dark; mặc định Light khi chưa có tùy chọn hợp lệ.

### BR-WS-02

Theme lưu ở localStorage theo ID người dùng trong trình duyệt, không lưu DB hoặc đồng bộ xuyên thiết bị. Khi đổi, giao diện cập nhật ngay; nếu không lưu được, thông báo lỗi lưu. Các tab cùng trình duyệt đồng bộ theo storage event.

### BR-WS-03

Help & Docs là hướng dẫn tĩnh tích hợp trong frontend, gồm hướng dẫn bắt đầu, guide theo chủ đề và FAQ; từ khóa tìm kiếm không phân biệt hoa thường và kết hợp chủ đề hiện tại.

### BR-WS-04

FAQ cho phép mở/đóng từng mục hoặc các mục đang hiển thị; link của guide điều hướng tới chức năng tương ứng. Tìm kiếm trợ giúp không phải tìm kiếm task.
