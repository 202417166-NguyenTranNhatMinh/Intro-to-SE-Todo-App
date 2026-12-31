# Use Cases: Workspace

Xem [REQ-001](../REQ-001-pulseflow-v1.md), [Business Rules](business-rules.md) và [Acceptance Criteria](acceptance-criteria.md).

## UC-030: Thiết lập giao diện Light/Dark

**Liên quan:** US-39 · [BR-WS-01](business-rules.md#br-ws-01), [BR-WS-02](business-rules.md#br-ws-02)
**Tác nhân:** Người dùng đã đăng nhập và có username.

1. Người dùng mở Settings từ sidebar; Appearance hiển thị Light, Dark và lựa chọn hiện tại.
2. Người dùng chọn một chế độ, giao diện đổi ngay.
3. Hệ thống ghi lựa chọn trong trình duyệt theo tài khoản; khi mở lại trong cùng trình duyệt, ứng dụng đọc lựa chọn đã lưu.
4. Tài khoản không có lựa chọn lưu sử dụng Light.

Nếu không lưu được localStorage, giao diện hiện tại vẫn đổi và hiển thị thông báo lỗi lưu. Không có API hoặc tự đồng bộ giữa thiết bị.

## UC-031: Tra cứu Help & Docs

**Liên quan:** US-40 · [BR-WS-03](business-rules.md#br-ws-03), [BR-WS-04](business-rules.md#br-ws-04)
**Tác nhân:** Người dùng đã đăng nhập và có username.

1. Người dùng mở Help & Docs từ sidebar.
2. Hệ thống hiển thị hướng dẫn bắt đầu, các hướng dẫn tính năng và FAQ.
3. Người dùng tìm bằng từ khóa hoặc chọn chủ đề; kết quả hướng dẫn và FAQ cập nhật trong phạm vi đã chọn.
4. Người dùng mở/đóng câu trả lời FAQ hoặc chọn liên kết hướng dẫn để tới chức năng tương ứng.

Nếu không tìm thấy kết quả, hiển thị trạng thái trống và cho phép xóa bộ lọc. Nội dung được tích hợp trong frontend; không có dịch vụ chatbot hỗ trợ hay chức năng quản trị nội dung.
