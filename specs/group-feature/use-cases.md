# Use Cases

- **Business Rules:** [task chung](../shared/task-business-rules.md), [group](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-004: Tạo nhóm và mời thành viên
**Liên quan:** US-12 đến US-15 · BR-GRP-01, BR-GRP-06, BR-GRP-08

**Tác nhân:** Người dùng, sau đó là Host
**Điểm bắt đầu:** Bấm "Tạo nhóm", hoặc "Mời thành viên" trong nhóm

**Luồng chính**
1. Người dùng đặt tên và tạo nhóm; họ trở thành Host (mỗi nhóm đúng một Host).
2. Host nhập username người cần mời.
3. Hệ thống kiểm tra username thuộc một tài khoản.
4. Hệ thống tạo lời mời Pending liên kết user ID người nhận, có hạn 6 ngày, và gửi email qua Resend; email người nhận không được trả cho Host.
5. Host nhận thông báo lời mời đã được gửi. Việc xem trạng thái các lời mời là chức năng trong tương lai.

**Luồng thay thế**
- 3a. Username không tồn tại: hệ thống không tạo lời mời và thông báo cho Host.
- 3b. Đã có lời mời Pending chưa hết hạn: từ chối gửi lại và thông báo đang chờ phản hồi. Nếu lời mời đã hết hạn, Host có thể mời lại.
- 5a. Host thu hồi một lời mời Pending: lời mời bị thu hồi.

**Ngoại lệ**
- E1. Thu hồi lời mời đã Accepted hoặc Rejected: từ chối.
- E2. Người không phải Host mời thành viên: từ chối.

---

## UC-005: Trả lời lời mời
**Liên quan:** US-16 · BR-GRP-06

**Tác nhân:** Người được mời
**Điểm bắt đầu:** Bấm chấp nhận hoặc từ chối trong email lời mời
**Điều kiện tiên quyết:** Lời mời đang Pending và chưa hết hạn; người dùng đăng nhập bằng tài khoản được mời.

**Luồng chính**
1. Người được mời bấm Chấp nhận trong email và mở ứng dụng.
2. Nếu chưa đăng nhập, người dùng đăng nhập Google (và chọn username nếu cần); ứng dụng tiếp tục đường dẫn lời mời.
3. Hệ thống kiểm tra đúng tài khoản được mời, lời mời còn hạn và Pending; sau đó chuyển sang Accepted và thêm thành viên.
4. Nhóm xuất hiện trong danh sách nhóm của người dùng; họ thấy toàn bộ task của nhóm và có thể được Host giao việc.

**Luồng thay thế**
- 2a. Người được mời chọn Từ chối: lời mời chuyển sang Rejected, người dùng không phải thành viên.

**Ngoại lệ**
- E1. Lời mời đã bị thu hồi hoặc hết hạn: thông báo lời mời không còn hiệu lực.
- E2. Đăng nhập sai tài khoản: từ chối, không thay đổi lời mời hoặc thành viên; người dùng có thể đăng xuất và đăng nhập đúng tài khoản.

---

## UC-006: Quản lý task nhóm
**Liên quan:** US-17, US-18 · BR-GRP-02 đến BR-GRP-05, BR-GRP-09, BR-GRP-13, BR-GRP-14

**Tác nhân:** Host
**Điểm bắt đầu:** Bấm "Thêm task" trong nhóm, chọn sửa hoặc xóa task, hoặc bấm "Assign Worker"

**Luồng chính (tạo và giao)**
1. Host nhập tiêu đề, mô tả và deadline; task nhóm không có mức quan trọng.
2. Dropdown hiển thị username thành viên hiện tại, gồm Host, và lựa chọn None; không cần nhập chữ.
3. Host chọn một thành viên hoặc None, rồi xác nhận tạo task.
4. Hệ thống kiểm tra người được giao, nếu có, thuộc nhóm và tạo task Todo.
5. Task được đưa vào danh sách nhóm theo bộ lọc, thứ tự và phân trang hiện tại.

**Luồng thay thế**
- 2a. Host chọn chính mình: hợp lệ.
- 2b. Khi sửa task, Host có thể giao lại hoặc chọn None để bỏ giao; mỗi task có tối đa một người được giao.
- 1a. Host tạo nhiều task cùng lúc từ biên bản hoặc văn bản phân việc: xem UC-009.
- 3a. Host sửa task (nội dung, deadline, người được giao) hoặc xóa task.
- 3b. Xóa task: hệ thống xóa task cùng toàn bộ dữ liệu liên quan: subtask, bình luận, lịch sử nhắc việc.

**Ngoại lệ**
- E1. Người không phải Host tạo, sửa, xóa hoặc giao: từ chối (BR-GRP-02, BR-GRP-04).
- E2. Người được chọn không thuộc nhóm hoặc chưa Accepted: từ chối (BR-GRP-03).

---

## UC-008: Bình luận trên task nhóm
**Liên quan:** US-22 · BR-GRP-04, BR-GRP-10

**Tác nhân:** Host, Worker (mọi task nhóm)
**Điểm bắt đầu:** Nhập bình luận ở cửa sổ chat của task trên màn hình nhóm

**Luồng chính**
1. Người dùng mở chat của task từ danh sách; hệ thống tải toàn bộ bình luận của task.
2. Người dùng nhập nội dung văn bản và gửi.
3. Hệ thống kiểm tra người dùng là thành viên của nhóm.
4. Hệ thống lưu bình luận cùng người gửi và thời gian gửi.
5. Bình luận hiển thị trong danh sách theo thứ tự thời gian.

**Ngoại lệ**
- E1. Người ngoài nhóm bình luận: từ chối.
- E2. Nội dung rỗng: không gửi.

**Ghi chú:** Worker bình luận được trên task giao cho người khác hoặc chưa giao. Chưa có trả lời lồng nhau, sửa lịch sử bình luận hoặc đồng bộ thời gian thực; người đang mở chat cần tải lại hoặc mở lại để thấy bình luận mới của thành viên khác.

---

## UC-011: Nhắc việc qua email
**Liên quan:** US-23 · BR-REM-01, BR-REM-02

**Tác nhân:** Host
**Điểm bắt đầu:** Bấm "Nhắc việc" ở một task đã giao

**Luồng chính**
1. Host chọn nhắc việc cho một task đã giao.
2. Hệ thống kiểm tra người dùng là Host.
3. Hệ thống kiểm tra task chưa được nhắc trong 1 giờ qua.
4. Hệ thống gửi email tới người được giao kèm thông tin công việc và deadline.
5. Hệ thống ghi lại thời điểm nhắc và thông báo cho Host.

**Ngoại lệ**
- E1. Người không phải Host: từ chối.
- E2. Task đã được nhắc trong 1 giờ qua: từ chối, không gửi email.
- E3. Task chưa giao cho ai: không gửi *(đề xuất)*.

---

## UC-012: Rời nhóm
**Liên quan:** US-24 · BR-GRP-07

**Tác nhân:** Thành viên (Worker)
**Điểm bắt đầu:** Bấm "Rời nhóm"

**Luồng chính**
1. Thành viên xác nhận rời nhóm.
2. Hệ thống bỏ thành viên khỏi nhóm.
3. Các task đang giao cho thành viên chuyển thành chưa giao; task vẫn được giữ.
4. Nhóm biến mất khỏi danh sách nhóm của thành viên và không còn trong danh sách chọn người được giao.

**Ngoại lệ**
- E1. Host rời nhóm: chưa quy định (xem Câu hỏi mở).

---

## UC-014: Quản lý subtask nhóm

**Liên quan:** US-38 · BR-GRP-12, BR-TASK-03, BR-TASK-04

**Tác nhân:** Host hoặc Worker
**Điểm bắt đầu:** Thành viên mở subtask của một task nhóm.
**Điều kiện tiên quyết:** Người dùng là thành viên của nhóm và task thuộc nhóm đó. Task có thể được giao cho bất kỳ thành viên nào hoặc chưa giao.

**Luồng chính: tạo subtask**
1. Thành viên mở danh sách subtask của task.
2. Thành viên nhập tiêu đề và chọn thêm subtask.
3. Hệ thống kiểm tra quyền và nội dung, rồi tạo subtask thuộc task đó.
4. Subtask mới xuất hiện trong danh sách.

**Luồng thay thế**
- Thành viên xem, sửa tiêu đề, đổi trạng thái hoặc xóa một subtask hiện có; hệ thống kiểm tra quyền và cập nhật danh sách tương ứng.
- Khi task cha bị xóa, các subtask của task đó cũng bị xóa theo UC-006.

**Ngoại lệ**
- Người ngoài nhóm không được xem hoặc quản lý subtask.
- Task hoặc subtask không tồn tại, hoặc subtask không thuộc task đã chọn: từ chối thao tác.
- Tiêu đề subtask rỗng: không tạo hoặc lưu thay đổi.

**Ghi chú:** Các thành viên khác đang mở nhóm cần tải lại để thấy thay đổi; đồng bộ trực tiếp là chức năng tương lai.

## Danh sách và phân trang task nhóm

Người dùng lọc danh sách theo thành viên (bao gồm chưa giao) và trạng thái. Task được xếp theo deadline tăng dần, không deadline cuối, và hiển thị theo từng trang 20 task; khi đổi bộ lọc, danh sách trở về trang đầu. Có hai nhóm hiển thị Overdue và Upcoming theo thời điểm deadline; task Done vẫn giữ trạng thái Done và vị trí theo deadline. Task Done có deadline đã qua được nhóm vào Overdue theo thời điểm deadline, không được tính là task quá hạn trong thống kê.

## UC-003: Xem và lọc task nhóm

Host và Worker xem được mọi task của nhóm; dữ liệu được lọc theo thành viên và trạng thái, rồi hiển thị theo thứ tự deadline và phân trang như trên. Mọi thành viên có cùng các lựa chọn lọc; người ngoài nhóm bị từ chối. Người dùng chọn task để mở chat (UC-008). Quyền thao tác task tuân theo BR-GRP-02 và BR-GRP-04.

## UC-007: Đổi trạng thái task nhóm

Host hoặc Worker chọn Todo, In progress hoặc Done trên bất kỳ task nào của nhóm. Hệ thống kiểm tra thành viên rồi lưu thay đổi; người ngoài nhóm bị từ chối. Task giữ thứ tự theo deadline khi hoàn thành hoặc mở lại. Task Done không được tính là quá hạn; task được mở lại có deadline đã qua được tính quá hạn.
