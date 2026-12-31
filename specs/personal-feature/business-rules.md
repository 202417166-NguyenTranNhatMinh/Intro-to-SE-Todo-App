# Business Rules: Personal

Quy tắc chung cho task và subtask nằm tại [shared](../shared/task-business-rules.md). Chủ task có quyền thay đổi trạng thái task cá nhân của mình. Câu hỏi và rule chưa chốt nằm trong [Open Questions](open-questions.md), feature không thuộc V1 trong [Out of Scope](out-of-scope.md), trạng thái chức năng trong [Use Case Index](../use-case-index.md).

Các mục được nhóm theo Use Case như Acceptance Criteria. Một BR có thể áp dụng cho nhiều UC; nội dung quy tắc được định nghĩa một lần, các UC khác dẫn liên kết tới cùng BR. Xem [Use Cases](use-cases.md) và [Acceptance Criteria](acceptance-criteria.md).

---

## UC-006: Tạo task cá nhân

**Business Rules liên quan:** [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-02](#br-task-02), [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15), [BR-PER-01](#br-per-01).

### BR-TASK-02

Task cá nhân có mức quan trọng Normal hoặc Important, mặc định Normal.

### BR-PER-01

Quick Add chỉ yêu cầu tiêu đề hợp lệ; tạo task Todo, Normal, deadline 23:59 ngày hiện tại theo UTC+7, chưa có subtask. Add Task mở form đầy đủ.

---

## UC-007: Sửa task cá nhân

**Business Rules liên quan:** [BR-TASK-02](#br-task-02), [BR-TASK-06](../shared/task-business-rules.md#br-task-06), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15).

---

## UC-008: Xóa task cá nhân

**Business Rules liên quan:** [BR-TASK-04](../shared/task-business-rules.md#br-task-04).

---

## UC-009: Quản lý subtask cá nhân

**Business Rules liên quan:** [BR-TASK-03](../shared/task-business-rules.md#br-task-03), [BR-TASK-04](../shared/task-business-rules.md#br-task-04).

---

## UC-010: Xem danh sách task cá nhân

**Business Rules liên quan:** [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-09](#br-task-09), [BR-TASK-10](#br-task-10), [BR-TASK-11](#br-task-11), [BR-TASK-12](#br-task-12), [BR-TASK-13](#br-task-13), [BR-TASK-14](#br-task-14), [BR-TASK-16](../shared/task-business-rules.md#br-task-16).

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

---

## UC-011: Đổi trạng thái task cá nhân

**Business Rules liên quan:** [BR-TASK-01](../shared/task-business-rules.md#br-task-01), [BR-TASK-05](../shared/task-business-rules.md#br-task-05), [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-08](../shared/task-business-rules.md#br-task-08), [BR-TASK-12](#br-task-12), [BR-TASK-13](#br-task-13).

---

## UC-012: Xem task cá nhân trên Calendar

**Business Rules liên quan:** [BR-TASK-07](../shared/task-business-rules.md#br-task-07), [BR-TASK-15](../shared/task-business-rules.md#br-task-15), [BR-TASK-16](../shared/task-business-rules.md#br-task-16), [BR-GRP-20](../group-feature/business-rules.md#br-grp-20).

---

## UC-013: Sử dụng task định kỳ

**Future — ngoài V1.**

Chưa chốt BR cho task định kỳ; xem [Open Questions](open-questions.md).
