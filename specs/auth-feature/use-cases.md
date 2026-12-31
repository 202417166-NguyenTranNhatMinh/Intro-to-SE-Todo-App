# Use Cases

- **Business Rules:** [auth](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md). Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-001: Đăng nhập bằng Google
**Liên quan:** US-01 · [BR-AUTH-01](business-rules.md#br-auth-01), [BR-AUTH-02](business-rules.md#br-auth-02), [BR-AUTH-03](business-rules.md#br-auth-03), [BR-AUTH-05](business-rules.md#br-auth-05), [BR-AUTH-09](business-rules.md#br-auth-09)

**Tác nhân:** Người dùng
**Điểm bắt đầu:** Chọn Get Started → Welcome back → Continue with Google

**Luồng chính (đăng nhập)**
1. Người dùng bấm "Đăng nhập bằng Google".
2. Google xác thực người dùng.
3. Hệ thống kiểm tra email Google đã được xác minh.
4. Hệ thống nhận diện tài khoản Google của người dùng.
5. Hệ thống tạo phiên đăng nhập có hạn 7 ngày.
6. Hệ thống chuyển người dùng vào ứng dụng.

**Luồng thay thế**
- 4a. Google ID và email đều chưa được đăng ký: hệ thống tạo tài khoản mới rồi tiếp tục bước 5.

**Ngoại lệ**
- E1. Email Google chưa xác minh: từ chối đăng nhập, không tạo tài khoản, không tạo phiên.
- E2. Người dùng hủy ở bước Google: callback không nhận được mã xác thực và chuyển về trang chủ `/` với tham số `authError=invalid_state`.

- E3. Email trùng tài khoản mật khẩu: quay về `/login?authError=password` và hướng dẫn dùng mật khẩu. Không liên kết tài khoản.

**Kết quả:** Người dùng chưa có username được chuyển đến bước chọn username (UC-002).

---

## UC-002: Chọn username lần đầu

**Liên quan:** US-02 · [BR-AUTH-02](business-rules.md#br-auth-02), [BR-AUTH-05](business-rules.md#br-auth-05), [BR-AUTH-06](business-rules.md#br-auth-06)
**Tác nhân:** Người dùng đã đăng nhập nhưng chưa có username.

**Luồng chính**
- Sau khi đăng nhập, tài khoản mới hoặc cũ chưa có username được đưa tới màn hình chọn username trước khi vào ứng dụng.
- Hệ thống kiểm tra username sau khi người dùng ngừng nhập 500 ms và kiểm tra lại tính duy nhất khi xác nhận.
- Username lưu chữ thường, gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới, và có thể đổi trong Profile.
- Sau khi xác nhận thành công, người dùng tiếp tục vào ứng dụng. Người chưa chọn username không được sử dụng các chức năng nghiệp vụ.
- Username không hợp lệ hoặc đã có người chọn: thông báo và yêu cầu chọn lại. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---

## UC-003: Xem Profile

**Liên quan:** US-03
**Tác nhân:** Người dùng đã đăng nhập.

**Luồng chính**
Người dùng mở Profile để xem tên hiển thị, email, ảnh đại diện và username của tài khoản.

---

## UC-004: Đổi username

**Liên quan:** US-04 · [BR-AUTH-05](business-rules.md#br-auth-05), [BR-AUTH-06](business-rules.md#br-auth-06)
**Tác nhân:** Người dùng đã đăng nhập và đã chọn username.
**Điểm bắt đầu:** Người dùng chọn đổi username trong Profile.

**Luồng chính**
1. Người dùng mở hộp thoại đổi username và nhập username mới.
2. Hệ thống kiểm tra tính hợp lệ và khả dụng sau khi người dùng ngừng nhập 500 ms.
3. Người dùng xác nhận username hợp lệ và chưa được sử dụng.
4. Hệ thống kiểm tra lại tính duy nhất và lưu username mới.
5. Profile hiển thị username mới; username cũ có thể được tài khoản khác chọn.

**Ngoại lệ**
- Username mới trùng username hiện tại, sai định dạng hoặc đã được sử dụng: thông báo và không cho xác nhận.
- Username vừa bị tài khoản khác chọn trước khi xác nhận: từ chối lưu và yêu cầu chọn lại.

Username dùng để hiển thị và tìm thành viên; việc đổi username không thay đổi tài khoản hoặc người được giao của task nhóm.

---

## UC-005: Đăng xuất

**Liên quan:** US-05 · [BR-AUTH-04](business-rules.md#br-auth-04)
**Tác nhân:** Người dùng đã đăng nhập.

**Luồng chính**
Người dùng bấm "Đăng xuất"; hệ thống xóa cookie phiên trên thiết bị hiện tại và chuyển về trang đăng nhập. Token đã sao chép không bị thu hồi trước khi hết hạn.

## UC-028: Đăng ký và đăng nhập bằng mật khẩu

**Liên quan:** US-37 · [BR-AUTH-01](business-rules.md#br-auth-01), [BR-AUTH-02](business-rules.md#br-auth-02), [BR-AUTH-05](business-rules.md#br-auth-05), [BR-AUTH-08](business-rules.md#br-auth-08), [BR-AUTH-09](business-rules.md#br-auth-09), [BR-AUTH-10](business-rules.md#br-auth-10)

**Luồng chính:** Get Started mở Welcome back. Người dùng chọn Create an account, nhập tên, email, mật khẩu và xác nhận trên form. Sau khi gửi form, hệ thống lưu đăng ký chờ và gửi link qua email; màn hình Check your email hướng dẫn xác minh. Người dùng mở link, hệ thống xác minh token còn hạn và tạo tài khoản, sau đó hiển thị Email verified. Người dùng chọn Continue to login, đăng nhập rồi chọn username nếu thiếu. Link hết hạn hoặc không hợp lệ dẫn đến đăng ký lại (không gửi lại link). Đăng nhập đúng mật khẩu khi đăng ký còn chờ xác minh bị từ chối; sau khi đăng nhập thành công, tài khoản chưa có username chuyển đến UC-002. Các yêu cầu xác thực chịu giới hạn BR-AUTH-10. Email đã có tài khoản hoặc đăng ký chờ còn hạn bị từ chối. Google callback gặp email của tài khoản mật khẩu sẽ quay về Welcome back và hướng dẫn đăng nhập bằng mật khẩu.

## UC-029: Khôi phục mật khẩu

**Liên quan:** US-38 · [BR-AUTH-01](business-rules.md#br-auth-01), [BR-AUTH-07](business-rules.md#br-auth-07), [BR-AUTH-08](business-rules.md#br-auth-08), [BR-AUTH-10](business-rules.md#br-auth-10)

1. Người dùng chọn Forgot password và nhập email. Hệ thống xác nhận tiếp nhận trước khi tra cứu tài khoản và xử lý gửi thư ở nền. Chỉ tài khoản mật khẩu nhận email có nút Reset password.
2. Nút mở /reset-password?token=... với hai trường mật khẩu mới và xác nhận. Cancel quay về /login, giữ nguyên mật khẩu.
3. Khi xác nhận khớp và token hợp lệ, hệ thống đổi mật khẩu, vô hiệu hóa link và chuyển về /login để đăng nhập lại. Link sai, hết hạn hoặc đã dùng bị từ chối.

**BR-AUTH-01:** Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ.

**UC-029:** Màn hình xác nhận dùng chung. Email Google nhận hướng dẫn về /login và chọn Continue with Google, không có token. Tài khoản mật khẩu nhận nút Reset password. Email chưa đăng ký không nhận thư.

**Giới hạn yêu cầu:** Luồng khôi phục mật khẩu và đặt lại mật khẩu chịu hạn mức BR-AUTH-10; yêu cầu vượt hạn nhận 429, không thuộc trường hợp phản hồi 202 của BR-AUTH-08.
