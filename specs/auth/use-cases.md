# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task, nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái, bình luận và tóm tắt AI trên mọi task của nhóm.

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
- E3. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---
