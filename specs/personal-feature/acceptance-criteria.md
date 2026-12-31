# Acceptance Criteria

**Truy vết:** [Requirements Index](../requirements-index.md) · [Test AC Index](../../docs/testing/test-ac-index.md).

- **Business Rules:** [personal](business-rules.md), [task chung](../shared/task-business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-001-1 thuộc UC-001. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-006: Tạo task cá nhân

### AC-006-1: Tạo task hợp lệ
Giả sử: người dùng đã đăng nhập
Khi: tạo task với tiêu đề "Làm bài tập", không chọn mức quan trọng
Thì: task có trạng thái Todo và mức quan trọng Normal

### AC-006-2: Tiêu đề rỗng
Khi: tạo task với tiêu đề rỗng
Thì: từ chối, không tạo task

### AC-006-3: Deadline ở quá khứ
Khi: tạo task với deadline 2026-11-28
Thì: tạo thành công
Và: task được coi là quá hạn

### AC-006-4: Đặt mức quan trọng khi tạo
Khi: tạo task thành Important
Thì: khi xem theo mức quan trọng, task nằm trong nhóm Important

### AC-006-5: Quick Add
Khi nhập tiêu đề hợp lệ bằng Quick Add, task mới có trạng thái Todo, mức Normal, không có subtask và deadline 23:59 ngày hiện tại theo UTC+7. Tiêu đề rỗng không tạo task.

### AC-006-6: Chỉ chọn ngày deadline
Khi người dùng chọn ngày nhưng không chọn giờ trong form task cá nhân, deadline được lưu dưới dạng 23:59 ngày đó theo UTC+7. Không chọn ngày thì task không có deadline.

---

## UC-007: Sửa task cá nhân

### AC-007-1: Sửa mức quan trọng
Khi: sửa task thành Important
Thì: khi xem theo mức quan trọng, task nằm trong nhóm Important

### AC-007-2: Không sửa task của người khác
Giả sử: task thuộc người dùng B
Khi: người dùng A sửa task đó
Thì: bị từ chối, task không đổi

---

### AC-007-3: Lưu nội dung task hợp lệ

Khi chủ task sửa tiêu đề, mô tả hoặc deadline hợp lệ và lưu, dữ liệu mới được lưu và hiển thị theo cách xem hiện tại.

### AC-007-4: Từ chối sửa dữ liệu không hợp lệ

Khi chủ task sửa tiêu đề thành rỗng hoặc gửi dữ liệu không hợp lệ, hệ thống từ chối và giữ dữ liệu cũ.

## UC-008: Xóa task cá nhân

### AC-008-1: Xóa task cha
Giả sử: task A có 2 subtask
Khi: xóa task A
Thì: task A và cả 2 subtask bị xóa

### AC-008-2: Không xóa task của người khác
Giả sử: task thuộc người dùng B
Khi: người dùng A xóa task đó
Thì: bị từ chối, task không đổi

---

## UC-009: Quản lý subtask cá nhân

### AC-009-1: Subtask thuộc đúng một task
Khi: tạo subtask từ task A
Thì: subtask thuộc task A và có trạng thái riêng

---

### AC-009-2: Xem danh sách subtask

Khi mở rộng task có subtask, chỉ hiển thị danh sách subtask thuộc task đó và trạng thái từng subtask.

### AC-009-3: Đổi trạng thái subtask

Khi chủ task chọn hoặc bỏ chọn checkbox, subtask chuyển giữa Done và Todo; số hoàn thành cập nhật, trạng thái task cha không tự đổi.

### AC-009-4: Thêm hoặc xóa subtask khi sửa task

Khi chủ task thêm hoặc xóa subtask trong popup rồi lưu, danh sách cập nhật theo thay đổi; hủy sửa không áp dụng.

### AC-009-5: Không quản lý subtask của người khác

Người khác không được sửa subtask thông qua task không thuộc mình; dữ liệu không đổi.

## UC-010: Xem danh sách task cá nhân

### AC-010-1: Sắp xếp theo thời gian
Giả sử: 4 task chưa Done: A (deadline 2026-12-05), B (deadline 2026-11-28), C (không deadline), D (deadline 2026-12-05, tạo sau A)
Khi: xem theo thời gian
Thì: thứ tự là B, A, D, C

### AC-010-2: Sắp xếp theo mức quan trọng
Giả sử: 4 task chưa Done: P1 (Important, quá hạn), P2 (Important, chưa quá hạn), N1 (Normal, quá hạn), N2 (Normal, chưa quá hạn)
Khi: xem theo mức quan trọng
Thì: các nhóm xuất hiện theo thứ tự P1, P2, N1, N2
Và: trong mỗi nhóm, task xếp theo thời gian

### AC-010-3: Cách xem mặc định
Giả sử: người dùng cá nhân chưa từng đổi cách xem
Khi: mở danh sách cá nhân
Thì: danh sách xem theo mức quan trọng

### AC-010-4: Nhớ cách xem theo tài khoản
Giả sử: người dùng đổi sang xem theo thời gian
Khi: đăng nhập ở thiết bị khác và mở danh sách cá nhân
Thì: danh sách xem theo thời gian
Và: người dùng khác không bị ảnh hưởng

### AC-010-5: Deadline có giờ và phút
Giả sử: task chưa Done có deadline 2026-12-01 14:30 (giờ Việt Nam)
Khi: xem trước 14:30 ngày 2026-12-01
Thì: task chưa quá hạn
Và: sau 14:30 cùng ngày, task quá hạn và tự chuyển nhóm

### AC-010-6: Không có deadline
Giả sử: task chưa Done không có deadline
Thì: task không bao giờ quá hạn và nằm cuối khi xem theo thời gian

### AC-010-7: Task đã hoàn thành
Giả sử: danh sách cá nhân có hai task Done, một cập nhật lúc 09:00 và một lúc 10:00, deadline đã qua
Khi: xem danh sách
Thì: cả hai nằm ở phần riêng phía sau, task cập nhật lúc 10:00 đứng trước
Và: hiển thị gạch ngang và không bị coi là quá hạn

### AC-010-8: Task tự chuyển nhóm khi đổi mức quan trọng
Giả sử: task Normal, chưa quá hạn, xem theo mức quan trọng
Khi: đổi mức quan trọng thành Important
Thì: task chuyển ngay sang nhóm Important, chưa quá hạn

### AC-010-9: Mở lại task Done, xem theo thời gian
Giả sử: danh sách cá nhân xem theo thời gian; task T (deadline 2026-12-03) đang Done, các task chưa Done khác có deadline 2026-12-01 và 2026-12-10
Khi: T được mở lại thành Todo
Thì: T rời phần Done và nằm giữa task deadline 2026-12-01 và 2026-12-10
Và: T không còn gạch ngang

### AC-010-10: Mở lại task Done, xem theo mức quan trọng
Giả sử: danh sách cá nhân xem theo mức quan trọng; task T (Important, deadline 2026-11-28) đang Done
Khi: T được mở lại thành In progress
Thì: T chuyển vào nhóm Important quá hạn, ở đầu danh sách chưa Done
Và: nếu người dùng đổi sang xem theo thời gian, T nằm đúng vị trí theo deadline

### AC-010-11: Danh sách cá nhân không có lọc và tìm kiếm
Khi: người dùng mở danh sách cá nhân
Thì: chỉ có nút chuyển cách xem, không có bộ lọc và không có ô tìm kiếm

---

### AC-010-12: Danh sách cá nhân rỗng

Khi tài khoản không có task cá nhân, My Tasks hiển thị trạng thái trống.

## UC-011: Đổi trạng thái task cá nhân

### AC-011-1: Mở lại task đã xong
Giả sử: task Done
Khi: người có quyền đổi sang In progress (hoặc Todo)
Thì: đổi thành công
Và: task cá nhân rời phần Done và quay lại vị trí theo cách xem (xem AC-010-9, AC-010-10)

### AC-011-2: Task quá hạn khi hoàn thành
Giả sử: task quá hạn
Khi: đổi sang Done
Thì: task không còn bị coi là quá hạn và xuống phần Done

### AC-011-3: Mở lại task có deadline đã qua
Giả sử: task Done có deadline 2026-11-28
Khi: mở lại thành In progress
Thì: task lại quá hạn

### AC-011-4: Task cá nhân
Khi: chủ task đổi trạng thái task cá nhân của mình
Thì: đổi thành công

---

## UC-012: Calendar cá nhân

### AC-012-1: Chỉ hiển thị task có deadline
Giả sử: người dùng có task cá nhân có deadline và task không có deadline
Khi: mở Calendar
Thì: task có deadline xuất hiện theo ngày và giờ Việt Nam; task không có deadline không xuất hiện trên lịch

### AC-012-2: Đồng bộ với My Tasks
Khi: người dùng tạo, sửa, xóa hoặc đổi trạng thái task cá nhân thành công
Thì: Calendar phản ánh dữ liệu tương ứng khi người dùng mở hoặc xem Calendar trong cùng phiên

### AC-012-3: Xem chi tiết chỉ đọc
Khi: người dùng chọn một task trên Calendar
Thì: popup hiển thị thông tin task ở chế độ chỉ đọc; người dùng sửa task hiện có tại My Tasks

### AC-012-4: Xem toàn bộ task trong ô lịch
Giả sử: một ô lịch có nhiều task hơn số lượng có thể hiển thị
Khi: người dùng chọn View all
Thì: popup liệt kê toàn bộ task của ô và cho phép chọn từng task để xem chi tiết

### AC-012-5: Chế độ và trạng thái
Khi: người dùng xem Calendar
Thì: có các chế độ Day, Week và Month; Task quá hạn hiển thị màu đỏ, các task còn lại màu xanh dương theo BR-TASK-07

### AC-012-6: Thống kê ngày được chọn
Giả sử: người dùng chọn một ngày trên Calendar
Khi: xem Day at a glance
Thì: thấy số task đến hạn, đã Done và quá hạn của ngày đó
Và: khi có task, thanh tiến độ thể hiện tỷ lệ Done; khi không có task, hiển thị trạng thái trống

---

### AC-012-3-G: Task nhóm trên lịch
Task được giao có deadline xuất hiện ở đúng ngày, giờ Việt Nam trong Calendar, kể cả task Done. Chi tiết hiển thị nhóm nguồn. Task chưa giao, giao cho người khác hoặc thiếu deadline không xuất hiện.

### AC-012-4-G: Đổi deadline khi lịch đang mở
Khi Host đổi deadline của task được giao, Calendar cập nhật ô ngày giờ tương ứng và thống kê. Bỏ deadline hoặc giao task cho người khác thì task biến mất khỏi lịch.

---

## UC-013: Sử dụng task định kỳ

**Trạng thái:** Future — ngoài V1. Tiêu chí chi tiết sẽ được bổ sung sau khi chốt các quy tắc lặp tại [OQ-PER-02](open-questions.md).
