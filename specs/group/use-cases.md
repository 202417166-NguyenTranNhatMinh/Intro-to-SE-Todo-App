# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái, quản lý subtask và bình luận trên mọi task của nhóm.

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

## UC-004: Tạo nhóm và mời thành viên
**Liên quan:** US-12 đến US-15 · BR-GRP-01, BR-GRP-06, BR-GRP-08

**Actor:** Người dùng, sau đó là Host
**Trigger:** Bấm "Tạo nhóm", hoặc "Mời thành viên" trong nhóm

**Main Flow**
1. Người dùng đặt tên và tạo nhóm; họ trở thành Host (mỗi nhóm đúng một Host).
2. Host nhập username người cần mời.
3. Hệ thống kiểm tra username thuộc một tài khoản.
4. Hệ thống tạo lời mời Pending liên kết user ID người nhận, có hạn 6 ngày, và gửi email qua Resend; email người nhận không được trả cho Host.
5. Host thấy danh sách thành viên và trạng thái các lời mời.

**Alternative Flows**
- 3a. Username không tồn tại: hệ thống không tạo lời mời và thông báo cho Host.
- 3b. Đã có lời mời Pending chưa hết hạn: từ chối gửi lại và thông báo đang chờ phản hồi. Nếu lời mời đã hết hạn, Host có thể mời lại.
- 5a. Host thu hồi một lời mời Pending: lời mời bị thu hồi.

**Exceptions**
- E1. Thu hồi lời mời đã Accepted hoặc Rejected: từ chối.
- E2. Người không phải Host mời thành viên: từ chối.

---

## UC-005: Trả lời lời mời
**Liên quan:** US-16 · BR-GRP-06

**Actor:** Người được mời
**Trigger:** Bấm chấp nhận hoặc từ chối trong email lời mời
**Preconditions:** Lời mời đang Pending và chưa hết hạn; người dùng đăng nhập bằng tài khoản được mời.

**Main Flow**
1. Người được mời bấm Chấp nhận trong email và mở ứng dụng.
2. Nếu chưa đăng nhập, người dùng đăng nhập Google (và chọn username nếu cần); ứng dụng tiếp tục đường dẫn lời mời.
3. Backend kiểm tra đúng tài khoản được mời, lời mời còn hạn và Pending; sau đó chuyển sang Accepted và thêm thành viên trong một transaction.
4. Nhóm xuất hiện trong danh sách nhóm của người dùng; họ thấy toàn bộ task của nhóm và có thể được Host giao việc.

**Alternative Flows**
- 2a. Người được mời chọn Từ chối: lời mời chuyển sang Rejected, người dùng không phải thành viên.

**Exceptions**
- E1. Lời mời đã bị thu hồi hoặc hết hạn: thông báo lời mời không còn hiệu lực.
- E2. Đăng nhập sai tài khoản: từ chối, không thay đổi lời mời hoặc thành viên; người dùng có thể đăng xuất và đăng nhập đúng tài khoản.

---

## UC-006: Tạo, sửa, xóa và giao task nhóm
**Liên quan:** US-17, US-18 · BR-GRP-02 đến BR-GRP-05, BR-GRP-09, BR-GRP-13, BR-TASK-02

**Actor:** Host
**Trigger:** Bấm "Thêm task" trong nhóm, chọn sửa hoặc xóa task, hoặc bấm "Assign Worker"

**Main Flow (tạo và giao)**
1. Host nhập tiêu đề, mô tả, deadline (task nhóm không có mức quan trọng).
2. Hệ thống tạo task trạng thái Todo; Host có thể để trống hoặc chọn ngay một thành viên theo username.
3. Host bấm "Assign Worker".
4. Hệ thống hiển thị sẵn danh sách thành viên đã chấp nhận lời mời (gồm cả Host).
5. Dropdown hiển thị username các thành viên và lựa chọn None, không cần nhập chữ.
6. Host chọn một thành viên hoặc None để chưa giao.
7. Hệ thống kiểm tra người đó thuộc nhóm, rồi lưu người được giao.
8. Task xuất hiện trong danh sách chung của nhóm, hiển thị username người được giao.

