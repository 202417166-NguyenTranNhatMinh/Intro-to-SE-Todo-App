# Acceptance Criteria

**Truy vết:** [Requirements Index](../requirements-index.md) · [Test AC Index](../../docs/testing/test-ac-index.md).

- **Business Rules:** [group](business-rules.md), [task chung](../shared/task-business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-001-1 thuộc UC-001. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-014: Tạo nhóm

### AC-014-1: Tạo nhóm
Khi: người dùng tạo nhóm
Thì: người dùng là Host của nhóm
Và: nhóm có đúng một Host

---

## UC-015: Mời thành viên vào nhóm

### AC-015-1: Mời username có tài khoản
Giả sử: username thuộc một tài khoản
Khi: Host mời username đó
Thì: tạo lời mời Pending liên kết với user ID của người được mời, hết hạn sau 6 ngày
Và: gửi email qua Resend mà không trả email người nhận cho Host

### AC-015-2: Username không tồn tại
Giả sử: username không thuộc tài khoản nào
Khi: Host mời username đó
Thì: không tạo lời mời
Và: Host nhận thông báo username không tồn tại

### AC-015-3: Không gửi lại lời mời còn hiệu lực
Giả sử: đã có lời mời Pending chưa hết hạn cho user và group
Khi: Host mời lại user đó
Thì: từ chối, báo lời mời đang chờ phản hồi, không gửi thêm email

### AC-015-4: Mời lại sau khi hết hạn
Giả sử: lời mời Pending đã quá 6 ngày
Khi: Host mời lại user đó
Thì: tạo lời mời mới và gửi email mới

### AC-015-5: Gửi email thất bại
Khi: Resend báo lỗi
Thì: báo lỗi và không lưu lời mời Pending mới

### AC-015-6: Thu hồi lời mời Pending *(Future — ngoài V1)*
Giả sử: lời mời đang Pending
Khi: Host thu hồi
Thì: lời mời bị thu hồi

### AC-015-7: Không thu hồi lời mời đã trả lời *(Future — ngoài V1)*
Giả sử: lời mời đã Accepted hoặc Rejected
Khi: Host thu hồi
Thì: bị từ chối, lời mời không đổi

### AC-015-8: Người không phải Host
Khi: một thành viên không phải Host mời người khác
Thì: bị từ chối

### AC-015-9: Host xem trạng thái lời mời đã gửi *(Future — ngoài V1)*

Giả sử: Host đã gửi lời mời trong nhóm
Khi: Host xem các lời mời đi
Thì: Host thấy trạng thái của từng lời mời và không thể thu hồi lời mời đã quá hạn dù bản ghi chưa chuyển sang Expired.
Và: Không hiển thị email người nhận. Cách thể hiện sau khi thu hồi chờ [OQ-GRP-07](open-questions.md).

---

### AC-015-10: Người đã là thành viên
Khi Host mời username của thành viên hiện tại, API trả 409, không tạo lời mời hoặc gửi email mới.

## UC-016: Trả lời lời mời

### AC-016-1: Chấp nhận
Giả sử: lời mời Pending
Khi: người được mời chấp nhận
Thì: lời mời chuyển sang Accepted
Và: người đó là thành viên, thấy toàn bộ task của nhóm, và xuất hiện trong danh sách chọn người được giao

### AC-016-2: Tiếp tục lời mời sau đăng nhập
Giả sử: người được mời chưa đăng nhập
Khi: bấm chấp nhận trong email rồi đăng nhập đúng tài khoản
Thì: tiếp tục lời mời và thêm người dùng vào nhóm

### AC-016-3: Sai tài khoản hoặc hết hạn
Khi: người khác bấm chấp nhận hoặc lời mời hết hạn
Thì: từ chối, không thêm thành viên và không đổi lời mời

### AC-016-4: Từ chối
Giả sử: lời mời Pending
Khi: người được mời từ chối
Thì: lời mời chuyển sang Rejected
Và: người đó không phải thành viên và không xuất hiện trong danh sách chọn người được giao

### AC-016-5: Lời mời chưa trả lời
Giả sử: lời mời đang Pending
Thì: người được mời không xuất hiện trong danh sách chọn người được giao

### AC-016-6: Lời mời đã thu hồi *(Future — ngoài V1)*
Giả sử: lời mời đã bị Host thu hồi
Khi: người được mời cố chấp nhận
Thì: bị từ chối, người đó không trở thành thành viên

### AC-016-7: Xem số lời mời đang chờ
Giả sử: người dùng có các lời mời ở nhiều trạng thái và thời hạn
Khi: mở thông báo
Thì: chỉ số lời mời Pending còn hạn được hiển thị
Và: người dùng được hướng dẫn kiểm tra email để phản hồi

---

## UC-017: Tạo task nhóm

### AC-017-1: Host tạo task nhóm
Khi: Host tạo task với tiêu đề và deadline
Thì: task có trạng thái Todo và có thể chưa giao hoặc đã giao cho thành viên được chọn theo username
Và: task không có mức quan trọng

### AC-017-2: Giao việc
Giả sử: A là thành viên đã Accepted
Khi: Host tạo task và giao cho A
Thì: người được giao của task là A
Và: tên A hiển thị trên task trong danh sách chung của nhóm

### AC-017-3: Danh sách chọn người được giao
Giả sử: Host, B (Accepted), C (Pending), D (Rejected)
Khi: Host mở danh sách giao việc khi tạo task
Thì: danh sách chỉ gồm Host và B

### AC-017-4: Chọn người được giao từ dropdown
Giả sử: nhóm có các thành viên "nguyen", "minh", "long"
Khi: Host mở dropdown giao task khi tạo
Thì: danh sách có username các thành viên và lựa chọn None, không cần nhập chữ
Và: chọn None để task chưa giao

### AC-017-5: Giao cho chính Host
Khi: Host tạo task và giao cho chính mình
Thì: thành công

### AC-017-6: Người không thuộc nhóm
Khi: tạo task và giao cho một người không thuộc nhóm hoặc chưa Accepted
Thì: bị từ chối, task không được tạo

### AC-017-7: Worker không được tạo task
Khi: Worker B tạo task mới trong nhóm
Thì: bị từ chối, không có task mới

---

## UC-018: Sửa task nhóm

### AC-018-1: Giao lại cho người khác
Giả sử: task đang giao cho A
Khi: Host sửa task và giao cho B
Thì: người được giao là B và không còn A

### AC-018-2: Bỏ người được giao
Giả sử: task đang được giao
Khi: Host chọn None trong dropdown khi sửa
Thì: task không còn người được giao

### AC-018-3: Không giao cho người ngoài nhóm
Khi: Host sửa task và giao cho người không thuộc nhóm hoặc chưa Accepted
Thì: bị từ chối, người được giao không đổi

### AC-018-4: Worker không được sửa task
Giả sử: Worker B (kể cả được giao task T)
Khi: B đổi tiêu đề, deadline hoặc người được giao của T
Thì: bị từ chối, T không đổi

---

### AC-018-5: Sửa nội dung task nhóm

Host sửa tiêu đề, mô tả hoặc deadline hợp lệ; thay đổi được lưu, task xuất hiện đúng trong danh sách nhóm.

## UC-019: Xóa task nhóm

### AC-019-1: Xóa task xóa mọi dữ liệu liên quan
Giả sử: task T có 2 subtask và 5 bình luận
Khi: Host xóa T
Thì: T, cả 2 subtask và cả 5 bình luận đều bị xóa
Và: T biến mất khỏi danh sách và khỏi bộ lọc của mọi thành viên
Và: lịch sử nhắc việc gắn với T cũng bị xóa khi chức năng nhắc việc được triển khai *(Future — ngoài V1)*

### AC-019-2: Worker không được xóa task
Giả sử: Worker B (kể cả được giao task T)
Khi: B xóa T
Thì: bị từ chối, T không đổi

---

## UC-020: Xem và lọc task nhóm

### AC-020-1: Danh sách nhóm
Giả sử: nhóm có task
Khi: Host hoặc Worker mở danh sách nhóm
Thì: danh sách luôn theo thời gian, không có nút chuyển cách xem
Và: task không có mức quan trọng

### AC-020-2: Worker thấy toàn bộ task nhóm
Giả sử: nhóm có 5 task, 2 task giao cho Worker B, 1 task chưa giao
Khi: Worker B mở danh sách nhóm
Thì: B thấy cả 5 task, gồm task giao cho người khác và task chưa giao

### AC-020-3: Lọc kết hợp (danh sách nhóm)
Giả sử: danh sách nhóm có nhiều task với trạng thái và tiêu đề khác nhau
Khi: Host hoặc Worker lọc trạng thái In progress và thành viên được giao
Thì: chỉ hiển thị task thỏa cả hai điều kiện

### AC-020-4: Host và Worker cùng một màn hình
Giả sử: nhóm có task, Host và Worker B cùng mở trang nhóm
Thì: cả hai có thể xem cùng danh sách task, cùng thứ tự và mở chat của task đang chọn
Và: chỉ Host thấy các nút thêm, sửa, xóa và giao task
Và: khi chức năng nhắc việc được triển khai, chỉ Host được nhắc việc *(Future — ngoài V1)*

### AC-020-5: Lọc theo người được giao
Giả sử: nhóm có task giao cho A, task giao cho B, task chưa giao
Khi: Host hoặc Worker lọc theo người được giao là A
Thì: chỉ hiển thị task giao cho A
Và: lọc "chưa giao" chỉ hiển thị task chưa giao

### AC-020-6: Mọi thành viên dùng được bộ lọc nhóm
Giả sử: Worker B (không phải Host)
Khi: B lọc theo người được giao hoặc trạng thái
Thì: lọc thành công, kết quả giống với khi Host lọc cùng điều kiện

### AC-020-7: Người ngoài nhóm
Khi: người không thuộc nhóm mở danh sách nhóm
Thì: bị từ chối

### AC-020-8: Task Done giữ vị trí theo deadline
Giả sử: task nhóm Done có deadline đã qua
Khi: mở danh sách nhóm
Thì: task nằm trong mục Overdue theo thứ tự deadline và không tính vào thống kê quá hạn

### AC-020-9: Phân trang sau khi lọc
Giả sử: kết quả lọc có hơn 20 task
Khi: xem trang đầu và chuyển sang trang tiếp theo
Thì: mỗi trang có tối đa 20 task; thứ tự deadline được giữ trên các trang
Và: đổi bộ lọc trở về trang đầu

---

### AC-020-21: Đồng bộ thay đổi nhóm
Giả sử: các thành viên đang mở cùng nhóm
Khi: thao tác tạo, sửa hoặc xóa task, đổi trạng thái task, hoặc tạo, sửa hay xóa subtask thành công
Thì: các thành viên thấy dữ liệu và thống kê được cập nhật; bộ lọc và trang được giữ nếu trang còn hợp lệ
Và: thao tác thất bại không thay đổi dữ liệu

---

## UC-021: Đổi trạng thái task nhóm

### AC-021-1: Worker đổi trạng thái task được giao
Giả sử: Worker B được giao task T, T đang In progress
Khi: B đổi T sang Done
Thì: T có trạng thái Done

### AC-021-2: Worker đổi trạng thái task giao cho người khác
Giả sử: task T giao cho người khác
Khi: Worker B đổi trạng thái T
Thì: đổi thành công

### AC-021-3: Host đổi trạng thái mọi task nhóm
Khi: Host đổi trạng thái một task nhóm bất kỳ
Thì: đổi thành công

### AC-021-4: Worker đổi trạng thái task chưa giao
Giả sử: task T chưa giao ai
Khi: Worker B đổi trạng thái T
Thì: đổi thành công

### AC-021-5: Người ngoài nhóm
Khi: người không thuộc nhóm đổi trạng thái một task nhóm
Thì: bị từ chối, trạng thái không đổi

### AC-021-6: Hoàn thành hoặc mở lại task nhóm
Giả sử: task nhóm có deadline đã qua
Khi: thành viên chuyển task sang Done hoặc mở lại
Thì: task giữ vị trí theo deadline
Và: task Done không tính quá hạn; task được mở lại được tính quá hạn

---

## UC-022: Quản lý subtask nhóm

### AC-022-1: Thành viên tạo subtask

Host hoặc Worker thuộc nhóm có thể tạo subtask của task trong nhóm, kể cả chưa giao hoặc giao cho người khác; subtask được lưu và xuất hiện dưới task đó.

### AC-022-2: Người ngoài nhóm không được quản lý subtask
Khi: người ngoài nhóm yêu cầu xem, tạo, sửa hoặc xóa subtask của task nhóm
Thì: bị từ chối và dữ liệu không thay đổi

### AC-022-3: Không tìm thấy task hoặc subtask
Khi: thành viên yêu cầu quản lý task hoặc subtask không tồn tại, hoặc subtask không thuộc task đã chọn
Thì: bị từ chối và dữ liệu không thay đổi

### AC-022-4: Tiêu đề subtask rỗng
Khi: thành viên tạo subtask hoặc sửa tiêu đề thành chuỗi rỗng hay chỉ có khoảng trắng
Thì: bị từ chối và dữ liệu không thay đổi

---

### AC-022-5: Sửa tiêu đề subtask đồng thời (BR-GRP-21)

- A và B mở cùng phiên bản, A lưu trước. B tiếp tục gõ, chỉ khi Confirm mới thấy tên mới nhất bên dưới bản đang sửa. Use latest title đưa tên mới vào ô nhập. Save mine kiểm tra lại phiên bản đã xem trước khi lưu.
- Nếu A chỉ đổi trạng thái hoặc cùng lưu một tên như B, B lưu thành công mà không thấy cảnh báo xung đột.
- Khi A xóa subtask mà B đang sửa, SSE hoặc phản hồi 404 khi lưu khiến dòng biến mất và hiện “This subtask was deleted by another team member.” ở góc dưới bên phải. Thành viên không sửa hoặc xác nhận xóa dòng đó không nhận cảnh báo.

### AC-022-6: Xác nhận xóa subtask (BR-GRP-22)

- Bấm thùng rác hiển thị tên subtask cùng Cancel và Delete ngay trên dòng ở cả hai theme. Chưa gửi DELETE.
- Cancel, Esc hoặc bấm ngoài khôi phục dòng. Chọn Delete chỉ gửi một yêu cầu và khóa nút trong lúc chờ.
- Nếu thành viên khác xóa trước khi xác nhận, SSE hoặc HTTP 404 khiến dòng biến mất và hiện thông báo như BR-GRP-21.

---

### AC-022-7: Xem subtask nhóm

Host hoặc Worker mở danh sách subtask của task trong nhóm; chỉ hiển thị subtask của task đó.

### AC-022-8: Sửa tiêu đề subtask nhóm

Host hoặc Worker lưu tiêu đề hợp lệ, tên mới được lưu và hiển thị.

### AC-022-9: Đổi trạng thái subtask nhóm

Host hoặc Worker đổi trạng thái subtask, trạng thái mới được lưu và danh sách cập nhật.

### AC-022-10: Xóa subtask nhóm

Host hoặc Worker xác nhận xóa subtask; mục đã xóa biến mất, các subtask khác không đổi.

## UC-023: Bình luận trên task nhóm

### AC-023-1: Host bình luận mọi task
Khi: Host bình luận trên một task nhóm bất kỳ
Thì: bình luận được lưu cùng người gửi và thời gian

### AC-023-2: Worker bình luận mọi task
Giả sử: task T giao cho người khác, task U chưa giao ai
Khi: Worker B bình luận trên T và trên U
Thì: cả hai bình luận được lưu

### AC-023-3: Người ngoài nhóm
Khi: người không thuộc nhóm bình luận trên task nhóm
Thì: bị từ chối, không lưu

### AC-023-4: Thứ tự hiển thị
Giả sử: 3 bình luận gửi lúc 09:00, 09:05, 09:10
Khi: mở cửa sổ chat của task
Thì: hiển thị theo thứ tự thời gian, mỗi bình luận có nội dung, người gửi và thời gian

### AC-023-5: Nội dung rỗng
Khi: gửi bình luận rỗng
Thì: bị từ chối, không lưu

### AC-023-6: Cửa sổ chat của task
Giả sử: Host và Worker B cùng mở trang nhóm
Khi: cả hai chọn cùng task T
Thì: cả hai thấy cùng danh sách bình luận của T
Và: bình luận mới xuất hiện trực tiếp với cả hai, không bị lặp

### AC-023-7: Đồng bộ sau khi mất kết nối
Giả sử: thành viên mất kết nối khi người khác gửi bình luận
Khi: kết nối được khôi phục
Thì: chat đang mở tải lại và hiển thị bình luận đã gửi

---

## UC-024: Nhắc việc qua email

**Trạng thái:** Future — ngoài V1

### AC-024-1: Gửi nhắc việc
Giả sử: task giao cho Worker B, chưa nhắc trong 1 giờ qua
Khi: Host nhắc việc
Thì: email gửi tới B, có thông tin công việc và deadline

### AC-024-2: Giới hạn mỗi giờ
Giả sử: task vừa được nhắc 10 phút trước
Khi: Host nhắc lại task đó
Thì: bị từ chối, không gửi email
Và: sau khi đủ 1 giờ thì nhắc được

### AC-024-3: Giới hạn theo từng task
Giả sử: task T1 vừa được nhắc
Khi: Host nhắc task T2 (giao cho người khác)
Thì: gửi thành công

### AC-024-4: Chỉ Host
Khi: Worker bấm nhắc việc
Thì: bị từ chối, không gửi email

### AC-024-5: Task chưa giao *(đề xuất — OQ-GRP-06)*
Giả sử: task chưa giao cho ai
Khi: Host nhắc việc
Thì: không gửi email

---

## UC-025: Rời nhóm

**Trạng thái:** Future — ngoài V1

### AC-025-1: Task chuyển thành chưa giao
Giả sử: Worker B được giao 3 task
Khi: B rời nhóm
Thì: cả 3 task chuyển thành chưa giao và vẫn còn trong nhóm
Và: B không còn thấy nhóm

### AC-025-2: Danh sách chọn người được giao
Giả sử: B đã rời nhóm
Khi: Host mở "Assign Worker"
Thì: B không còn trong danh sách

---

## UC-026: Xem các task nhóm được giao

**Trạng thái:** Đã triển khai

### AC-026-1: Tổng hợp task từ nhiều nhóm
Giả sử: người dùng là thành viên của hai nhóm và được giao task trong cả hai nhóm
Khi: mở danh sách tổng hợp task nhóm được giao
Thì: thấy các task được giao cho mình cùng nhóm chứa từng task, kể cả task đã Done

### AC-026-2: Không hiển thị task không được giao
Giả sử: nhóm có task giao cho người khác và task chưa giao
Khi: người dùng mở danh sách tổng hợp
Thì: các task đó không xuất hiện trong danh sách của người dùng

### AC-026-3: Điều hướng về nhóm chứa task
Giả sử: danh sách có một task được giao thuộc nhóm A
Khi: người dùng chọn mũi tên điều hướng của task
Thì: hệ thống mở danh sách task của nhóm A; cửa sổ chat chỉ mở khi người dùng chọn chat.
Và: ở màn tổng hợp, người dùng xem được tên và trạng thái từng subtask; task và subtask đều chỉ đọc.

### AC-026-4: Không còn được giao hoặc không còn quyền
Giả sử: một task từng xuất hiện trong danh sách của người dùng
Khi: task bị giao cho người khác, bị xóa hoặc người dùng không còn là thành viên nhóm, rồi danh sách được cập nhật
Thì: task không còn xuất hiện trong danh sách của người dùng

### AC-026-5: Danh sách trống
Giả sử: người dùng không được giao task nhóm nào
Khi: mở danh sách tổng hợp
Thì: hệ thống hiển thị trạng thái danh sách trống

### AC-026-6: Lọc và phân trang
Khi lọc một ngày có 21 task được giao, trang 1 hiển thị 20 task và trang 2 hiển thị 1 task theo thứ tự deadline. Task thiếu deadline chỉ xuất hiện khi không lọc ngày.

### AC-026-7: Giao lại khi hai người đang xem
Khi Host chuyển task từ A sang B, task biến mất khỏi danh sách của A và xuất hiện ở danh sách của B nếu khớp bộ lọc; không cần tải lại trang.

### AC-026-8: Đồng bộ danh sách subtask đang mở
Khi thành viên thêm, đổi tên, đổi trạng thái hoặc xóa subtask, người được giao task cha thấy danh sách và số lượng hoàn thành cập nhật, giữ nguyên trạng thái mở rộng và chế độ chỉ đọc.

## UC-032: Xem và tìm kiếm My Teams

### AC-032-1: Phân loại nhóm
Giả sử người dùng là Host ở hai nhóm và Worker ở một nhóm. Khi mở My Teams, Managed Teams có hai nhóm, Joined Teams có một nhóm. Các số liệu lấy theo dữ liệu tài khoản, không hiển thị nhóm ngoài membership.

### AC-032-2: Tìm kiếm trong tab hiện tại
Khi người dùng nhập từ khóa theo tên hoặc mô tả, danh sách chỉ hiển thị nhóm thuộc tab hiện tại và khớp tìm kiếm không phân biệt hoa thường; số kết quả cập nhật. Không có kết quả thì hiển thị trạng thái trống.

### AC-032-3: Thẻ nhóm và thao tác theo quyền
Thẻ nhóm hiển thị vai trò, số thành viên, số task đang mở và ngày tham gia. Open team đưa tới nhóm tương ứng. Chỉ nhóm Host có nút Invite member; Create team có trong Managed Teams.
