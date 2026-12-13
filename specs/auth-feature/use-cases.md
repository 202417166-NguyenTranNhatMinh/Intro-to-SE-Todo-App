# Use Cases

- **Business Rules:** [auth](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-001: Đăng nhập và đăng xuất bằng Google
**Liên quan:** US-01, US-02 · BR-AUTH-01 đến BR-AUTH-04

**Tác nhân:** Người dùng
**Điểm bắt đầu:** Bấm "Đăng nhập bằng Google" hoặc "Đăng xuất"

**Luồng chính (đăng nhập)**
1. Người dùng bấm "Đăng nhập bằng Google".
2. Google xác thực người dùng.
3. Hệ thống kiểm tra email Google đã được xác minh.
4. Hệ thống nhận diện tài khoản Google của người dùng.
5. Hệ thống tạo phiên đăng nhập có hạn 7 ngày.
6. Hệ thống chuyển người dùng vào ứng dụng.

**Luồng thay thế**
- 4a. Tài khoản Google chưa được đăng ký: hệ thống tạo tài khoản mới rồi tiếp tục bước 5.
- Đăng xuất: người dùng bấm "Đăng xuất", hệ thống kết thúc phiên trên thiết bị hiện tại và chuyển về trang đăng nhập.

**Ngoại lệ**
- E1. Email Google chưa xác minh: từ chối đăng nhập, không tạo tài khoản, không tạo phiên.
- E2. Người dùng hủy ở bước Google: quay về trang đăng nhập.
- E3. Username không hợp lệ hoặc đã có người chọn: thông báo và yêu cầu chọn lại.

**Chọn username bắt buộc**
- Sau khi đăng nhập, tài khoản mới hoặc cũ chưa có username được đưa tới màn hình chọn username trước khi vào ứng dụng.
- Hệ thống kiểm tra username sau khi người dùng ngừng nhập 500 ms và kiểm tra lại tính duy nhất khi xác nhận.
- Username lưu chữ thường, gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới, và có thể đổi trong Profile.
- Sau khi xác nhận thành công, người dùng tiếp tục vào ứng dụng. Người chưa chọn username không được sử dụng các chức năng nghiệp vụ.
- E4. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---

## Đổi username trong Profile

Người đã đăng nhập mở hộp thoại đổi username, nhập username mới và đợi 500 ms để kiểm tra. Nếu trùng username hiện tại, không hợp lệ hoặc đã được sử dụng, không cho xác nhận. Hệ thống kiểm tra lại tính duy nhất và cập nhật tài khoản; username mới được hiển thị ngay sau khi thành công.
