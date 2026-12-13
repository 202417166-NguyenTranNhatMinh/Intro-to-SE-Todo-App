# Business Rules

Các quy tắc dưới đây giữ nguyên mã BR. Chức năng dự kiến chưa nhất thiết đã được triển khai; xem [REQ-001](../REQ-001-pulseflow-v1.md).

Các câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md); feature không làm nằm trong [Out of Scope](out-of-scope.md).

## Xác thực và tài khoản

- BR-AUTH-01: Trong v1, người dùng đăng nhập bằng Google; một người dùng được nhận diện theo `google_id`, không theo email.
- BR-AUTH-02: Phiên đăng nhập có thời hạn 7 ngày; người dùng phải đăng nhập lại sau khi phiên hết hạn.
- BR-AUTH-03: Chỉ tài khoản Google có email đã xác minh mới được đăng nhập.
- BR-AUTH-04: Đăng xuất xóa cookie phiên trên thiết bị hiện tại. Token đã được sao chép không bị thu hồi và vẫn có hiệu lực đến khi hết hạn.
- BR-AUTH-05: Sau khi xác thực Google, người chưa có username, kể cả tài khoản cũ, phải chọn username duy nhất trước khi sử dụng ứng dụng. Người dùng có thể đổi username; username mới phải khác username hiện tại và chưa được sử dụng.
- BR-AUTH-06: Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới. Username được chuẩn hóa thành chữ thường và duy nhất không phân biệt chữ hoa, chữ thường.
