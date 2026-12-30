# Entity Model

Business Rules liên quan: [auth](auth-feature/business-rules.md), [personal](personal-feature/business-rules.md), [task chung](shared/task-business-rules.md), [group](group-feature/business-rules.md) và [AI](ai-feature/business-rules.md).

Mô tả tên gọi, ý nghĩa, trạng thái và quan hệ. Chưa nói về kiểu dữ liệu, index hay khóa ngoại: phần đó thuộc bước thiết kế (plan) khi sinh ERD và migration.

## Thuật ngữ
| Thuật ngữ | Nghĩa |
|---|---|
| Host | Người tạo nhóm; mỗi nhóm đúng một Host. Được thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc |
| Worker | Thành viên của nhóm không phải Host. Thấy mọi task của nhóm, đổi trạng thái và bình luận trên mọi task |
| Người được giao | Thuộc tính của task nhóm: thành viên (Host hoặc Worker) chịu trách nhiệm task đó. Không ảnh hưởng quyền: Worker không được giao vẫn tác động được lên task |
| Thành viên | Người có lời mời Accepted trong nhóm, cùng với Host |
| Task đang mở | Task có trạng thái Todo hoặc In progress |
| Quá hạn (overdue) | Task chưa Done có deadline đã qua (theo ngày, giờ và phút, giờ Việt Nam). Task Done không bao giờ quá hạn |
| Bản nháp task | Danh sách task và subtask do AI soạn từ văn bản của Host, hiển thị trong popup chỉnh sửa. Chưa phải dữ liệu: không lưu trong DB cho đến khi Host chốt |
| Danh sách cá nhân / nhóm | Hai phạm vi của task: thuộc một người dùng, hoặc thuộc một nhóm. Danh sách nhóm là màn hình dùng chung của mọi thành viên |

## User
- Đại diện: một người dùng đăng nhập bằng Google hoặc email và mật khẩu.
- Thuộc tính: `id` nội bộ, `google_id` hoặc hash mật khẩu, digest và hạn dùng của link khôi phục, email duy nhất theo lower(trim(email)), tên hiển thị, username duy nhất (không phân biệt hoa/thường, lưu chữ thường, có thể đổi trong Profile), cách xem danh sách cá nhân (`IMPORTANCE` hoặc `TIME`, mặc định `IMPORTANCE`).
- Có nhiều: Task cá nhân, Membership, Comment.
- Là Host của: nhiều Group.

Tài khoản cũ hoặc mới chưa có username phải chọn trước khi sử dụng ứng dụng. Username gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới.

## Đăng ký chờ xác minh
- Email chưa có tài khoản, tên hiển thị, password hash, digest token và hạn 30 phút. Khi xác minh hợp lệ, tạo User và tiêu thụ bản ghi chờ. Sau khi hết hạn, đăng ký lại thay thế dữ liệu chờ; không gửi lại link.
- User tạo mới qua email hoặc Google lưu thời điểm email được xác minh. Tài khoản cũ có thể chưa có thời điểm này.

## Phiên đăng nhập (không phải entity lưu trong DB)
- Phiên là một JWT do backend phát hành sau khi xác thực Google hoặc mật khẩu, lưu trong cookie HttpOnly. Không có bảng Session.
- JWT chứa định danh User (`sub`) và thời điểm hết hạn (7 ngày). Đăng xuất xóa cookie.
- Hệ quả: không thu hồi được token trước khi hết hạn. Nếu sau này cần (đăng xuất mọi thiết bị, khóa tài khoản), mới thêm bảng lưu phiên.

## Bản nháp task (không phải entity lưu trong DB) — Đã triển khai
- Đại diện: kết quả AI soạn từ văn bản Host dán hoặc từ tệp PDF/DOCX Host tải lên. Gồm danh sách task, mỗi task có tiêu đề, mô tả, deadline (có thể trống) và danh sách subtask (mỗi subtask có tiêu đề). Không có người được giao do AI gợi ý, không có mức quan trọng.
- Chỉ tồn tại ở frontend trong popup chỉnh sửa. Đóng popup hoặc tải lại trang thì mất; không có bảng Draft. Backend cũng không giữ văn bản gốc hay tệp đã tải lên sau khi xử lý xong.
- Host chỉnh sửa tùy ý, kể cả chọn người được giao (Host hoặc Worker đang là thành viên nhóm). Khi Host chốt, danh sách đã chỉnh được gửi lên, backend kiểm tra lại rồi tạo các Task (trạng thái `Todo`) và Subtask trong một giao dịch. Chỉ lúc đó mới có dữ liệu trong DB.
- Deadline trong bản nháp được xác định theo [BR-AI-05](ai-feature/business-rules.md).

## Hạn mức AI theo nhóm — Đã triển khai

- Mỗi nhóm có tối đa một bản ghi `group_ai_usage`. `group_id` là khóa chính và khóa ngoại. `usage_day` là ngày tính theo UTC+7, `calls` là số lượt đã dùng từ 1 đến 3. Bản ghi được tạo ở lượt đầu và dùng lại khi sang ngày mới.
- Xóa nhóm sẽ xóa bản ghi theo khóa ngoại. Giới hạn ngắn hạn của Host nằm trong RAM. Xem [BR-AI-09 và BR-AI-12](ai-feature/business-rules.md) và [ERD](../docs/design/erd.md).

