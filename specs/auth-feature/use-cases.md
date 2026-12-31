# Use Cases

- **Business Rules:** [auth](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md). Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [requirements-index.md](../requirements-index.md).

---

## UC-001: Đăng nhập bằng Google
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

**Tác nhân:** Người dùng đã đăng nhập nhưng chưa có username.

**Luồng chính**
- Sau khi đăng nhập, tài khoản mới hoặc cũ chưa có username được đưa tới màn hình chọn username trước khi vào ứng dụng.
- Hệ thống kiểm tra username sau khi người dùng ngừng nhập 500 ms và kiểm tra lại tính duy nhất khi xác nhận.
- Username lưu chữ thường, gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới, và có thể đổi trong Profile.
- Sau khi xác nhận thành công, người dùng tiếp tục vào ứng dụng. Người chưa chọn username không được sử dụng các chức năng nghiệp vụ.
- Username không hợp lệ hoặc đã có người chọn: thông báo và yêu cầu chọn lại. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---

## UC-003: Xem Profile

**Tác nhân:** Người dùng đã đăng nhập.

**Luồng chính**
Người dùng mở Profile để xem tên hiển thị, email, ảnh đại diện và username của tài khoản.

---

## UC-004: Đổi username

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

**Tác nhân:** Người dùng đã đăng nhập.

**Luồng chính**
Người dùng bấm "Đăng xuất"; hệ thống xóa cookie phiên trên thiết bị hiện tại và chuyển về trang đăng nhập. Token đã sao chép không bị thu hồi trước khi hết hạn.

## UC-028: Đăng ký tài khoản bằng email

**Tác nhân:** Người chưa có tài khoản.
1. Từ Welcome back, chọn Create an account, nhập tên, email, mật khẩu và xác nhận.
2. Backend kiểm tra dữ liệu và email chuẩn hóa, lưu đăng ký chờ và gửi link xác minh.
3. Màn hình Check your email hướng dẫn xác minh (UC-035). Chưa tạo user hoặc phiên.
**Ngoại lệ:** Email đã tồn tại hoặc đăng ký chờ còn hạn bị từ chối. Khi link hết hạn hoặc gửi email lỗi, người dùng đăng ký lại. Không có resend. Áp dụng BR-AUTH-01, BR-AUTH-09 và BR-AUTH-10.

## UC-029: Yêu cầu khôi phục mật khẩu

**Tác nhân:** Người quên mật khẩu.
1. Chọn Forgot password, nhập email và gửi.
2. Backend trả xác nhận 202 trước khi tra tài khoản và gửi thư nền, nếu yêu cầu hợp lệ trong hạn mức.
3. Tài khoản mật khẩu nhận link reset (UC-037); tài khoản Google nhận hướng dẫn đăng nhập Google; email chưa đăng ký không nhận thư. Màn hình xác nhận dùng chung.
**Ngoại lệ:** Quá hạn mức trả 429; lỗi gửi thư được xử lý phía server, không tiết lộ tài khoản.

## UC-035: Xác minh email đăng ký

**Tác nhân:** Người có đăng ký chờ.
1. Người dùng mở link trong email, backend đối chiếu token còn hạn, dùng một lần.
2. Backend tạo tài khoản và tiêu thụ đăng ký chờ nguyên tử; không tạo phiên.
3. Email verified cho phép Continue to login (UC-036).
**Ngoại lệ:** Link sai, hết hạn hoặc dùng rồi bị từ chối. Đăng ký lại nếu cần link mới; không có resend. Áp dụng BR-AUTH-09 và BR-AUTH-10.

## UC-036: Đăng nhập bằng email và mật khẩu

**Tác nhân:** Người có tài khoản mật khẩu.
1. Từ Welcome back, nhập email và mật khẩu.
2. Backend xác thực mật khẩu; nếu đúng, tạo phiên 7 ngày.
3. Người chưa có username chuyển đến UC-002; người đã có vào ứng dụng.
**Ngoại lệ:** Sai mật khẩu trả 401; đăng ký chờ chưa xác minh bị từ chối 403. Tài khoản Google không tự liên kết với tài khoản mật khẩu. Áp dụng hạn mức BR-AUTH-10.

## UC-037: Đặt lại mật khẩu qua link

**Tác nhân:** Người có link reset.
1. Mở /reset-password?token=...; nhập mật khẩu mới và xác nhận.
2. Backend kiểm tra quy tắc mật khẩu BR-AUTH-01 và token còn hạn, dùng một lần.
3. Đổi mật khẩu, vô hiệu hóa link, chuyển về /login để đăng nhập lại.
**Ngoại lệ:** Link sai, hết hạn hoặc đã dùng bị từ chối. Cancel về /login, giữ nguyên mật khẩu và hiệu lực link. Mật khẩu mới không hợp lệ không tiêu thụ token. Quá hạn mức trả 429.
