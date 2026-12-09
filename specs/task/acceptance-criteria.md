# Acceptance Criteria

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong Business Rules, cần nhóm xác nhận.
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc, lập báo cáo. Mọi thành viên (Host, Worker) xem, lọc, đổi trạng thái, bình luận trên mọi task nhóm.

---

## UC-002: Quản lý task cá nhân

### AC-002-1: Tạo task hợp lệ
Given: người dùng đã đăng nhập
When: tạo task với tiêu đề "Làm bài tập", không chọn mức quan trọng
Then: task có trạng thái Todo và mức quan trọng Normal

### AC-002-2: Tiêu đề rỗng
When: tạo task với tiêu đề rỗng
Then: từ chối, không tạo task

### AC-002-3: Deadline ở quá khứ
When: tạo task với deadline 2026-11-28
Then: tạo thành công
And: task được coi là quá hạn

### AC-002-4: Đặt mức quan trọng
When: tạo hoặc sửa task thành Important
Then: khi xem theo mức quan trọng, task nằm trong nhóm Important

### AC-002-5: Xóa task cha
Given: task A có 2 subtask
When: xóa task A
Then: task A và cả 2 subtask bị xóa

### AC-002-6: Subtask thuộc đúng một task
When: tạo subtask từ task A
Then: subtask thuộc task A và có trạng thái riêng

### AC-002-7: Không truy cập task của người khác
Given: task thuộc người dùng B
When: người dùng A sửa hoặc xóa task đó
Then: bị từ chối, task không đổi

---

## UC-003: Xem và lọc danh sách task

### AC-003-1: Sắp xếp theo thời gian
Given: 4 task chưa Done: A (deadline 2026-12-05), B (deadline 2026-11-28), C (không deadline), D (deadline 2026-12-05, tạo sau A)
When: xem theo thời gian
Then: thứ tự là B, A, D, C

### AC-003-2: Sắp xếp theo mức quan trọng
Given: 4 task chưa Done: P1 (Important, quá hạn), P2 (Important, chưa quá hạn), N1 (Normal, quá hạn), N2 (Normal, chưa quá hạn)
When: xem theo mức quan trọng
Then: các nhóm xuất hiện theo thứ tự P1, P2, N1, N2
And: trong mỗi nhóm, task xếp theo thời gian

### AC-003-3: Cách xem mặc định
Given: người dùng cá nhân chưa từng đổi cách xem
When: mở danh sách cá nhân
Then: danh sách xem theo mức quan trọng

### AC-003-4: Nhớ cách xem theo tài khoản
Given: người dùng đổi sang xem theo thời gian
When: đăng nhập ở thiết bị khác và mở danh sách cá nhân
Then: danh sách xem theo thời gian
And: người dùng khác không bị ảnh hưởng

### AC-003-5: Danh sách nhóm
Given: nhóm có task
When: Host hoặc Worker mở danh sách nhóm
Then: danh sách luôn theo thời gian, không có nút chuyển cách xem
And: task không có mức quan trọng

### AC-003-6: Deadline có giờ và phút
Given: task chưa Done có deadline 2026-12-01 14:30 (giờ Việt Nam)
When: xem trước 14:30 ngày 2026-12-01
Then: task chưa quá hạn
And: sau 14:30 cùng ngày, task quá hạn và tự chuyển nhóm

### AC-003-7: Không có deadline
Given: task chưa Done không có deadline
Then: task không bao giờ quá hạn và nằm cuối khi xem theo thời gian

### AC-003-8: Task đã hoàn thành
Given: danh sách cá nhân có hai task Done, một cập nhật lúc 09:00 và một lúc 10:00, deadline đã qua
When: xem danh sách
Then: cả hai nằm ở phần riêng phía sau, task cập nhật lúc 10:00 đứng trước
And: hiển thị gạch ngang và không bị coi là quá hạn

Với danh sách nhóm, task Done giữ thứ tự theo deadline cùng các task khác; deadline đã qua được hiển thị trong mục Overdue nhưng task Done không tính vào thống kê quá hạn.

### AC-003-9: Task tự chuyển nhóm khi đổi mức quan trọng
Given: task Normal, chưa quá hạn, xem theo mức quan trọng
When: đổi mức quan trọng thành Important
Then: task chuyển ngay sang nhóm Important, chưa quá hạn

