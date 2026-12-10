# Acceptance Criteria

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong Business Rules, cần nhóm xác nhận.
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc, lập báo cáo. Mọi thành viên (Host, Worker) xem, lọc, đổi trạng thái, bình luận trên mọi task nhóm.

---

## UC-004: Tạo nhóm và mời thành viên

### AC-004-1: Tạo nhóm
When: người dùng tạo nhóm
Then: người dùng là Host của nhóm
And: nhóm có đúng một Host

### AC-004-2: Mời username có tài khoản
Given: username thuộc một tài khoản
When: Host mời username đó
Then: tạo lời mời Pending liên kết với user ID của người được mời, hết hạn sau 6 ngày
And: gửi email qua Resend mà không trả email người nhận cho Host

### AC-004-3: Username không tồn tại
Given: username không thuộc tài khoản nào
When: Host mời username đó
Then: không tạo lời mời
And: Host nhận thông báo username không tồn tại

### AC-004-7: Không gửi lại lời mời còn hiệu lực
Given: đã có lời mời Pending chưa hết hạn cho user và group
When: Host mời lại user đó
Then: từ chối, báo lời mời đang chờ phản hồi, không gửi thêm email

### AC-004-8: Mời lại sau khi hết hạn
Given: lời mời Pending đã quá 6 ngày
When: Host mời lại user đó
Then: tạo lời mời mới và gửi email mới

### AC-004-9: Gửi email thất bại
When: Resend báo lỗi
Then: báo lỗi và không lưu lời mời Pending mới

### AC-004-4: Thu hồi lời mời Pending
Given: lời mời đang Pending
When: Host thu hồi
Then: lời mời bị thu hồi

### AC-004-5: Không thu hồi lời mời đã trả lời
Given: lời mời đã Accepted hoặc Rejected
When: Host thu hồi
Then: bị từ chối, lời mời không đổi

### AC-004-6: Người không phải Host
When: một thành viên không phải Host mời người khác
Then: bị từ chối

---

## UC-005: Trả lời lời mời

### AC-005-1: Chấp nhận
Given: lời mời Pending
When: người được mời chấp nhận
Then: lời mời chuyển sang Accepted
And: người đó là thành viên, thấy toàn bộ task của nhóm, và xuất hiện trong danh sách chọn người được giao

### AC-005-5: Tiếp tục lời mời sau đăng nhập
Given: người được mời chưa đăng nhập
When: bấm chấp nhận trong email rồi đăng nhập đúng tài khoản
Then: tiếp tục lời mời và thêm người dùng vào nhóm

### AC-005-6: Sai tài khoản hoặc hết hạn
When: người khác bấm chấp nhận hoặc lời mời hết hạn
Then: từ chối, không thêm thành viên và không đổi lời mời

### AC-005-2: Từ chối
Given: lời mời Pending
When: người được mời từ chối
Then: lời mời chuyển sang Rejected
And: người đó không phải thành viên và không xuất hiện trong danh sách chọn người được giao

### AC-005-3: Lời mời chưa trả lời
Given: lời mời đang Pending
Then: người được mời không xuất hiện trong danh sách chọn người được giao

### AC-005-4: Lời mời đã thu hồi
Given: lời mời đã bị Host thu hồi
When: người được mời cố chấp nhận
Then: bị từ chối, người đó không trở thành thành viên

---

## UC-006: Tạo, sửa, xóa và giao task nhóm

### AC-006-1: Host tạo task nhóm
When: Host tạo task với tiêu đề và deadline
Then: task có trạng thái Todo và có thể chưa giao hoặc đã giao cho thành viên được chọn theo username
And: task không có mức quan trọng

### AC-006-2: Giao việc
Given: A là thành viên đã Accepted
When: Host giao task cho A
Then: người được giao của task là A
And: tên A hiển thị trên task trong danh sách chung của nhóm

### AC-006-3: Danh sách chọn người được giao
Given: Host, B (Accepted), C (Pending), D (Rejected)
When: Host mở "Assign Worker"
Then: danh sách chỉ gồm Host và B

### AC-006-4: Chọn người được giao từ dropdown
Given: nhóm có các thành viên "nguyen", "minh", "long"
When: Host mở dropdown giao task
Then: danh sách có username các thành viên và lựa chọn None, không cần nhập chữ
And: chọn None để task chưa giao hoặc bỏ giao người hiện tại

