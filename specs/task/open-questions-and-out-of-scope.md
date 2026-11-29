# Câu hỏi mở và phạm vi tương lai

## Câu hỏi mở

Không còn câu hỏi mở về định dạng deadline.

## Out of Scope

- Công việc định kỳ (BR-PER-02, BR-PER-03).
- Thêm task nhóm vào danh sách cá nhân (BR-PER-01).
- Lọc và tìm kiếm trong danh sách cá nhân.

## Business Rules deferred

- BR-PER-01: Adding a group task to a personal list as a reference (not a copy). Reason: needs a link table, permission handling for the linked view, and rules for deletion and status sync.
- BR-PER-02: A recurring task creates a new independent task (own status) at each occurrence, on a daily, weekly or monthly schedule. Reason: the generation flow is not designed yet, including how it interacts with positions.
- BR-PER-03: A recurring task creates its next occurrence on schedule even if the previous one is not Done. The new occurrence's deadline is its scheduled date (for example, a weekly task created every Monday has that Monday as its deadline). Reason: same as BR-PER-02.
