# Open Questions: Personal

- **OQ-PER-04:** Có tuần tự hóa request theo task ID, tách API subtask và xử lý xung đột, lỗi request, lưu nhiều thay đổi trong popup như thế nào?
  - Tham chiếu: [UC-007](use-cases.md#uc-007-sửa-task-cá-nhân), [UC-009](use-cases.md#uc-009-quản-lý-subtask-cá-nhân), [AC-009-3](acceptance-criteria.md#ac-009-3-đổi-trạng-thái-subtask), [AC-009-4](acceptance-criteria.md#ac-009-4-thêm-hoặc-xóa-subtask-khi-sửa-task), [OpenAPI](../../docs/design/openapi.yaml).
- **OQ-PER-02:** Task định kỳ được tạo và tính deadline như thế nào (đề xuất lặp ngày/tuần/tháng, mỗi lần là task độc lập dù lần trước chưa Done, deadline theo lịch lặp)?
  - Tham chiếu: [UC-013](use-cases.md#uc-013-sử-dụng-task-định-kỳ). BR và AC chưa chốt.
