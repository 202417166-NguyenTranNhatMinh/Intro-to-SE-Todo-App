# Acceptance Criteria

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong Business Rules, cần nhóm xác nhận.
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc, lập báo cáo. Mọi thành viên (Host, Worker) xem, lọc, đổi trạng thái, bình luận trên mọi task nhóm.

---

## UC-001: Đăng nhập và đăng xuất bằng Google

### AC-001-1: Đăng nhập lần đầu
Given: chưa có tài khoản, Google xác nhận email đã xác minh
When: người dùng đăng nhập bằng Google
Then: hệ thống tạo người dùng mới gắn với `google_id`
And: tạo phiên 7 ngày trong cookie HttpOnly

### AC-001-2: Đăng nhập lại
Given: người dùng đã có tài khoản
When: đăng nhập lại bằng Google
Then: dùng lại tài khoản cũ, không tạo thêm người dùng

### AC-001-3: Nhận diện theo google_id
Given: người dùng đã đăng nhập trước đó, sau đó email Google của họ đổi
When: đăng nhập
Then: vẫn vào đúng tài khoản cũ

### AC-001-4: Email chưa xác minh
Given: Google trả về email chưa xác minh
When: đăng nhập
Then: từ chối, không tạo người dùng, không tạo phiên

### AC-001-5: Phiên hết hạn
Given: phiên được tạo cách đây hơn 7 ngày
When: gọi chức năng cần đăng nhập
Then: bị từ chối và yêu cầu đăng nhập lại

### AC-001-6: Đăng xuất
Given: người dùng đang đăng nhập
When: đăng xuất
Then: cookie phiên bị xóa
And: gọi chức năng cần đăng nhập sau đó bị từ chối

---

### AC-001-7: Bắt buộc chọn username
Given: người dùng đã đăng nhập Google nhưng chưa có username
When: truy cập ứng dụng hoặc API nghiệp vụ
Then: phải chọn username trước khi sử dụng

### AC-001-8: Kiểm tra và xác nhận username
Given: người dùng nhập username hợp lệ
When: ngừng gõ 500 ms và xác nhận
Then: frontend kiểm tra khả dụng; backend kiểm tra lại và lưu username duy nhất
And: username được chuẩn hóa thành chữ thường và có thể đổi trong Profile

### AC-001-9: Username trùng hoặc không hợp lệ
When: xác nhận username trùng hoặc không đúng định dạng 3–30 chữ cái ASCII, chữ số, dấu gạch dưới
Then: bị từ chối và có thể chọn username khác


### AC-001-10: Đổi username trong Profile
Given: người dùng đã có username
When: chọn username mới khác, hợp lệ và chưa được sử dụng
Then: kiểm tra sau 500 ms, xác nhận và lưu username mới; hiển thị username mới trong Profile
And: username trùng hiện tại, sai định dạng hoặc đã sử dụng không được xác nhận
