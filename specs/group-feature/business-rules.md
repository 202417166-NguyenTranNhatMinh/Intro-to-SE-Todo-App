# Business Rules

Các quy tắc dưới đây giữ nguyên mã BR. Chức năng dự kiến chưa nhất thiết đã được triển khai; xem [REQ-001](../REQ-001-pulseflow-v1.md).

Các câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md); feature không thuộc V1 nằm trong [Out of Scope](out-of-scope.md), trạng thái chức năng nằm trong [Use Case Index](../use-case-index.md).

Quy tắc chung về task và subtask nằm tại [shared](../shared/task-business-rules.md).

Các mục được nhóm theo Use Case như Acceptance Criteria. Một BR có thể áp dụng cho nhiều UC; nội dung quy tắc được định nghĩa một lần, các UC khác dẫn liên kết tới cùng BR. Xem [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

## UC-014: Tạo nhóm

**Business Rules liên quan:** [BR-GRP-01](#br-grp-01).

### BR-GRP-01

Người tạo nhóm là Host; trong v1, mỗi nhóm có đúng một Host.

---

## UC-015: Mời thành viên vào nhóm

**Business Rules liên quan:** [BR-GRP-06](#br-grp-06), [BR-GRP-08](#br-grp-08).

### BR-GRP-06

Lời mời có trạng thái Pending, Accepted, Rejected hoặc Expired; hết hạn sau 6 ngày từ khi tạo. Chỉ lời mời Pending có thể được Host thu hồi *(Future — ngoài V1: thu hồi lời mời)*.

### BR-GRP-08

Host mời bằng username. Username không tồn tại thì không tạo lời mời; email người nhận không được tiết lộ cho Host. Từ chối mời người đã là thành viên (409). Không gửi thêm lời mời tới cùng người dùng trong cùng nhóm khi đã có lời mời Pending còn hiệu lực; có thể mời lại sau khi hết hạn. Chỉ tài khoản được mời có quyền chấp nhận hoặc từ chối; chấp nhận làm người được mời trở thành thành viên.

---

## UC-016: Trả lời lời mời

**Business Rules liên quan:** [BR-GRP-06](#br-grp-06), [BR-GRP-08](#br-grp-08).

---

## UC-017: Tạo task nhóm

**Business Rules liên quan:** [BR-GRP-02](#br-grp-02), [BR-GRP-03](#br-grp-03), [BR-GRP-04](#br-grp-04), [BR-GRP-05](#br-grp-05), [BR-GRP-09](#br-grp-09), [BR-GRP-11](#br-grp-11), [BR-GRP-14](#br-grp-14), [BR-GRP-18](#br-grp-18), [BR-GRP-20](#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15).

### BR-GRP-02

Chỉ Host được tạo, sửa, xóa và giao task nhóm. Worker không có các quyền này. Tạo nhiều task từ bản nháp AI cũng chỉ dành cho Host. Ngày không có giờ áp dụng BR-TASK-15.

### BR-GRP-03

Mỗi task nhóm có tối đa một người được giao; người đó phải là thành viên nhóm và có thể là Host. Việc được giao không cấp thêm quyền; quyền được xác định theo vai trò Host hoặc Worker.

### BR-GRP-09

Host có thể giao task ngay khi tạo hoặc giao lại sau; task cũng có thể chưa giao. Chỉ thành viên hiện tại, bao gồm Host, có thể được giao; người có lời mời Pending hoặc Rejected không thuộc danh sách này.

### BR-GRP-14

Task nhóm không có mức quan trọng.

---

## UC-018: Sửa task nhóm

**Business Rules liên quan:** [BR-GRP-02](#br-grp-02), [BR-GRP-03](#br-grp-03), [BR-GRP-09](#br-grp-09), [BR-GRP-18](#br-grp-18), [BR-GRP-20](#br-grp-20), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15).

---

## UC-019: Xóa task nhóm

**Business Rules liên quan:** [BR-GRP-02](#br-grp-02), [BR-GRP-13](#br-grp-13), [BR-GRP-18](#br-grp-18), [BR-GRP-20](#br-grp-20), [BR-TASK-04](../shared/task-business-rules.md#br-task-04).

### BR-GRP-13

Xóa task nhóm sẽ xóa subtask và bình luận gắn với task. Lịch sử nhắc việc gắn với task cũng sẽ bị xóa *(Future — ngoài V1: lịch sử nhắc việc)*.

---

## UC-020: Xem và lọc task nhóm

**Business Rules liên quan:** [BR-GRP-05](#br-grp-05), [BR-GRP-11](#br-grp-11), [BR-GRP-14](#br-grp-14), [BR-GRP-18](#br-grp-18), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-16](../shared/task-business-rules.md#br-task-16).

### BR-GRP-05

Task nhóm được xếp theo deadline tăng dần, sau đó theo thời gian tạo; task không có deadline nằm cuối. Task Done giữ thứ tự deadline bất kể trạng thái; mở lại task không thay đổi thứ tự này.

### BR-GRP-11

Mọi thành viên có thể lọc danh sách task nhóm theo trạng thái và người được giao, bao gồm task chưa giao. Task vẫn theo thứ tự deadline bất kể trạng thái (BR-GRP-05); không hỗ trợ tìm theo nội dung task.

### BR-GRP-18

Thay đổi task, subtask và comment sau khi lưu thành công được đồng bộ cho thành viên đang mở nhóm; sau khi kết nối lại, dữ liệu được tải lại. Đồng bộ không thay đổi quyền truy cập.

---

## UC-021: Đổi trạng thái task nhóm

**Business Rules liên quan:** [BR-GRP-04](#br-grp-04), [BR-GRP-05](#br-grp-05), [BR-GRP-18](#br-grp-18), [BR-GRP-20](#br-grp-20), [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-08](../shared/task-business-rules.md#br-task-08).

### BR-GRP-04

Mọi thành viên nhóm có thể đổi trạng thái và bình luận trên bất kỳ task nào trong nhóm, kể cả task được giao cho người khác hoặc chưa giao. Quyền tạo, sửa, xóa và giao task tuân theo BR-GRP-02.

---

## UC-022: Quản lý subtask nhóm

**Business Rules liên quan:** [BR-GRP-12](#br-grp-12), [BR-GRP-18](#br-grp-18), [BR-GRP-20](#br-grp-20), [BR-GRP-21](#br-grp-21), [BR-GRP-22](#br-grp-22), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-04](../shared/task-business-rules.md#br-task-04).

### BR-GRP-12

Mọi thành viên nhóm được xem, tạo, sửa, đổi trạng thái và xóa subtask của bất kỳ task nào trong nhóm.

### BR-GRP-21

Khi sửa tên subtask, chỉ kiểm tra phiên bản tiêu đề lúc xác nhận. SSE không ghi đè bản đang gõ. Đổi trạng thái không làm tăng phiên bản. Tên trùng kết quả hiện tại được coi là lưu thành công. Nếu xung đột, Host hoặc Worker được xem tên mới nhất và chọn Use latest title hoặc Save mine. Nếu subtask bị xóa khi đang sửa, hiển thị thông báo trong 4 giây rồi mờ dần trong 300 ms.

### BR-GRP-22

Host và Worker phải xác nhận ngay trên dòng trước khi xóa subtask. Hủy xác nhận không thay đổi dữ liệu. Nếu người khác đã xóa trước, thông báo như BR-GRP-21.

---

## UC-023: Bình luận trên task nhóm

**Business Rules liên quan:** [BR-GRP-04](#br-grp-04), [BR-GRP-10](#br-grp-10), [BR-GRP-18](#br-grp-18).

### BR-GRP-10

Host và Worker đều được bình luận trên mọi task nhóm.

---

## UC-024: Nhắc việc qua email

**Future — ngoài V1.**

**Business Rules liên quan:** [BR-REM-01](#br-rem-01), [BR-REM-02](#br-rem-02).

Các BR trong mục này thuộc chức năng nhắc việc chưa triển khai.

### BR-REM-01

Chỉ Host được gửi email nhắc việc cho task.

### BR-REM-02

Mỗi task được nhắc tối đa một lần trong một giờ.

---

## UC-025: Rời nhóm

**Future — ngoài V1.**

**Business Rules liên quan:** [BR-GRP-07](#br-grp-07).

### BR-GRP-07

*(Future — ngoài V1)*

Khi Worker rời nhóm, task đang giao cho họ chuyển thành chưa giao; task vẫn được giữ.

---

## UC-026: Xem các task nhóm được giao

**Business Rules liên quan:** [BR-GRP-15](#br-grp-15), [BR-GRP-16](#br-grp-16), [BR-GRP-17](#br-grp-17), [BR-GRP-19](#br-grp-19), [BR-GRP-20](#br-grp-20), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-16](../shared/task-business-rules.md#br-task-16).

### BR-GRP-15

Người dùng được xem tại một nơi các task nhóm được giao cho tài khoản của mình trong các nhóm mà họ là thành viên, bao gồm cả task đã Done.

### BR-GRP-16

Màn tổng hợp chỉ đọc, kể cả trạng thái task và danh sách subtask. Muốn chỉnh sửa, người dùng mở danh sách task của nhóm nguồn. Mỗi task trong danh sách tổng hợp gắn với nhóm chứa task đó; người dùng có thể điều hướng đến nhóm tương ứng. Danh sách sử dụng task nhóm gốc, không tạo task cá nhân hay cấp thêm quyền trong nhóm.

### BR-GRP-17

Khi task không còn được giao cho người dùng, bị xóa hoặc người dùng không còn là thành viên nhóm, task không còn thuộc danh sách tổng hợp của người đó khi dữ liệu được cập nhật.

### BR-GRP-19

Danh sách task được giao xếp theo deadline tăng dần, task thiếu deadline ở cuối. Hai đầu khoảng lọc theo ngày deadline đều bao gồm ngày đã chọn (giờ Việt Nam). Lọc trước khi phân trang 20 task.

### BR-GRP-20

Khi tạo, sửa, giao lại, bỏ giao, đổi trạng thái hoặc xóa task, màn Group Tasks và Calendar đang mở của người được giao cập nhật trực tiếp. Khi giao lại, cả người cũ và người mới đều được cập nhật.

BR-GRP-20 cũng áp dụng khi thành viên thêm, sửa tiêu đề, đổi trạng thái hoặc xóa subtask của task được giao.

---

## UC-032: Xem và tìm kiếm My Teams

**Business Rules liên quan:** [BR-GRP-01](#br-grp-01), [BR-GRP-23](#br-grp-23).

### BR-GRP-23

My Teams chỉ hiển thị các nhóm mà tài khoản hiện tại là thành viên. Managed Teams gồm nhóm do mình Host; Joined Teams gồm nhóm tham gia với vai trò Worker. Số lượng từng tab tính từ dữ liệu nhóm, tiêu đề hiển thị số kết quả sau khi tìm kiếm theo tên hoặc mô tả. Thẻ nhóm hiển thị vai trò, số thành viên, số task đang mở và ngày tham gia; mọi thành viên mở được nhóm, chỉ Host có thao tác mời.
