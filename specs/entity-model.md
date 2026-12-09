# Entity Model

Mô tả tên gọi, ý nghĩa, trạng thái và quan hệ. Chưa nói về kiểu dữ liệu, index hay khóa ngoại: phần đó thuộc bước thiết kế (plan) khi sinh ERD và migration.

## Thuật ngữ
| Thuật ngữ | Nghĩa |
|---|---|
| Host | Người tạo nhóm; mỗi nhóm đúng một Host. Được thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc, lập báo cáo |
| Worker | Thành viên của nhóm không phải Host. Thấy mọi task của nhóm, đổi trạng thái và bình luận trên mọi task |
| Người được giao | Thuộc tính của task nhóm: thành viên (Host hoặc Worker) chịu trách nhiệm task đó. Không ảnh hưởng quyền: Worker không được giao vẫn tác động được lên task |
| Thành viên | Người có lời mời Accepted trong nhóm, cùng với Host |
| Task đang mở | Task có trạng thái Todo hoặc In progress |
| Quá hạn (overdue) | Task chưa Done có deadline đã qua (theo ngày, giờ và phút, giờ Việt Nam). Task Done không bao giờ quá hạn |
| Bản nháp task | Danh sách task và subtask do AI soạn từ văn bản của Host, hiển thị trong popup chỉnh sửa. Chưa phải dữ liệu: không lưu trong DB cho đến khi Host chốt |
| Danh sách cá nhân / nhóm | Hai phạm vi của task: thuộc một người dùng, hoặc thuộc một nhóm. Danh sách nhóm là màn hình dùng chung của mọi thành viên |

## User
- Đại diện: một người dùng đăng nhập bằng Google.
- Thuộc tính: `google_id` (định danh), email, tên hiển thị, username duy nhất (không phân biệt hoa/thường, lưu chữ thường, có thể đổi trong Profile), cách xem danh sách cá nhân (`IMPORTANCE` hoặc `TIME`, mặc định `IMPORTANCE`).
- Có nhiều: Task cá nhân, Membership, Comment.
- Là Host của: nhiều Group.

Tài khoản cũ hoặc mới chưa có username phải chọn trước khi sử dụng ứng dụng. Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới.

## Phiên đăng nhập (không phải entity lưu trong DB)
- Phiên là một JWT do backend phát hành sau khi xác thực Google, lưu trong cookie HttpOnly. Không có bảng Session.
- JWT chứa định danh User (`sub`) và thời điểm hết hạn (7 ngày). Đăng xuất xóa cookie.
- Hệ quả: không thu hồi được token trước khi hết hạn. Nếu sau này cần (đăng xuất mọi thiết bị, khóa tài khoản), mới thêm bảng lưu phiên.

## Bản nháp task (không phải entity lưu trong DB)
- Đại diện: kết quả AI soạn từ văn bản Host dán hoặc từ tệp PDF/DOCX Host tải lên. Gồm danh sách task, mỗi task có tiêu đề, mô tả, deadline (có thể trống) và danh sách subtask (mỗi subtask có tiêu đề). Không có người được giao do AI gợi ý, không có mức quan trọng.
- Chỉ tồn tại ở frontend trong popup chỉnh sửa. Đóng popup hoặc tải lại trang thì mất; không có bảng Draft. Backend cũng không giữ văn bản gốc hay tệp đã tải lên sau khi xử lý xong.
- Host chỉnh sửa tùy ý, kể cả chọn người được giao (từ các thành viên đã Accepted). Khi Host chốt, danh sách đã chỉnh được gửi lên, backend kiểm tra lại rồi tạo các Task (trạng thái `Todo`) và Subtask trong một giao dịch. Chỉ lúc đó mới có dữ liệu trong DB.
- Deadline trong bản nháp do backend đổi từ cách viết trong văn bản: ngày tương đối được tính từ ngày hôm nay (giờ Việt Nam), ghi ngày nhưng không ghi giờ thì là 23:59 ngày đó; nếu ghi giờ và phút cụ thể thì giữ thời gian đó. Không xác định được thì để trống.

## Group
- Đại diện: một nhóm làm việc.
- Thuộc tính: tên.
- Có một: Host (User). Có nhiều: Membership, Invitation, Task nhóm, ProgressReport (tối đa 2). Bản nháp task của Host không thuộc Group trong DB (xem mục Bản nháp task).

## Invitation
- Đại diện: lời mời một tài khoản tham gia nhóm. Host tìm người nhận bằng username; lời mời tham chiếu người nhận bằng user ID.
- Thuộc: Group. Trạng thái: `Pending`, `Accepted`, `Rejected`, `Expired`. Lời mời có hạn 6 ngày, có token bí mật chỉ lưu dưới dạng hash; chỉ tài khoản được mời có thể phản hồi.
- Host chỉ thu hồi được lời mời `Pending`. Thu hồi coi như lời mời bị xóa (giả định, vì chưa có trạng thái riêng).

