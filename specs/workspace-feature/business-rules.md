# Business Rules: Workspace

Xem [Use Cases](use-cases.md) và [REQ-001](../REQ-001-pulseflow-v1.md).

Các mục được nhóm theo Use Case như Acceptance Criteria. Một BR có thể áp dụng cho nhiều UC; nội dung quy tắc được định nghĩa một lần, các UC khác dẫn liên kết tới cùng BR. Xem [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

## UC-030: Thiết lập giao diện Light/Dark

**Business Rules liên quan:** [BR-WS-01](#br-ws-01), [BR-WS-02](#br-ws-02).

### BR-WS-01

V1 hỗ trợ Light và Dark; mặc định Light khi chưa có tùy chọn hợp lệ.

### BR-WS-02

Theme lưu ở localStorage theo ID người dùng trong trình duyệt, không lưu DB hoặc đồng bộ xuyên thiết bị. Khi đổi, giao diện cập nhật ngay; nếu không lưu được, thông báo lỗi lưu. Các tab cùng trình duyệt đồng bộ theo storage event.

---

## UC-031: Tra cứu Help & Docs

**Business Rules liên quan:** [BR-WS-03](#br-ws-03), [BR-WS-04](#br-ws-04).

### BR-WS-03

Help & Docs là hướng dẫn tĩnh tích hợp trong frontend, gồm hướng dẫn bắt đầu, guide theo chủ đề và FAQ; từ khóa tìm kiếm không phân biệt hoa thường và kết hợp chủ đề hiện tại.

### BR-WS-04

FAQ cho phép mở/đóng từng mục hoặc các mục đang hiển thị; link của guide điều hướng tới chức năng tương ứng. Tìm kiếm trợ giúp không phải tìm kiếm task.