## Group

- Đại diện: một nhóm làm việc.
- Thuộc tính: tên, mô tả tùy chọn.
- Có một: Host (User). Có nhiều: Membership, Invitation, Task nhóm. Bản nháp task của Host không thuộc Group trong DB (xem mục Bản nháp task).

## Invitation
- Đại diện: lời mời một tài khoản tham gia nhóm. Host tìm người nhận bằng username; lời mời tham chiếu người nhận bằng user ID.
- Thuộc: Group. Trạng thái: `Pending`, `Accepted`, `Rejected`, `Expired`. Lời mời có hạn 6 ngày, có token bí mật chỉ lưu dưới dạng hash; chỉ tài khoản được mời có thể phản hồi.
- Host chỉ thu hồi được lời mời `Pending` *(Planned)*. Cách thể hiện lời mời đã thu hồi chưa được quyết định; xem [OQ-GRP-07](group-feature/open-questions.md).

## Membership
- Đại diện: một người là thành viên của một nhóm.
- Thuộc: User, Group. Sinh ra khi lời mời Accepted (Host có membership ngay khi tạo nhóm, không cần lời mời).
- Mất khi thành viên rời nhóm; task đang giao cho họ chuyển thành chưa giao *(Planned)*.

## Task
- Đại diện: một công việc.
- Thuộc tính: tiêu đề (bắt buộc), mô tả, deadline (ngày, giờ và phút, có thể trống), trạng thái, thời điểm tạo, thời điểm cập nhật.
- Trạng thái: `Todo`, `In progress`, `Done` (đổi qua lại theo mọi hướng). Khi mở lại, task cá nhân rời phần Done; task nhóm giữ thứ tự deadline. Task chưa Done quá hạn nếu deadline đã qua.
- Phạm vi: thuộc **một User** (task cá nhân) hoặc thuộc **một Group** (task nhóm).
- Chỉ task cá nhân có: mức quan trọng `Normal` (mặc định) hoặc `Important`. Task nhóm không có mức quan trọng.
- Chỉ task nhóm có: người được giao (User, tối đa một, có thể trống).
- Có nhiều: Subtask. Task nhóm có nhiều Comment. Quan hệ với ReminderLog thuộc UC-024 *(Planned)*.
- Quyền với task nhóm: chỉ Host tạo (từng task hoặc hàng loạt từ bản nháp AI), sửa, xóa, giao; mọi thành viên đổi trạng thái.
- Xóa task nhóm thì xóa toàn bộ dữ liệu gắn với task: Subtask và Comment. Xóa lịch sử ReminderLog thuộc UC-024 *(Planned)*.

## Subtask
- Đại diện: công việc con của một task.
- Thuộc đúng một Task cha. Có trạng thái riêng. Xóa task cha thì xóa subtask.
- Subtask của task nhóm: mọi thành viên nhóm, gồm Host và Worker, được xem, tạo, sửa, xóa và đổi trạng thái (BR-GRP-12).

- `title_version` bắt đầu từ 1. Với subtask nhóm, API trả `titleVersion` và chỉ tăng khi đổi tiêu đề. API cá nhân không yêu cầu phiên bản này. Xem [BR-GRP-21](group-feature/business-rules.md).

## Comment
- Đại diện: một bình luận văn bản trên task nhóm; các bình luận của một task tạo thành cửa sổ chat của task đó.
- Thuộc: Task, người gửi (User, là thành viên của nhóm). Có nội dung và thời điểm gửi.
- Mọi thành viên gửi được trên mọi task của nhóm.
- Chưa có trả lời lồng nhau, sửa hay xóa.

## ReminderLog — Planned
- Đại diện: một lần Host nhắc việc qua email.
- Thuộc: Task. Có: thời điểm gửi. Dùng để giới hạn một email nhắc mỗi task mỗi giờ. Bị xóa khi task bị xóa.

## Quan hệ tóm tắt
- User 1 — n Task cá nhân.
- Group 1 — 0..1 group_ai_usage.
- Group 1 — n Task nhóm; Group 1 — n Membership; Group 1 — n Invitation.
- Task 1 — n Subtask; Task nhóm 1 — n Comment; Task nhóm 1 — n ReminderLog *(Planned)*.
- Task nhóm — 0..1 người được giao (User, thành viên của nhóm).

## Vòng đời
- **Task:** `Todo`, `In progress`, `Done`; đi qua lại theo mọi hướng, kể cả `Done` về `In progress` hoặc `Todo` (task cá nhân quay lại phần việc đang làm; task nhóm giữ thứ tự deadline).
- **Invitation:** `Pending` đến `Accepted` hoặc `Rejected`; `Pending` hết hiệu lực sau 6 ngày. Thu hồi bởi Host là Planned. Xem [OQ-GRP-07](group-feature/open-questions.md).
