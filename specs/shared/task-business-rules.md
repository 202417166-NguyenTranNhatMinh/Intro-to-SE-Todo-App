# Business Rules: Task chung

Các quy tắc sau áp dụng cho cả task cá nhân và task nhóm. Quyền và cách hiển thị riêng nằm trong [personal](../personal-feature/business-rules.md) và [group](../group-feature/business-rules.md).

Các BR dưới đây dùng chung cho nhiều Use Case; mapping theo từng UC nằm trong Business Rules của feature tương ứng.

### BR-TASK-01

Task có một trong ba trạng thái Todo, In progress hoặc Done.

**Use Cases liên quan:** [UC-006](../personal-feature/use-cases.md#uc-006-tạo-task-cá-nhân), [UC-011](../personal-feature/use-cases.md#uc-011-đổi-trạng-thái-task-cá-nhân), [UC-017](../group-feature/use-cases.md#uc-017-tạo-task-nhóm), [UC-021](../group-feature/use-cases.md#uc-021-đổi-trạng-thái-task-nhóm), [UC-027](../ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai).

### BR-TASK-03

Mỗi subtask thuộc đúng một task cha.

**Use Cases liên quan:** [UC-006](../personal-feature/use-cases.md#uc-006-tạo-task-cá-nhân), [UC-009](../personal-feature/use-cases.md#uc-009-quản-lý-subtask-cá-nhân), [UC-022](../group-feature/use-cases.md#uc-022-quản-lý-subtask-nhóm), [UC-027](../ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai).

### BR-TASK-04

Xóa task cha đồng thời xóa toàn bộ subtask của task đó.

**Use Cases liên quan:** [UC-008](../personal-feature/use-cases.md#uc-008-xóa-task-cá-nhân), [UC-009](../personal-feature/use-cases.md#uc-009-quản-lý-subtask-cá-nhân), [UC-019](../group-feature/use-cases.md#uc-019-xóa-task-nhóm), [UC-022](../group-feature/use-cases.md#uc-022-quản-lý-subtask-nhóm).

### BR-TASK-05

Task Done vẫn được giữ trong danh sách, không bị xóa khi hoàn thành.

**Use Cases liên quan:** [UC-010](../personal-feature/use-cases.md#uc-010-xem-danh-sách-task-cá-nhân), [UC-011](../personal-feature/use-cases.md#uc-011-đổi-trạng-thái-task-cá-nhân), [UC-020](../group-feature/use-cases.md#uc-020-xem-và-lọc-task-nhóm), [UC-021](../group-feature/use-cases.md#uc-021-đổi-trạng-thái-task-nhóm).

### BR-TASK-06

Deadline có thể ở trong quá khứ.

**Use Cases liên quan:** [UC-006](../personal-feature/use-cases.md#uc-006-tạo-task-cá-nhân), [UC-007](../personal-feature/use-cases.md#uc-007-sửa-task-cá-nhân), [UC-017](../group-feature/use-cases.md#uc-017-tạo-task-nhóm), [UC-018](../group-feature/use-cases.md#uc-018-sửa-task-nhóm).

### BR-TASK-07

Task quá hạn khi chưa Done, có deadline và deadline đã qua. Deadline gồm ngày, giờ và phút; task không có deadline hoặc đã Done không bị tính là quá hạn.

**Use Cases liên quan:** [UC-006](../personal-feature/use-cases.md#uc-006-tạo-task-cá-nhân), [UC-007](../personal-feature/use-cases.md#uc-007-sửa-task-cá-nhân), [UC-010](../personal-feature/use-cases.md#uc-010-xem-danh-sách-task-cá-nhân), [UC-011](../personal-feature/use-cases.md#uc-011-đổi-trạng-thái-task-cá-nhân), [UC-012](../personal-feature/use-cases.md#uc-012-xem-task-cá-nhân-trên-calendar), [UC-017](../group-feature/use-cases.md#uc-017-tạo-task-nhóm), [UC-018](../group-feature/use-cases.md#uc-018-sửa-task-nhóm), [UC-020](../group-feature/use-cases.md#uc-020-xem-và-lọc-task-nhóm), [UC-021](../group-feature/use-cases.md#uc-021-đổi-trạng-thái-task-nhóm), [UC-026](../group-feature/use-cases.md#uc-026-xem-các-task-nhóm-được-giao), [UC-027](../ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai).

### BR-TASK-08

Người có quyền đổi trạng thái có thể chuyển task theo mọi hướng giữa Todo, In progress và Done.

**Use Cases liên quan:** [UC-011](../personal-feature/use-cases.md#uc-011-đổi-trạng-thái-task-cá-nhân), [UC-021](../group-feature/use-cases.md#uc-021-đổi-trạng-thái-task-nhóm).

### BR-TASK-15

Khi người dùng chọn ngày nhưng không chọn giờ deadline trong UI, sử dụng 23:59 ngày đó theo UTC+7. Không chọn ngày thì deadline là NULL. API nhận deadline kèm múi giờ.

**Use Cases liên quan:** [UC-006](../personal-feature/use-cases.md#uc-006-tạo-task-cá-nhân), [UC-007](../personal-feature/use-cases.md#uc-007-sửa-task-cá-nhân), [UC-012](../personal-feature/use-cases.md#uc-012-xem-task-cá-nhân-trên-calendar), [UC-017](../group-feature/use-cases.md#uc-017-tạo-task-nhóm), [UC-018](../group-feature/use-cases.md#uc-018-sửa-task-nhóm), [UC-027](../ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai).

### BR-TASK-16

Danh sách task đang mở tính lại tình trạng quá hạn khi thời điểm deadline đi qua; không cần thao tác nhắc việc qua email. Calendar làm mới tình trạng theo chu kỳ khi đang mở và khi dữ liệu thay đổi.

**Use Cases liên quan:** [UC-010](../personal-feature/use-cases.md#uc-010-xem-danh-sách-task-cá-nhân), [UC-012](../personal-feature/use-cases.md#uc-012-xem-task-cá-nhân-trên-calendar), [UC-020](../group-feature/use-cases.md#uc-020-xem-và-lọc-task-nhóm), [UC-026](../group-feature/use-cases.md#uc-026-xem-các-task-nhóm-được-giao).