**Alternative Flows**
- 6a. Host chọn chính mình: hợp lệ.
- 6b. Giao lại cho người khác: người được giao cũ bị thay bằng người mới (mỗi task tối đa một người).
- 1a. Host tạo nhiều task cùng lúc từ biên bản hoặc văn bản phân việc: xem UC-009.
- 3a. Host sửa task (nội dung, deadline, người được giao) hoặc xóa task.
- 3b. Xóa task: hệ thống xóa task cùng toàn bộ dữ liệu liên quan: subtask, bình luận, lịch sử nhắc việc. Ảnh chụp task trong báo cáo tiến độ đã lưu được giữ nguyên *(đề xuất)*.

**Exceptions**
- E1. Người không phải Host tạo, sửa, xóa hoặc giao: từ chối (BR-GRP-02, BR-GRP-04).
- E2. Người được chọn không thuộc nhóm hoặc chưa Accepted: từ chối (BR-GRP-03).

---

## UC-008: Bình luận trên task nhóm
**Liên quan:** US-22 · BR-GRP-04, BR-GRP-10

**Actor:** Host, Worker (mọi task nhóm)
**Trigger:** Nhập bình luận ở cửa sổ chat của task trên màn hình nhóm

**Main Flow**
1. Người dùng mở chat của task từ danh sách; hệ thống tải toàn bộ bình luận của task.
2. Người dùng nhập nội dung văn bản và gửi.
3. Hệ thống kiểm tra người dùng là thành viên của nhóm.
4. Hệ thống lưu bình luận cùng người gửi và thời gian gửi.
5. Bình luận hiển thị trong danh sách theo thứ tự thời gian.

**Exceptions**
- E1. Người ngoài nhóm bình luận: từ chối.
- E2. Nội dung rỗng: không gửi *(đề xuất)*.

**Ghi chú:** Worker bình luận được trên task giao cho người khác hoặc chưa giao. Chưa có trả lời lồng nhau, sửa lịch sử bình luận hoặc đồng bộ thời gian thực; người đang mở chat cần tải lại hoặc mở lại để thấy bình luận mới của thành viên khác.

---

## UC-011: Nhắc việc qua email
**Liên quan:** US-23 · BR-REM-01, BR-REM-02

**Actor:** Host
**Trigger:** Bấm "Nhắc việc" ở một task đã giao

**Main Flow**
1. Host chọn nhắc việc cho một task đã giao.
2. Hệ thống kiểm tra người dùng là Host.
3. Hệ thống kiểm tra task chưa được nhắc trong 1 giờ qua.
4. Hệ thống gửi email tới người được giao kèm thông tin công việc và deadline.
5. Hệ thống ghi lại thời điểm nhắc và thông báo cho Host.

**Exceptions**
- E1. Người không phải Host: từ chối.
- E2. Task đã được nhắc trong 1 giờ qua: từ chối, không gửi email.
- E3. Task chưa giao cho ai: không gửi *(đề xuất)*.

---

## UC-012: Rời nhóm
**Liên quan:** US-24 · BR-GRP-07

**Actor:** Thành viên (Worker)
**Trigger:** Bấm "Rời nhóm"

**Main Flow**
1. Thành viên xác nhận rời nhóm.
2. Hệ thống bỏ thành viên khỏi nhóm.
3. Các task đang giao cho thành viên chuyển thành chưa giao; task vẫn được giữ.
4. Nhóm biến mất khỏi danh sách nhóm của thành viên và không còn trong danh sách chọn người được giao.

**Exceptions**
- E1. Host rời nhóm: chưa quy định (xem Câu hỏi mở).

---

## Quản lý subtask nhóm

Host và Worker đều có thể xem, tạo, sửa tiêu đề, đổi trạng thái và xóa subtask của bất kỳ task nào trong nhóm. Khi xóa task cha, các subtask bị xóa theo. Người ngoài nhóm không có quyền truy cập.

## Danh sách và phân trang task nhóm

Danh sách nhóm lọc theo thành viên (bao gồm chưa giao) và trạng thái. Backend lọc rồi sắp xếp mọi task theo deadline tăng dần, không deadline cuối, sau đó phân trang 20 task. Khi đổi trang hoặc bộ lọc frontend tải trang tương ứng; đổi bộ lọc trở về trang đầu. Có hai nhóm hiển thị Overdue và Upcoming theo thời điểm deadline; task Done vẫn giữ trạng thái Done và vị trí theo deadline. Task Done có deadline đã qua được nhóm vào Overdue theo ngày, không được tính là task quá hạn trong thống kê.
