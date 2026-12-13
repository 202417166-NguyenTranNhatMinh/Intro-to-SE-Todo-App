# Acceptance Criteria

- **Business Rules:** [group](business-rules.md), [task chung](../shared/task-business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-004: Tạo nhóm và mời thành viên

### AC-004-1: Tạo nhóm
Khi: người dùng tạo nhóm
Thì: người dùng là Host của nhóm
Và: nhóm có đúng một Host

### AC-004-2: Mời username có tài khoản
Giả sử: username thuộc một tài khoản
Khi: Host mời username đó
Thì: tạo lời mời Pending liên kết với user ID của người được mời, hết hạn sau 6 ngày
Và: gửi email qua Resend mà không trả email người nhận cho Host

### AC-004-3: Username không tồn tại
Giả sử: username không thuộc tài khoản nào
Khi: Host mời username đó
Thì: không tạo lời mời
Và: Host nhận thông báo username không tồn tại

### AC-004-7: Không gửi lại lời mời còn hiệu lực
Giả sử: đã có lời mời Pending chưa hết hạn cho user và group
Khi: Host mời lại user đó
Thì: từ chối, báo lời mời đang chờ phản hồi, không gửi thêm email

### AC-004-8: Mời lại sau khi hết hạn
Giả sử: lời mời Pending đã quá 6 ngày
Khi: Host mời lại user đó
Thì: tạo lời mời mới và gửi email mới

### AC-004-9: Gửi email thất bại
Khi: Resend báo lỗi
Thì: báo lỗi và không lưu lời mời Pending mới

### AC-004-4: Thu hồi lời mời Pending
Giả sử: lời mời đang Pending
Khi: Host thu hồi
Thì: lời mời bị thu hồi

### AC-004-5: Không thu hồi lời mời đã trả lời
Giả sử: lời mời đã Accepted hoặc Rejected
Khi: Host thu hồi
Thì: bị từ chối, lời mời không đổi

### AC-004-6: Người không phải Host
Khi: một thành viên không phải Host mời người khác
Thì: bị từ chối

---

## UC-005: Trả lời lời mời

### AC-005-1: Chấp nhận
Giả sử: lời mời Pending
Khi: người được mời chấp nhận
Thì: lời mời chuyển sang Accepted
Và: người đó là thành viên, thấy toàn bộ task của nhóm, và xuất hiện trong danh sách chọn người được giao

### AC-005-5: Tiếp tục lời mời sau đăng nhập
Giả sử: người được mời chưa đăng nhập
Khi: bấm chấp nhận trong email rồi đăng nhập đúng tài khoản
Thì: tiếp tục lời mời và thêm người dùng vào nhóm

### AC-005-6: Sai tài khoản hoặc hết hạn
Khi: người khác bấm chấp nhận hoặc lời mời hết hạn
Thì: từ chối, không thêm thành viên và không đổi lời mời

### AC-005-2: Từ chối
Giả sử: lời mời Pending
Khi: người được mời từ chối
Thì: lời mời chuyển sang Rejected
Và: người đó không phải thành viên và không xuất hiện trong danh sách chọn người được giao

### AC-005-3: Lời mời chưa trả lời
Giả sử: lời mời đang Pending
Thì: người được mời không xuất hiện trong danh sách chọn người được giao

### AC-005-4: Lời mời đã thu hồi
Giả sử: lời mời đã bị Host thu hồi
Khi: người được mời cố chấp nhận
Thì: bị từ chối, người đó không trở thành thành viên

---

## UC-006: Quản lý task nhóm

### AC-006-1: Host tạo task nhóm
Khi: Host tạo task với tiêu đề và deadline
Thì: task có trạng thái Todo và có thể chưa giao hoặc đã giao cho thành viên được chọn theo username
Và: task không có mức quan trọng

### AC-006-2: Giao việc
Giả sử: A là thành viên đã Accepted
Khi: Host giao task cho A
Thì: người được giao của task là A
Và: tên A hiển thị trên task trong danh sách chung của nhóm

### AC-006-3: Danh sách chọn người được giao
Giả sử: Host, B (Accepted), C (Pending), D (Rejected)
Khi: Host mở "Assign Worker"
Thì: danh sách chỉ gồm Host và B

### AC-006-4: Chọn người được giao từ dropdown
Giả sử: nhóm có các thành viên "nguyen", "minh", "long"
Khi: Host mở dropdown giao task
Thì: danh sách có username các thành viên và lựa chọn None, không cần nhập chữ
Và: chọn None để task chưa giao hoặc bỏ giao người hiện tại

### AC-006-5: Giao lại cho người khác
Giả sử: task đang giao cho A
Khi: Host giao task cho B
Thì: người được giao là B và không còn A

### AC-006-6: Giao cho chính Host
Khi: Host giao task cho chính mình
Thì: thành công

### AC-006-7: Người không thuộc nhóm
Khi: giao task cho một người không thuộc nhóm hoặc chưa Accepted
Thì: bị từ chối, người được giao không đổi

### AC-006-8: Worker không được sửa task
Giả sử: Worker B (kể cả được giao task T)
Khi: B đổi tiêu đề, deadline, người được giao hoặc xóa T
Thì: bị từ chối, T không đổi

### AC-006-9: Worker không được tạo task
Khi: Worker B tạo task mới trong nhóm
Thì: bị từ chối, không có task mới

### AC-006-10: Xóa task xóa mọi dữ liệu liên quan
Giả sử: task T có 2 subtask, 5 bình luận và 1 lần nhắc việc
Khi: Host xóa T
Thì: T, cả 2 subtask, cả 5 bình luận và lịch sử nhắc việc đều bị xóa
Và: T biến mất khỏi danh sách và khỏi bộ lọc của mọi thành viên

## UC-008: Bình luận trên task nhóm

### AC-008-1: Host bình luận mọi task
Khi: Host bình luận trên một task nhóm bất kỳ
Thì: bình luận được lưu cùng người gửi và thời gian

### AC-008-2: Worker bình luận mọi task
Giả sử: task T giao cho người khác, task U chưa giao ai
Khi: Worker B bình luận trên T và trên U
Thì: cả hai bình luận được lưu

### AC-008-3: Người ngoài nhóm
Khi: người không thuộc nhóm bình luận trên task nhóm
Thì: bị từ chối, không lưu

### AC-008-4: Thứ tự hiển thị
Giả sử: 3 bình luận gửi lúc 09:00, 09:05, 09:10
Khi: mở cửa sổ chat của task
Thì: hiển thị theo thứ tự thời gian, mỗi bình luận có nội dung, người gửi và thời gian

### AC-008-5: Nội dung rỗng
Khi: gửi bình luận rỗng
Thì: bị từ chối, không lưu

### AC-008-6: Cửa sổ chat của task
Giả sử: Host và Worker B cùng mở trang nhóm
Khi: cả hai chọn cùng task T
Thì: cả hai thấy cùng danh sách bình luận của T
Và: dữ liệu được lấy khi mở chat; bình luận mới của người khác cần tải lại hoặc mở lại chat để xuất hiện

---

## UC-011: Nhắc việc qua email

### AC-011-1: Gửi nhắc việc
Giả sử: task giao cho Worker B, chưa nhắc trong 1 giờ qua
Khi: Host nhắc việc
Thì: email gửi tới B, có thông tin công việc và deadline

### AC-011-2: Giới hạn mỗi giờ
Giả sử: task vừa được nhắc 10 phút trước
Khi: Host nhắc lại task đó
Thì: bị từ chối, không gửi email
Và: sau khi đủ 1 giờ thì nhắc được

### AC-011-3: Giới hạn theo từng task
Giả sử: task T1 vừa được nhắc
Khi: Host nhắc task T2 (giao cho người khác)
Thì: gửi thành công

### AC-011-4: Chỉ Host
Khi: Worker bấm nhắc việc
Thì: bị từ chối, không gửi email

### AC-011-5: Task chưa giao *(đề xuất)*
Giả sử: task chưa giao cho ai
Khi: Host nhắc việc
Thì: không gửi email

---

## UC-012: Rời nhóm

### AC-012-1: Task chuyển thành chưa giao
Giả sử: Worker B được giao 3 task
Khi: B rời nhóm
Thì: cả 3 task chuyển thành chưa giao và vẫn còn trong nhóm
Và: B không còn thấy nhóm

### AC-012-2: Danh sách chọn người được giao
Giả sử: B đã rời nhóm
Khi: Host mở "Assign Worker"
Thì: B không còn trong danh sách

## UC-014: Quản lý subtask nhóm

### AC-014-1: Thành viên quản lý subtask
Giả sử: Host và Worker B thuộc nhóm có task T, kể cả khi T chưa giao hoặc giao cho người khác
Khi: Host hoặc B tạo, xem, sửa tiêu đề, đổi trạng thái hoặc xóa subtask của T
Thì: thao tác hợp lệ được lưu và cập nhật trong danh sách subtask của T

### AC-014-2: Người ngoài nhóm không được quản lý subtask
Khi: người ngoài nhóm yêu cầu xem, tạo, sửa hoặc xóa subtask của task nhóm
Thì: bị từ chối và dữ liệu không thay đổi

### AC-014-3: Không tìm thấy task hoặc subtask
Khi: thành viên yêu cầu quản lý task hoặc subtask không tồn tại, hoặc subtask không thuộc task đã chọn
Thì: bị từ chối và dữ liệu không thay đổi

### AC-014-4: Tiêu đề subtask rỗng
Khi: thành viên tạo subtask hoặc sửa tiêu đề thành chuỗi rỗng hay chỉ có khoảng trắng
Thì: bị từ chối và dữ liệu không thay đổi

## UC-003: Xem và lọc task nhóm

### AC-003-5: Danh sách nhóm
Giả sử: nhóm có task
Khi: Host hoặc Worker mở danh sách nhóm
Thì: danh sách luôn theo thời gian, không có nút chuyển cách xem
Và: task không có mức quan trọng

### AC-003-10: Worker thấy toàn bộ task nhóm
Giả sử: nhóm có 5 task, 2 task giao cho Worker B, 1 task chưa giao
Khi: Worker B mở danh sách nhóm
Thì: B thấy cả 5 task, gồm task giao cho người khác và task chưa giao

### AC-003-11: Lọc kết hợp (danh sách nhóm)
Giả sử: danh sách nhóm có nhiều task với trạng thái và tiêu đề khác nhau
Khi: Host hoặc Worker lọc trạng thái In progress và thành viên được giao
Thì: chỉ hiển thị task thỏa cả hai điều kiện

### AC-003-12: Host và Worker cùng một màn hình
Giả sử: nhóm có task, Host và Worker B cùng mở trang nhóm
Thì: cả hai có thể xem cùng danh sách task, cùng thứ tự và mở chat của task đang chọn
Và: chỉ Host thấy các nút thêm, sửa, xóa, giao, nhắc việc

### AC-003-13: Lọc theo người được giao
Giả sử: nhóm có task giao cho A, task giao cho B, task chưa giao
Khi: Host hoặc Worker lọc theo người được giao là A
Thì: chỉ hiển thị task giao cho A
Và: lọc "chưa giao" chỉ hiển thị task chưa giao

### AC-003-14: Mọi thành viên dùng được bộ lọc nhóm
Giả sử: Worker B (không phải Host)
Khi: B lọc theo người được giao hoặc trạng thái
Thì: lọc thành công, kết quả giống với khi Host lọc cùng điều kiện

### AC-003-17: Người ngoài nhóm
Khi: người không thuộc nhóm mở danh sách nhóm
Thì: bị từ chối

### AC-003-19: Task Done giữ vị trí theo deadline
Giả sử: task nhóm Done có deadline đã qua
Khi: mở danh sách nhóm
Thì: task nằm trong mục Overdue theo thứ tự deadline và không tính vào thống kê quá hạn

### AC-003-20: Phân trang sau khi lọc
Giả sử: kết quả lọc có hơn 20 task
Khi: xem trang đầu và chuyển sang trang tiếp theo
Thì: mỗi trang có tối đa 20 task; thứ tự deadline được giữ trên các trang
Và: đổi bộ lọc trở về trang đầu

## UC-007: Đổi trạng thái task nhóm

### AC-007-1: Worker đổi trạng thái task được giao
Giả sử: Worker B được giao task T, T đang In progress
Khi: B đổi T sang Done
Thì: T có trạng thái Done

### AC-007-3: Worker đổi trạng thái task giao cho người khác
Giả sử: task T giao cho người khác
Khi: Worker B đổi trạng thái T
Thì: đổi thành công

### AC-007-4: Host đổi trạng thái mọi task nhóm
Khi: Host đổi trạng thái một task nhóm bất kỳ
Thì: đổi thành công

### AC-007-8: Worker đổi trạng thái task chưa giao
Giả sử: task T chưa giao ai
Khi: Worker B đổi trạng thái T
Thì: đổi thành công

### AC-007-9: Người ngoài nhóm
Khi: người không thuộc nhóm đổi trạng thái một task nhóm
Thì: bị từ chối, trạng thái không đổi

### AC-007-10: Hoàn thành hoặc mở lại task nhóm
Giả sử: task nhóm có deadline đã qua
Khi: thành viên chuyển task sang Done hoặc mở lại
Thì: task giữ vị trí theo deadline
Và: task Done không tính quá hạn; task được mở lại được tính quá hạn