### AC-006-5: Giao lại cho người khác
Given: task đang giao cho A
When: Host giao task cho B
Then: người được giao là B và không còn A

### AC-006-6: Giao cho chính Host
When: Host giao task cho chính mình
Then: thành công

### AC-006-7: Người không thuộc nhóm
When: giao task cho một người không thuộc nhóm hoặc chưa Accepted
Then: bị từ chối, người được giao không đổi

### AC-006-8: Worker không được sửa task
Given: Worker B (kể cả được giao task T)
When: B đổi tiêu đề, deadline, người được giao hoặc xóa T
Then: bị từ chối, T không đổi

### AC-006-9: Worker không được tạo task
When: Worker B tạo task mới trong nhóm
Then: bị từ chối, không có task mới

### AC-006-10: Xóa task xóa mọi dữ liệu liên quan
Given: task T có 2 subtask, 5 bình luận và 1 lần nhắc việc
When: Host xóa T
Then: T, cả 2 subtask, cả 5 bình luận và lịch sử nhắc việc đều bị xóa
And: T biến mất khỏi danh sách và khỏi bộ lọc của mọi thành viên

### AC-006-11: Xóa task giữ ảnh chụp trong báo cáo cũ *(đề xuất)*
Given: báo cáo đã lưu có ảnh chụp task T
When: Host xóa T
Then: ảnh chụp T trong báo cáo đã lưu vẫn còn, để báo cáo sau liệt kê T là "bị xóa"

---

## UC-008: Bình luận trên task nhóm

### AC-008-1: Host bình luận mọi task
When: Host bình luận trên một task nhóm bất kỳ
Then: bình luận được lưu cùng người gửi và thời gian

### AC-008-2: Worker bình luận mọi task
Given: task T giao cho người khác, task U chưa giao ai
When: Worker B bình luận trên T và trên U
Then: cả hai bình luận được lưu

### AC-008-3: Người ngoài nhóm
When: người không thuộc nhóm bình luận trên task nhóm
Then: bị từ chối, không lưu

### AC-008-4: Thứ tự hiển thị
Given: 3 bình luận gửi lúc 09:00, 09:05, 09:10
When: mở cửa sổ chat của task
Then: hiển thị theo thứ tự thời gian, mỗi bình luận có nội dung, người gửi và thời gian

### AC-008-5: Nội dung rỗng
When: gửi bình luận rỗng
Then: bị từ chối, không lưu

### AC-008-6: Cửa sổ chat trên màn hình chung
Given: Host và Worker B cùng mở trang nhóm
When: cả hai chọn cùng task T
Then: cả hai thấy cùng danh sách bình luận của T
And: dữ liệu được lấy khi mở chat; bình luận mới của người khác cần tải lại hoặc mở lại chat để xuất hiện

---

## UC-011: Nhắc việc qua email

### AC-011-1: Gửi nhắc việc
Given: task giao cho Worker B, chưa nhắc trong 1 giờ qua
When: Host nhắc việc
Then: email gửi tới B, có thông tin công việc và deadline

### AC-011-2: Giới hạn mỗi giờ
Given: task vừa được nhắc 10 phút trước
When: Host nhắc lại task đó
Then: bị từ chối, không gửi email
And: sau khi đủ 1 giờ thì nhắc được

### AC-011-3: Giới hạn theo từng task
Given: task T1 vừa được nhắc
When: Host nhắc task T2 (giao cho người khác)
Then: gửi thành công

### AC-011-4: Chỉ Host
When: Worker bấm nhắc việc
Then: bị từ chối, không gửi email

### AC-011-5: Task chưa giao *(đề xuất)*
Given: task chưa giao cho ai
When: Host nhắc việc
Then: không gửi email

---

## UC-012: Rời nhóm

### AC-012-1: Task chuyển thành chưa giao
Given: Worker B được giao 3 task
When: B rời nhóm
Then: cả 3 task chuyển thành chưa giao và vẫn còn trong nhóm
And: B không còn thấy nhóm

### AC-012-2: Danh sách chọn người được giao
Given: B đã rời nhóm
When: Host mở "Assign Worker"
Then: B không còn trong danh sách

### Quản lý subtask nhóm
Given: một task thuộc nhóm
When: Host hoặc Worker xem, tạo, sửa tiêu đề, đổi trạng thái hoặc xóa subtask
Then: thao tác được phép; người ngoài nhóm bị từ chối
