# Use Cases

- **Business Rules:** [task chung](../shared/task-business-rules.md), [group](business-rules.md).

- **Thuộc:** REQ-001
- **Quy ước:** use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md). Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).

Danh mục use case toàn dự án: [use-case-index.md](../use-case-index.md).

---

## UC-014: Tạo nhóm
**Liên quan:** US-16 · [BR-GRP-01](business-rules.md#br-grp-01)

**Tác nhân:** Người dùng
**Điểm bắt đầu:** Bấm "Tạo nhóm"

**Luồng chính: tạo nhóm**
1. Người dùng nhập tên nhóm và mô tả tùy chọn, rồi xác nhận tạo nhóm.
2. Hệ thống tạo nhóm, đặt người tạo làm Host và thành viên đầu tiên.
3. Nhóm xuất hiện trong danh sách nhóm do người dùng quản lý. Host không cần mời thành viên ngay khi tạo.

---

## UC-015: Mời thành viên vào nhóm
**Trạng thái:** Đã triển khai gửi lời mời. Xem trạng thái từng lời mời đã gửi và thu hồi là Future — ngoài V1. Đếm lời mời đến còn hiệu lực đã triển khai.
**Liên quan:** US-17, US-18, US-19 · [BR-GRP-06](business-rules.md#br-grp-06), [BR-GRP-08](business-rules.md#br-grp-08)
**Tác nhân:** Host
**Điều kiện tiên quyết:** Nhóm đã được tạo.

**Luồng chính**
1. Host mở chức năng mời trong nhóm đã tạo và nhập username người cần mời.
2. Hệ thống kiểm tra username thuộc một tài khoản và lời mời có thể được gửi.
3. Hệ thống tạo lời mời Pending có hạn 6 ngày và gửi email cho người được mời; email người nhận không được trả cho Host.
4. Host nhận thông báo lời mời đã được gửi.

Host chỉ được thu hồi lời mời Pending khi chức năng này được triển khai (BR-GRP-06).

**Luồng thay thế**
- Username không tồn tại: hệ thống không tạo lời mời và thông báo cho Host.
- Người dùng đã là thành viên: từ chối, không gửi email mới (409).
- Đã có lời mời Pending chưa hết hạn: từ chối gửi lại và thông báo đang chờ phản hồi. Nếu lời mời đã hết hạn, Host có thể mời lại.
- *(Future — ngoài V1)* Host thu hồi một lời mời Pending: lời mời bị thu hồi.

**Ngoại lệ**
- E1. *(Future — ngoài V1)* Thu hồi lời mời đã Accepted hoặc Rejected: từ chối.
- E2. Người không phải Host mời thành viên: từ chối.

---

## UC-016: Trả lời lời mời
**Liên quan:** US-20, US-21 · [BR-GRP-06](business-rules.md#br-grp-06), [BR-GRP-08](business-rules.md#br-grp-08)

**Tác nhân:** Người được mời
**Điểm bắt đầu:** Bấm chấp nhận hoặc từ chối trong email lời mời
**Điều kiện tiên quyết:** Lời mời đang Pending và chưa hết hạn; người dùng đăng nhập bằng tài khoản được mời.

**Luồng chính**
1. Người được mời bấm Chấp nhận trong email và mở ứng dụng.
2. Nếu chưa đăng nhập, người dùng đăng nhập bằng Google hoặc email và mật khẩu của tài khoản được mời (và chọn username nếu cần); ứng dụng tiếp tục đường dẫn lời mời.
3. Hệ thống kiểm tra đúng tài khoản được mời, lời mời còn hạn và Pending; sau đó chuyển sang Accepted và thêm thành viên.
4. Nhóm xuất hiện trong danh sách nhóm của người dùng; họ thấy toàn bộ task của nhóm và có thể được Host giao việc.

**Luồng thay thế**
- 2a. Người được mời chọn Từ chối: lời mời chuyển sang Rejected, người dùng không phải thành viên.
- Người được mời mở biểu tượng thông báo: hệ thống hiển thị số lời mời Pending còn hạn và hướng dẫn kiểm tra email để phản hồi.

**Ngoại lệ**
- E1. Lời mời hết hạn: thông báo lời mời không còn hiệu lực. Trường hợp lời mời đã bị thu hồi cũng bị từ chối khi chức năng thu hồi được triển khai *(Future — ngoài V1)*.
- E2. Đăng nhập sai tài khoản: từ chối, không thay đổi lời mời hoặc thành viên; người dùng có thể đăng xuất và đăng nhập đúng tài khoản.

---

## UC-017: Tạo task nhóm
**Liên quan:** US-22, US-23 · [BR-GRP-02](business-rules.md#br-grp-02), [BR-GRP-03](business-rules.md#br-grp-03), [BR-GRP-04](business-rules.md#br-grp-04), [BR-GRP-05](business-rules.md#br-grp-05), [BR-GRP-09](business-rules.md#br-grp-09), [BR-GRP-11](business-rules.md#br-grp-11), [BR-GRP-14](business-rules.md#br-grp-14), [BR-GRP-18](business-rules.md#br-grp-18), [BR-GRP-20](business-rules.md#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15)

**Tác nhân:** Host
**Điểm bắt đầu:** Bấm "Thêm task" trong nhóm.

**Luồng chính (tạo và giao)**
1. Host nhập tiêu đề, mô tả và deadline; task nhóm không có mức quan trọng. Chỉ chọn ngày thì mặc định 23:59 (BR-TASK-15).
2. Dropdown hiển thị username thành viên hiện tại, gồm Host, và lựa chọn None; không cần nhập chữ.
3. Host chọn một thành viên hoặc None, rồi xác nhận tạo task.
4. Hệ thống kiểm tra người được giao, nếu có, thuộc nhóm và tạo task Todo.
5. Task được đưa vào danh sách nhóm theo bộ lọc, thứ tự và phân trang hiện tại.

**Luồng thay thế**
- 2a. Host chọn chính mình: hợp lệ.
- 1a. Host tạo nhiều task cùng lúc từ biên bản hoặc văn bản phân việc: xem UC-027.

**Ngoại lệ**
- E1. Người không phải Host tạo task: từ chối (BR-GRP-02, BR-GRP-04).
- E2. Người được chọn không thuộc nhóm hoặc chưa Accepted: từ chối (BR-GRP-03).

---

## UC-018: Sửa task nhóm
**Liên quan:** US-22, US-23 · [BR-GRP-02](business-rules.md#br-grp-02), [BR-GRP-03](business-rules.md#br-grp-03), [BR-GRP-09](business-rules.md#br-grp-09), [BR-GRP-18](business-rules.md#br-grp-18), [BR-GRP-20](business-rules.md#br-grp-20), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15)
**Tác nhân:** Host

**Luồng chính**
1. Host chọn task và sửa nội dung, deadline hoặc người được giao.
2. Khi thay đổi người được giao, Host chọn thành viên của nhóm hoặc None để bỏ giao.
3. Hệ thống kiểm tra quyền và dữ liệu, rồi lưu thay đổi.

**Ngoại lệ:** Người không phải Host hoặc người được chọn không thuộc nhóm bị từ chối.

---

## UC-019: Xóa task nhóm
**Liên quan:** US-22 · [BR-GRP-02](business-rules.md#br-grp-02), [BR-GRP-13](business-rules.md#br-grp-13), [BR-GRP-18](business-rules.md#br-grp-18), [BR-GRP-20](business-rules.md#br-grp-20), [BR-TASK-04](../shared/task-business-rules.md#br-task-04)
**Tác nhân:** Host

**Luồng chính**
1. Host chọn xóa task của nhóm.
2. Hệ thống kiểm tra quyền, xóa task cùng subtask và bình luận.
3. Task không còn xuất hiện trong danh sách nhóm. Lịch sử nhắc việc cũng sẽ bị xóa khi chức năng nhắc việc được triển khai *(Future — ngoài V1)*.

**Ngoại lệ:** Người không phải Host bị từ chối.

---

## UC-020: Xem và lọc task nhóm
**Liên quan:** US-24, US-25 · [BR-GRP-05](business-rules.md#br-grp-05), [BR-GRP-11](business-rules.md#br-grp-11), [BR-GRP-14](business-rules.md#br-grp-14), [BR-GRP-18](business-rules.md#br-grp-18), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-16](../shared/task-business-rules.md#br-task-16)
**Tác nhân:** Host hoặc Worker.

**Luồng chính**
Host và Worker xem được mọi task của nhóm; người ngoài nhóm bị từ chối. Người dùng lọc theo thành viên (bao gồm chưa giao) và trạng thái. Task được xếp theo deadline tăng dần, không deadline cuối, và hiển thị theo từng trang 20 task; khi đổi bộ lọc, danh sách trở về trang đầu. Mọi thành viên có cùng các lựa chọn lọc. Người dùng chọn task để mở chat (UC-023).

Thay đổi task và subtask được đồng bộ trực tiếp tới thành viên đang mở nhóm, giữ bộ lọc và trang hiện tại nếu trang vẫn hợp lệ. Sau khi kết nối lại, dữ liệu được tải lại.

Task được chia vào Overdue và Upcoming theo thời điểm deadline. Task Done vẫn giữ trạng thái Done và vị trí theo deadline; task Done có deadline đã qua nằm trong Overdue nhưng không được tính là quá hạn trong thống kê.

---

## UC-021: Đổi trạng thái task nhóm
**Liên quan:** US-26 · [BR-GRP-04](business-rules.md#br-grp-04), [BR-GRP-05](business-rules.md#br-grp-05), [BR-GRP-18](business-rules.md#br-grp-18), [BR-GRP-20](business-rules.md#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-08](../shared/task-business-rules.md#br-task-08)
**Tác nhân:** Host hoặc Worker.

**Luồng chính**
Host hoặc Worker chọn Todo, In progress hoặc Done trên bất kỳ task nào của nhóm. Hệ thống kiểm tra thành viên rồi lưu thay đổi; người ngoài nhóm bị từ chối. Task giữ thứ tự theo deadline khi hoàn thành hoặc mở lại. Task Done không được tính là quá hạn; task được mở lại có deadline đã qua được tính quá hạn.

---

## UC-022: Quản lý subtask nhóm

**Liên quan:** US-27 · [BR-GRP-12](business-rules.md#br-grp-12), [BR-GRP-18](business-rules.md#br-grp-18), [BR-GRP-20](business-rules.md#br-grp-20), [BR-GRP-21](business-rules.md#br-grp-21), [BR-GRP-22](business-rules.md#br-grp-22), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-04](../shared/task-business-rules.md#br-task-04)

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
- Khi chọn xóa, hệ thống hỏi ngay tại dòng subtask. Delete xác nhận, Cancel, Esc hoặc bấm ra ngoài hủy thao tác (BR-GRP-22).
- Khi task cha bị xóa, các subtask của task đó cũng bị xóa theo UC-019.

**Ngoại lệ**
- Người ngoài nhóm không được xem hoặc quản lý subtask.
- Task hoặc subtask không tồn tại, hoặc subtask không thuộc task đã chọn: từ chối thao tác.
- Tiêu đề subtask rỗng: không tạo hoặc lưu thay đổi.
- Người khác đổi tiêu đề khi đang nhập: giữ nguyên bản sửa cho đến lúc xác nhận. Nếu xung đột, hiển thị tiêu đề mới nhất và cho chọn lấy bản mới hoặc lưu bản đang gõ theo [BR-GRP-21](business-rules.md). Trường hợp cùng kết quả hoặc chỉ đổi trạng thái không chặn lưu tiêu đề.
- Người khác xóa subtask trong lúc sửa hoặc xác nhận xóa: gỡ dòng và thông báo theo [BR-GRP-21 và BR-GRP-22](business-rules.md).

**Ghi chú:** Thay đổi được đồng bộ tới các thành viên đang mở nhóm.

---

## UC-023: Bình luận trên task nhóm
**Liên quan:** US-24, US-28 · [BR-GRP-04](business-rules.md#br-grp-04), [BR-GRP-10](business-rules.md#br-grp-10), [BR-GRP-18](business-rules.md#br-grp-18)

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

**Ghi chú:** Worker bình luận được trên task giao cho người khác hoặc chưa giao. Người đang mở chat nhận bình luận mới trực tiếp.

---

## UC-024: Nhắc việc qua email
**Trạng thái:** Future — ngoài V1
**Liên quan:** US-29 · [BR-REM-01](business-rules.md#br-rem-01), [BR-REM-02](business-rules.md#br-rem-02)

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

---

## UC-025: Rời nhóm
**Trạng thái:** Future — ngoài V1
**Liên quan:** US-30 · [BR-GRP-07](business-rules.md#br-grp-07)

**Tác nhân:** Thành viên (Worker)
**Điểm bắt đầu:** Bấm "Rời nhóm"

**Luồng chính**
1. Thành viên xác nhận rời nhóm.
2. Hệ thống bỏ thành viên khỏi nhóm.
3. Các task đang giao cho thành viên chuyển thành chưa giao; task vẫn được giữ.
4. Nhóm biến mất khỏi danh sách nhóm của thành viên và không còn trong danh sách chọn người được giao.

---

## UC-026: Xem các task nhóm được giao

**Trạng thái:** Đã triển khai
**Liên quan:** US-31 · [BR-GRP-15](business-rules.md#br-grp-15), [BR-GRP-16](business-rules.md#br-grp-16), [BR-GRP-17](business-rules.md#br-grp-17), [BR-GRP-19](business-rules.md#br-grp-19), [BR-GRP-20](business-rules.md#br-grp-20), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-16](../shared/task-business-rules.md#br-task-16)
**Tác nhân:** Người dùng đã đăng nhập, là Host hoặc Worker của một hay nhiều nhóm.
**Điểm bắt đầu:** Người dùng mở nơi tổng hợp task nhóm được giao.

**Luồng chính**
1. Người dùng mở danh sách tổng hợp task nhóm được giao cho mình.
2. Hệ thống hiển thị các task được giao từ những nhóm người dùng đang tham gia, cùng nhóm tương ứng.
3. Người dùng chọn mũi tên điều hướng của một task.
4. Hệ thống mở trang nhóm chứa task đó; người dùng tiếp tục làm việc theo quyền của mình trong nhóm.

**Luồng thay thế**
- Nếu không có task nhóm nào được giao, hệ thống hiển thị trạng thái danh sách trống.

**Ghi chú:** Đây là nơi tổng hợp task nhóm, không làm thay đổi danh sách task cá nhân. Việc đưa task nhóm vào My Tasks vẫn là [OQ-PER-01](../personal-feature/open-questions.md).

Người dùng chọn Start date hoặc End date (hoặc cả hai) rồi bấm Search. Danh sách áp dụng BR-GRP-19 và quay về trang đầu.

Theo BR-GRP-20, danh sách đang mở tự cập nhật trong phạm vi lọc hiện tại; khi kết nối lại, hệ thống lấy lại dữ liệu.

Trong Group Tasks, người dùng mở rộng thẻ task để xem subtask theo cùng bố cục của trang nhóm. Danh sách đang mở cập nhật tại chỗ khi thành viên thay đổi subtask.

## UC-032: Xem và tìm kiếm My Teams

**Liên quan:** US-41 · [BR-GRP-01](business-rules.md#br-grp-01), [BR-GRP-23](business-rules.md#br-grp-23)
**Tác nhân:** Người dùng đã đăng nhập, đã chọn username.

1. Người dùng mở Team trong sidebar để vào My Teams, mặc định Managed Teams.
2. Hệ thống tải nhóm người dùng là thành viên và chia Managed Teams (Host) / Joined Teams (Worker), hiển thị tổng số từng tab.
3. Người dùng chọn tab và tìm theo tên hoặc mô tả nhóm; số kết quả và danh sách thay đổi tương ứng.
4. Thẻ nhóm hiển thị vai trò, mô tả, thành viên, task đang mở, ngày tham gia; Open team mở danh sách task của nhóm.
5. Host có thể tạo nhóm và mời thành viên (UC-014/015); Worker chỉ mở nhóm theo quyền hiện tại.

Nếu không có kết quả, hiển thị trạng thái trống. Không hỗ trợ rời/xóa nhóm trong V1.