## Membership
- Đại diện: một người là thành viên của một nhóm.
- Thuộc: User, Group. Sinh ra khi lời mời Accepted (Host cũng là thành viên).
- Mất khi thành viên rời nhóm; task đang giao cho họ chuyển thành chưa giao.

## Task
- Đại diện: một công việc.
- Thuộc tính: tiêu đề (bắt buộc), mô tả, deadline (ngày, giờ và phút, có thể trống), trạng thái, thời điểm tạo, thời điểm cập nhật.
- Trạng thái: `Todo`, `In progress`, `Done` (đổi qua lại theo mọi hướng). Task `Done` được đổi về `Todo` hoặc `In progress` thì không còn thuộc phần Done: vị trí của nó được tính lại như mọi task chưa Done (theo thời gian, hoặc theo mức quan trọng với task cá nhân), và quá hạn nếu deadline đã qua.
- Phạm vi: thuộc **một User** (task cá nhân) hoặc thuộc **một Group** (task nhóm).
- Chỉ task cá nhân có: mức quan trọng `Normal` (mặc định) hoặc `Important`. Task nhóm không có mức quan trọng.
- Chỉ task nhóm có: người được giao (User, tối đa một, có thể trống).
- Có nhiều: Subtask. Task nhóm có nhiều: Comment và nhiều ReminderLog.
- Quyền với task nhóm: chỉ Host tạo (từng task hoặc hàng loạt từ bản nháp AI), sửa, xóa, giao; mọi thành viên đổi trạng thái.
- Xóa task nhóm thì xóa toàn bộ dữ liệu gắn với task: Subtask, Comment, ReminderLog. Ngoại lệ: ReportTaskSnapshot trong báo cáo đã lưu vẫn giữ nguyên để báo cáo sau còn nhận ra task đã bị xóa (giả định, cần nhóm xác nhận).

## Subtask
- Đại diện: công việc con của một task.
- Thuộc đúng một Task cha. Có trạng thái riêng. Xóa task cha thì xóa subtask.
- Subtask của task nhóm: mọi thành viên nhóm, gồm Host và Worker, được xem, tạo, sửa, xóa và đổi trạng thái (BR-GRP-12).

## Comment
- Đại diện: một bình luận văn bản trên task nhóm; các bình luận của một task tạo thành cửa sổ chat của task đó.
- Thuộc: Task, người gửi (User, là thành viên của nhóm). Có nội dung và thời điểm gửi.
- Mọi thành viên gửi được trên mọi task của nhóm.
- Chưa có trả lời lồng nhau, sửa hay xóa.

## ProgressReport
- Đại diện: một báo cáo tiến độ của nhóm.
- Thuộc: Group (giữ tối đa 2 báo cáo gần nhất). Có: nhận xét của AI (mỗi nhận định, rủi ro, gợi ý kèm lời giải thích ngắn; phần gợi ý việc nên làm trước nêu tên người đảm nhận), số liệu do backend tính, thời điểm tạo, phần so với lần trước (trừ báo cáo đầu tiên).
- Phần so với lần trước chỉ nói về tiến độ task (hoàn thành, bắt đầu, mở lại, thêm, xóa, đổi deadline, quá hạn, số việc còn lại), không có thông tin thành viên.
- Có nhiều: ReportTaskSnapshot.

## ReportTaskSnapshot
- Đại diện: ảnh chụp một task của nhóm lúc tạo báo cáo.
- Thuộc: ProgressReport. Có: id task, tiêu đề, trạng thái, deadline, trạng thái quá hạn.
- Không lưu người được giao, vì phần so sánh không xét thành viên.

## ReminderLog
- Đại diện: một lần Host nhắc việc qua email.
- Thuộc: Task. Có: thời điểm gửi. Dùng để giới hạn một email nhắc mỗi task mỗi giờ. Bị xóa khi task bị xóa.

## Quan hệ tóm tắt
- User 1 — n Task cá nhân.
- Group 1 — n Task nhóm; Group 1 — n Membership; Group 1 — n Invitation; Group 1 — tối đa 2 ProgressReport.
- Task 1 — n Subtask; Task nhóm 1 — n Comment; Task nhóm 1 — n ReminderLog.
- Task nhóm — 0..1 người được giao (User, thành viên của nhóm).
- ProgressReport 1 — n ReportTaskSnapshot.

## Vòng đời
- **Task:** `Todo`, `In progress`, `Done`; đi qua lại theo mọi hướng, kể cả `Done` về `In progress` hoặc `Todo` (khi đó task quay lại phần việc đang làm theo cách xem hiện tại).
- **Invitation:** `Pending` đến `Accepted` hoặc `Rejected`; `Pending` có thể bị Host thu hồi.
