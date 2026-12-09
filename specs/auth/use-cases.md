# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái và bình luận trên mọi task của nhóm.

| ID | Tên | Actor chính |
|---|---|---|
| UC-001 | Đăng nhập và đăng xuất bằng Google | Người dùng |
| UC-002 | Quản lý task cá nhân | Người dùng |
| UC-003 | Xem danh sách task (lọc theo thành viên và trạng thái ở nhóm) | Người dùng, Host, Worker |
| UC-004 | Tạo nhóm và mời thành viên | Host |
| UC-005 | Trả lời lời mời | Người được mời |
| UC-006 | Tạo, sửa, xóa và giao task nhóm | Host |
| UC-007 | Đổi trạng thái task | Chủ task, Host, Worker |
| UC-008 | Bình luận trên task nhóm | Host, Worker |
| UC-009 | Tạo task từ văn bản bằng AI | Host |
| UC-010 | Lập báo cáo tiến độ nhóm | Host |
| UC-011 | Nhắc việc qua email | Host |
| UC-012 | Rời nhóm | Thành viên |

---

## UC-001: Đăng nhập và đăng xuất bằng Google
**Liên quan:** US-01, US-02 · BR-AUTH-01 đến BR-AUTH-04

**Actor:** Người dùng
**Trigger:** Bấm "Đăng nhập bằng Google" hoặc "Đăng xuất"

**Main Flow (đăng nhập)**
1. Người dùng bấm "Đăng nhập bằng Google".
2. Google xác thực người dùng.
3. Hệ thống kiểm tra email Google đã được xác minh.
4. Hệ thống tìm người dùng theo `google_id`.
5. Hệ thống tạo phiên 7 ngày, lưu trong cookie HttpOnly.
6. Hệ thống chuyển người dùng vào ứng dụng.

**Alternative Flows**
- 4a. Chưa có người dùng với `google_id` này: hệ thống tạo tài khoản mới rồi tiếp tục bước 5.
- Đăng xuất: người dùng bấm "Đăng xuất", hệ thống xóa cookie phiên và chuyển về trang đăng nhập.

**Exceptions**
- E1. Email Google chưa xác minh: từ chối đăng nhập, không tạo tài khoản, không tạo phiên.
- E2. Người dùng hủy ở bước Google: quay về trang đăng nhập.
- E3. Username không hợp lệ hoặc đã có người chọn: thông báo và yêu cầu chọn lại.

**Chọn username bắt buộc**
- Sau khi đăng nhập, tài khoản mới hoặc cũ chưa có username được đưa tới màn hình chọn username trước khi vào ứng dụng.
- Frontend chờ 500 ms sau lần gõ cuối để kiểm tra khả dụng. Khi xác nhận, backend và database kiểm tra lại tính duy nhất.
- Username lưu chữ thường, gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới, và có thể đổi trong Profile.
- Sau khi xác nhận thành công, người dùng tiếp tục vào ứng dụng. Người chưa chọn username không được sử dụng các API nghiệp vụ.
- E3. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---

## Đổi username trong Profile

Người đã đăng nhập mở hộp thoại đổi username, nhập username mới và đợi 500 ms để kiểm tra. Nếu trùng username hiện tại, không hợp lệ hoặc đã được sử dụng, không cho xác nhận. Backend chuẩn hóa, kiểm tra lại tính duy nhất và cập nhật tài khoản; username mới được hiển thị ngay sau khi thành công.