### AC-003-10: Worker thấy toàn bộ task nhóm
Given: nhóm có 5 task, 2 task giao cho Worker B, 1 task chưa giao
When: Worker B mở danh sách nhóm
Then: B thấy cả 5 task, gồm task giao cho người khác và task chưa giao

### AC-003-11: Lọc kết hợp (danh sách nhóm)
Given: danh sách nhóm có nhiều task với trạng thái và tiêu đề khác nhau
When: Host hoặc Worker lọc trạng thái In progress và thành viên được giao
Then: chỉ hiển thị task thỏa cả hai điều kiện

### AC-003-12: Host và Worker cùng một màn hình
Given: nhóm có task, Host và Worker B cùng mở trang nhóm
Then: cả hai thấy cùng danh sách task, cùng thứ tự, cùng cửa sổ chat của task đang chọn
And: chỉ Host thấy các nút thêm, sửa, xóa, giao, nhắc việc

### AC-003-13: Lọc theo người được giao
Given: nhóm có task giao cho A, task giao cho B, task chưa giao
When: Host hoặc Worker lọc theo người được giao là A
Then: chỉ hiển thị task giao cho A
And: lọc "chưa giao" chỉ hiển thị task chưa giao

### AC-003-14: Mọi thành viên dùng được bộ lọc nhóm
Given: Worker B (không phải Host)
When: B lọc theo người được giao hoặc trạng thái
Then: lọc thành công, kết quả giống với khi Host lọc cùng điều kiện

### AC-003-15: Mở lại task Done, xem theo thời gian
Given: danh sách cá nhân xem theo thời gian; task T (deadline 2026-12-03) đang Done, các task chưa Done khác có deadline 2026-12-01 và 2026-12-10
When: T được mở lại thành Todo
Then: T rời phần Done và nằm giữa task deadline 2026-12-01 và 2026-12-10
And: T không còn gạch ngang

### AC-003-16: Mở lại task Done, xem theo mức quan trọng
Given: danh sách cá nhân xem theo mức quan trọng; task T (Important, deadline 2026-11-28) đang Done
When: T được mở lại thành In progress
Then: T chuyển vào nhóm Important quá hạn, ở đầu danh sách chưa Done
And: nếu người dùng đổi sang xem theo thời gian, T nằm đúng vị trí theo deadline

### AC-003-17: Người ngoài nhóm
When: người không thuộc nhóm mở danh sách nhóm
Then: bị từ chối

### AC-003-18: Danh sách cá nhân không có lọc và tìm kiếm
When: người dùng mở danh sách cá nhân
Then: chỉ có nút chuyển cách xem, không có bộ lọc và không có ô tìm kiếm

---

## UC-007: Đổi trạng thái task

### AC-007-1: Worker đổi trạng thái task được giao
Given: Worker B được giao task T, T đang In progress
When: B đổi T sang Done
Then: T có trạng thái Done

### AC-007-2: Mở lại task đã xong
Given: task Done
When: người có quyền đổi sang In progress (hoặc Todo)
Then: đổi thành công
And: task cá nhân rời phần Done và quay lại vị trí theo cách xem; task nhóm giữ vị trí theo deadline (xem AC-003-15, AC-003-16)

### AC-007-3: Worker đổi trạng thái task giao cho người khác
Given: task T giao cho người khác
When: Worker B đổi trạng thái T
Then: đổi thành công

### AC-007-4: Host đổi trạng thái mọi task nhóm
When: Host đổi trạng thái một task nhóm bất kỳ
Then: đổi thành công

### AC-007-5: Task quá hạn khi hoàn thành
Given: task quá hạn
When: đổi sang Done
Then: task không còn bị coi là quá hạn; task cá nhân xuống phần Done, task nhóm giữ vị trí theo deadline

### AC-007-6: Mở lại task có deadline đã qua
Given: task Done có deadline 2026-11-28
When: mở lại thành In progress
Then: task lại quá hạn

### AC-007-7: Task cá nhân
When: chủ task đổi trạng thái task cá nhân của mình
Then: đổi thành công

### AC-007-8: Worker đổi trạng thái task chưa giao
Given: task T chưa giao ai
When: Worker B đổi trạng thái T
Then: đổi thành công

### AC-007-9: Người ngoài nhóm
When: người không thuộc nhóm đổi trạng thái một task nhóm
Then: bị từ chối, trạng thái không đổi

---
