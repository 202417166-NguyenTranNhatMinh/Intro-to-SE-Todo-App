# Use Cases: Personal

- **Business Rules:** [personal](business-rules.md), [task chung](../shared/task-business-rules.md).
- **Tiêu chí chấp nhận:** [acceptance-criteria.md](acceptance-criteria.md).
- **Danh mục use case:** [use-case-index.md](../use-case-index.md). Các use case cá nhân và nhóm có mã riêng.
- Use case mô tả các chức năng đã chốt; chi tiết chưa chốt nằm trong [Open Questions](open-questions.md).

## UC-006: Tạo task cá nhân

**Liên quan:** US-06, US-08 · [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-02](business-rules.md#br-task-02), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15), [BR-PER-01](business-rules.md#br-per-01)
**Tác nhân:** Người dùng cá nhân.

**Luồng chính**
1. Người dùng nhập tiêu đề, mô tả, deadline và mức quan trọng, mặc định Normal.
2. Hệ thống kiểm tra tiêu đề không rỗng và tạo task Todo.
3. Task xuất hiện theo cách xem hiện tại (UC-010).

Deadline trong quá khứ vẫn hợp lệ; tiêu đề rỗng bị từ chối. Nếu chỉ chọn ngày, áp dụng BR-TASK-15.

**Luồng thay thế — Quick Add:** Người dùng nhập tiêu đề vào Quick Add và xác nhận. Task được tạo với Todo, Normal, deadline 23:59 ngày hiện tại (UTC+7) theo BR-PER-01.

---

## UC-007: Sửa task cá nhân

**Liên quan:** US-07, US-08 · [BR-TASK-02](business-rules.md#br-task-02), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15)
**Tác nhân:** Chủ task.

**Luồng chính**
1. Người dùng chọn task của mình và thay đổi thông tin cần sửa.
2. Hệ thống kiểm tra quyền sở hữu và nội dung, sau đó lưu thay đổi.
3. Task được hiển thị theo cách xem hiện tại.

**Ngoại lệ:** Task không tồn tại, không thuộc người dùng hoặc có dữ liệu không hợp lệ thì bị từ chối.

---

## UC-008: Xóa task cá nhân

**Liên quan:** US-07 · [BR-TASK-04](../shared/task-business-rules.md#br-task-04)
**Tác nhân:** Chủ task.

**Luồng chính**
1. Người dùng chọn xóa task của mình.
2. Hệ thống kiểm tra quyền sở hữu, xóa task và các subtask của task đó.
3. Task không còn xuất hiện trong danh sách.

**Ngoại lệ:** Task không tồn tại hoặc không thuộc người dùng thì bị từ chối.

---

## UC-009: Quản lý subtask cá nhân

**Liên quan:** US-09 · [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-04](../shared/task-business-rules.md#br-task-04)
**Tác nhân:** Chủ task.

**Luồng chính**
Người dùng mở danh sách subtask của task để xem và dùng checkbox để đổi giữa Todo và Done. Trong popup sửa task, người dùng có thể thêm hoặc xóa subtask, rồi lưu task để áp dụng thay đổi. Hệ thống kiểm tra quyền sở hữu và tính hợp lệ trước khi lưu.

Giao diện chưa hỗ trợ sửa trực tiếp tiêu đề subtask. Nếu xóa một subtask rồi thêm lại với tiêu đề khác, đó là subtask mới. Xóa task cha cũng xóa các subtask của task đó (UC-008).

---

## UC-010: Xem danh sách task cá nhân

**Liên quan:** US-10, US-11, US-12 · [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-09](business-rules.md#br-task-09), [BR-TASK-10](business-rules.md#br-task-10), [BR-TASK-11](business-rules.md#br-task-11), [BR-TASK-12](business-rules.md#br-task-12), [BR-TASK-13](business-rules.md#br-task-13), [BR-TASK-14](business-rules.md#br-task-14), [BR-TASK-16](../shared/task-business-rules.md#br-task-16)
**Tác nhân:** Người dùng cá nhân.

**Luồng chính**
1. Hệ thống tải task cá nhân của người dùng và sắp xếp theo cách xem đã lưu, mặc định theo mức quan trọng.
2. Task chưa Done được hiển thị trước; task Done ở phần riêng phía sau và được gạch ngang. Deadline của task quá hạn được hiển thị bằng màu khác.
3. Người dùng có thể chuyển giữa cách xem theo mức quan trọng và thời gian; lựa chọn được ghi nhớ theo tài khoản.
4. Khi deadline đã qua, task chưa Done trở thành quá hạn và chuyển nhóm theo cách xem. Danh sách rỗng hiển thị trạng thái trống.

Các quy tắc chi tiết về thứ tự và quá hạn nằm trong Business Rules. Danh sách cá nhân không có lọc hoặc tìm kiếm.

---

## UC-011: Đổi trạng thái task cá nhân

**Liên quan:** US-13 · [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-08](../shared/task-business-rules.md#br-task-08), [BR-TASK-12](business-rules.md#br-task-12), [BR-TASK-13](business-rules.md#br-task-13)
**Tác nhân:** Chủ task.

**Luồng chính**
1. Chủ task chọn Todo, In progress hoặc Done.
2. Hệ thống kiểm tra quyền sở hữu và cập nhật trạng thái.
3. Task Done xuống phần Done; khi mở lại, task trở về vị trí theo cách xem. Task chưa Done có deadline đã qua là quá hạn.

**Ngoại lệ:** Người dùng khác không được đổi trạng thái task cá nhân này.

---

## UC-012: Xem task cá nhân trên Calendar
**Liên quan:** US-14 · [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15), [BR-TASK-16](../shared/task-business-rules.md#br-task-16), [BR-GRP-20](../group-feature/business-rules.md#br-grp-20)

**Tác nhân:** Người dùng đã đăng nhập.

**Luồng chính**
1. Người dùng mở Calendar và chọn cách xem Day, Week hoặc Month.
2. Calendar hiển thị task cá nhân và task nhóm được giao cho tài khoản có deadline theo ngày giờ Việt Nam; task không có deadline không xuất hiện trên lịch.
3. Người dùng chọn task để xem thông tin trong popup chỉ đọc. Khi một ô không hiện hết task, người dùng chọn View all để xem toàn bộ task trong ô và chọn từng task.
4. Calendar đang mở tự cập nhật task nhóm được giao theo BR-GRP-20, kể cả sau khi kết nối lại.
5. Khi tạo, sửa, xóa hoặc đổi trạng thái task cá nhân thành công, Calendar phản ánh dữ liệu tương ứng khi được xem trong cùng phiên.

Muốn sửa task hiện có, người dùng thực hiện tại My Tasks. Task quá hạn hiển thị màu đỏ, các task còn lại màu xanh dương theo BR-TASK-07; Day at a glance thể hiện số task đến hạn, đã Done và quá hạn của ngày được chọn.

---

## UC-013: Sử dụng task định kỳ
**Liên quan:** US-15

**Trạng thái:** Future — ngoài V1
**Tác nhân:** Người dùng cá nhân.
**Mục tiêu:** Thiết lập công việc lặp lại để theo dõi những việc cần thực hiện định kỳ.

Quy tắc lặp, cách tạo các lần xuất hiện và deadline chưa chốt; xem [OQ-PER-02](open-questions.md). Luồng chi tiết sẽ được bổ sung sau khi các quy tắc đó được thống nhất.
