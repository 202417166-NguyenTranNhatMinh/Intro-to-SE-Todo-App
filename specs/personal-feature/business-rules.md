# Business Rules: Personal

Quy tắc chung cho task và subtask nằm tại [shared](../shared/task-business-rules.md). Chủ task có quyền thay đổi trạng thái task cá nhân của mình. Câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md), feature không thuộc V1 trong [Out of Scope](out-of-scope.md), trạng thái chức năng trong [Requirements Index](../requirements-index.md).


---

Các định nghĩa BR được lưu một lần. Quan hệ với UC được quản lý tại [Requirements Index](../requirements-index.md).

Chưa chốt BR cho task định kỳ; xem [Open Questions](open-questions.md).

## Business Rule Definitions

### BR-TASK-02

Task cá nhân có mức quan trọng Normal hoặc Important, mặc định Normal.

### BR-PER-01

Quick Add chỉ yêu cầu tiêu đề hợp lệ; tạo task Todo, Normal, deadline 23:59 ngày hiện tại theo UTC+7, chưa có subtask. Add Task mở form đầy đủ.

### BR-TASK-09

Danh sách task cá nhân có hai cách xem: theo mức quan trọng hoặc theo thời gian, mặc định theo mức quan trọng; lựa chọn được ghi nhớ theo tài khoản.

### BR-TASK-10

Ở cách xem theo mức quan trọng của danh sách cá nhân, task chưa Done được chia theo thứ tự: Important quá hạn, Important chưa quá hạn, Normal quá hạn, Normal chưa quá hạn. Trong mỗi nhóm, áp dụng thứ tự thời gian theo BR-TASK-11.

### BR-TASK-11

Ở cách xem theo thời gian, task cá nhân chưa Done được xếp theo deadline tăng dần, sau đó theo thời gian tạo; task không có deadline nằm cuối. Mức quan trọng không ảnh hưởng đến thứ tự này.

### BR-TASK-12

Task cá nhân Done nằm sau task chưa hoàn thành, task cập nhật gần nhất đứng trước.

### BR-TASK-13

Khi mở lại task cá nhân Done, task trở về thứ tự của cách xem hiện tại. Task chưa Done có deadline đã qua được tính là quá hạn.

### BR-TASK-14

Danh sách task cá nhân không có lọc hoặc tìm kiếm.
