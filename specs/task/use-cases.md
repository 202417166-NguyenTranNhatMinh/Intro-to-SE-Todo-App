# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái và bình luận trên mọi task của nhóm.

| ID | Tên | Actor chính |
|---|---|---|
| UC-001 | Đăng nhập và đăng xuất bằng Google | Người dùng |
| UC-002 | Quản lý task cá nhân | Người dùng |
| UC-003 | Xem danh sách task (lọc và tìm kiếm chỉ ở nhóm) | Người dùng, Host, Worker |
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

## UC-002: Quản lý task cá nhân
**Liên quan:** US-03 đến US-06 · BR-TASK-01 đến BR-TASK-06

**Actor:** Người dùng (đã đăng nhập)
**Trigger:** Bấm "Thêm task", hoặc chọn sửa, xóa, thêm subtask trên một task

**Main Flow (tạo task)**
1. Người dùng nhập tiêu đề, mô tả, deadline và chọn mức quan trọng (mặc định Bình thường).
2. Người dùng gửi form.
3. Hệ thống kiểm tra tiêu đề không rỗng.
4. Hệ thống tạo task với trạng thái Chưa làm (Todo).
5. Task xuất hiện trong danh sách đúng vị trí theo cách xem hiện tại (UC-003).

**Alternative Flows**
- 2a. Sửa task: người dùng đổi tiêu đề, mô tả, deadline hoặc mức quan trọng, trạng thái done/chưa done; task tự chuyển nhóm và vị trí theo BR-TASK-10 và BR-TASK-11. Đổi từ Done về chưa Done: xem UC-007.
- 2b. Xóa task: hệ thống xóa task và toàn bộ subtask của nó.
- 2c. Thêm subtask: subtask thuộc đúng một task cha và có trạng thái riêng.

**Exceptions**
- E1. Tiêu đề rỗng: từ chối, không tạo task.
- E2. Task không tồn tại hoặc không thuộc người dùng: không cho truy cập.

**Ghi chú:** deadline được phép ở quá khứ, không phải lỗi (BR-TASK-06). Mức quan trọng chỉ có ở task cá nhân (BR-TASK-02).

---

## UC-003: Xem danh sách task (lọc và tìm kiếm chỉ ở nhóm)
**Liên quan:** US-07 đến US-10, US-19, US-21 · BR-TASK-05, BR-TASK-07, BR-TASK-09 đến BR-TASK-12, BR-GRP-05

**Actor:** Người dùng (cá nhân), Host, Worker
**Trigger:** Mở danh sách task

**Main Flow**
1. Hệ thống lấy task trong phạm vi của người dùng: danh sách cá nhân lấy task của họ; danh sách nhóm lấy **toàn bộ task của nhóm**, giống nhau với Host và Worker.
2. Hệ thống sắp xếp theo cách xem: danh sách cá nhân mặc định theo mức quan trọng; danh sách nhóm luôn theo thời gian.
3. Hệ thống hiển thị task chưa hoàn thành trước, task đã hoàn thành ở phần riêng phía sau (gạch ngang).
4. Ngày deadline của task quá hạn hiển thị khác màu.
5. Ở nhóm, màn hình có hai phần dùng chung cho Host và Worker: danh sách task và cửa sổ chat của task đang chọn (UC-008). Host có thêm nút thêm, sửa, xóa, giao, nhắc việc; Worker không có các nút này.

**Alternative Flows**
- 2a. Người dùng cá nhân bấm nút chuyển cách xem: danh sách sắp xếp lại; hệ thống lưu lựa chọn theo tài khoản và dùng lại ở lần mở sau, kể cả thiết bị khác.
- 2b. Ở danh sách nhóm, mọi thành viên (Host, Worker) chọn bộ lọc người được giao từ dropdown thành viên, tất cả hoặc "chưa giao"; có thể lọc theo trạng thái, deadline và tìm từ khóa trong tiêu đề. Danh sách cá nhân không có lọc hay tìm kiếm: người dùng chỉ dùng hai cách xem.
- 3a. Task Done được mở lại (UC-007): task rời phần Done và quay lại phần việc đang làm, đúng vị trí theo cách xem hiện tại (theo thời gian, hoặc theo nhóm mức quan trọng ở danh sách cá nhân).
- 4a. Khi thời điểm deadline (ngày, giờ và phút) đã qua: task chưa Done trở thành quá hạn và tự chuyển nhóm.

**Exceptions**
- E1. Danh sách trống: hiển thị trạng thái trống.
- E2. Người ngoài nhóm mở danh sách nhóm: không cho truy cập.

**Quy tắc sắp xếp (tóm tắt)**
- Theo thời gian: deadline gần nhất trước (quá hạn nằm đầu), không có deadline nằm cuối, cùng deadline thì tạo trước đứng trước.
- Theo mức quan trọng (chỉ cá nhân): 4 nhóm theo thứ tự Quan trọng quá hạn, Quan trọng chưa quá hạn, Bình thường quá hạn, Bình thường chưa quá hạn; trong mỗi nhóm theo thời gian.
- Task Done: phần riêng ở mọi cách xem, cập nhật gần nhất đứng trước, không bao giờ quá hạn.
- Task vừa mở lại từ Done được xếp như mọi task chưa Done khác theo các quy tắc trên, không giữ vị trí cũ trong phần Done.

---

## UC-007: Đổi trạng thái task
**Liên quan:** US-11, US-20 · BR-TASK-01, BR-TASK-05, BR-TASK-07, BR-TASK-08, BR-TASK-12, BR-GRP-04

**Actor:** Chủ task (cá nhân); mọi thành viên nhóm gồm Host và Worker (task nhóm)
**Trigger:** Chọn trạng thái mới cho một task

**Main Flow**
1. Người dùng chọn trạng thái mới (Todo, In progress hoặc Done).
2. Hệ thống kiểm tra quyền: với task cá nhân là chủ task; với task nhóm là thành viên của nhóm, không phân biệt có được giao hay không.
3. Hệ thống cập nhật trạng thái.
4. Task chuyển nhóm và vị trí trong danh sách; task Done xuống phần Done, gạch ngang và không còn bị coi là quá hạn.

**Alternative Flows**
- 1a. Mở lại task Done (về In progress hoặc Todo): hợp lệ, đi theo mọi hướng. Task rời phần Done và được đẩy lên lại phần việc đang làm, đúng vị trí theo cách xem người dùng đang chọn: xem theo thời gian thì theo deadline; xem theo mức quan trọng (task cá nhân) thì vào đúng một trong 4 nhóm. Nếu deadline đã qua thì task lại quá hạn và nằm ở đầu nhóm tương ứng.

**Exceptions**
- E1. Người ngoài nhóm đổi trạng thái task nhóm: từ chối.
- E2. Người dùng khác đổi trạng thái task cá nhân không phải của mình: từ chối.

---
