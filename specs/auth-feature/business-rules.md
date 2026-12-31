# Business Rules

Các quy tắc dưới đây giữ nguyên mã BR. Chức năng dự kiến chưa nhất thiết đã được triển khai; xem [REQ-001](../REQ-001-pulseflow-v1.md).

Các câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md); feature không thuộc V1 nằm trong [Out of Scope](out-of-scope.md).

Các mục được nhóm theo Use Case như Acceptance Criteria. Một BR có thể áp dụng cho nhiều UC; nội dung quy tắc được định nghĩa một lần, các UC khác dẫn liên kết tới cùng BR. Xem [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

## UC-001: Đăng nhập bằng Google

**Business Rules liên quan:** [BR-AUTH-01](#br-auth-01), [BR-AUTH-02](#br-auth-02), [BR-AUTH-03](#br-auth-03), [BR-AUTH-05](#br-auth-05), [BR-AUTH-09](#br-auth-09).

### BR-AUTH-01

Mỗi email sau khi bỏ khoảng trắng hai đầu và chuyển chữ thường chỉ thuộc một tài khoản. Google nhận diện bằng google_id. Tài khoản mật khẩu dùng email và mật khẩu. Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ. Không tự liên kết hai phương thức.

### BR-AUTH-02

Phiên đăng nhập có thời hạn 7 ngày; người dùng phải đăng nhập lại sau khi phiên hết hạn.

### BR-AUTH-03

Đăng nhập qua Google yêu cầu email được Google xác minh.

---

## UC-002: Chọn username lần đầu

**Business Rules liên quan:** [BR-AUTH-02](#br-auth-02), [BR-AUTH-05](#br-auth-05), [BR-AUTH-06](#br-auth-06).

### BR-AUTH-05

Sau khi đăng nhập thành công, người chưa có username, kể cả tài khoản cũ, phải chọn username duy nhất trước khi sử dụng ứng dụng. Người dùng có thể đổi username; username mới phải khác username hiện tại và chưa được sử dụng.

### BR-AUTH-06

Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới. Username được chuẩn hóa thành chữ thường và duy nhất không phân biệt chữ hoa, chữ thường.

---

## UC-003: Xem Profile

Chưa có BR riêng cho thao tác xem Profile. Xem luồng và tiêu chí tại [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

## UC-004: Đổi username

**Business Rules liên quan:** [BR-AUTH-05](#br-auth-05), [BR-AUTH-06](#br-auth-06).

---

## UC-005: Đăng xuất

**Business Rules liên quan:** [BR-AUTH-04](#br-auth-04).

### BR-AUTH-04

Đăng xuất xóa cookie phiên trên thiết bị hiện tại. Token đã được sao chép không bị thu hồi và vẫn có hiệu lực đến khi hết hạn.

---

## UC-028: Đăng ký và đăng nhập bằng mật khẩu

**Business Rules liên quan:** [BR-AUTH-01](#br-auth-01), [BR-AUTH-02](#br-auth-02), [BR-AUTH-05](#br-auth-05), [BR-AUTH-08](#br-auth-08), [BR-AUTH-09](#br-auth-09), [BR-AUTH-10](#br-auth-10).

### BR-AUTH-09

Đăng ký mật khẩu mới phải xác minh email qua link dùng một lần, hạn 30 phút. Khi chưa xác minh, chỉ có bản ghi đăng ký chờ, chưa tạo user hoặc phiên. Token lưu dạng SHA-256. Không gửi lại link; sau hạn người dùng đăng ký lại, token và thông tin chờ cũ bị thay thế. Google xác minh email qua OAuth; tài khoản cũ không bị khóa bởi migration.

### BR-AUTH-10

Backend giới hạn yêu cầu theo từng endpoint và IP trong cửa sổ 60 giây: forgot-password tối đa 3, register/verify-email/login/reset-password tối đa 10 cho từng endpoint. Vượt hạn mức trả HTTP 429. Bộ đếm nằm trong RAM của backend; đây không phải hạn mức theo tài khoản.

---

## UC-029: Khôi phục mật khẩu

**Business Rules liên quan:** [BR-AUTH-01](#br-auth-01), [BR-AUTH-07](#br-auth-07), [BR-AUTH-08](#br-auth-08), [BR-AUTH-10](#br-auth-10).

### BR-AUTH-07

Link đặt lại mật khẩu có hạn 15 phút và dùng một lần. Yêu cầu mới thay thế link cũ. Chỉ tài khoản mật khẩu nhận link.

### BR-AUTH-08

Yêu cầu khôi phục hợp lệ trong hạn mức nhận cùng phản hồi 202 trước khi tra tài khoản và gửi email. Lỗi gửi được xử lý phía server. Đăng ký trùng email vẫn báo lỗi 409.
