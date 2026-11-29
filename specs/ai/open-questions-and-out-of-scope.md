# Câu hỏi mở và phạm vi tương lai

## Câu hỏi mở

5. Đổi người được giao không được tính là thay đổi khi kiểm tra "chưa có gì mới" (BR-AI-11), nhưng báo cáo lại hiển thị số việc của từng thành viên, số task chưa giao và tên người đảm nhận trong gợi ý. Báo cáo cũ có thể hiển thị thông tin đã cũ.
7. "Tuần sau" tính từ ngày hôm nay (lúc Host bấm tạo bản nháp), không phải từ ngày họp ghi trong biên bản; tuần chạy từ thứ 2 đến chủ nhật. Biên bản cũ có thể cho ngày sai, Host sửa trong popup. Cần xác nhận cách hiểu này.
8. Giới hạn đề xuất (tệp 5 MB, khoảng 5.000 từ, 30 task mỗi bản nháp): nhóm xác nhận hoặc chỉnh lại.
9. Host có chọn người được giao ngay trong popup được không (đang cho phép, vì AI không gợi ý nhưng Host chỉnh sửa tùy ý). Nếu muốn bỏ thì chỉ giao việc sau khi chốt, theo UC-006.

## Out of Scope

- Báo cáo theo khoảng thời gian cố định (BR-AI-DEF-01), AI soạn email nhắc việc (BR-AI-DEF-02), lưu nhiều hơn 2 báo cáo (BR-AI-DEF-03).
- Giới hạn số lượt dùng AI mỗi ngày.
- Mức quan trọng cho task nhóm.
- Nhận dạng chữ trong ảnh (OCR) cho PDF dạng ảnh scan, tệp .doc cũ, tải nhiều tệp cùng lúc (BR-AI-DEF-05).
- AI gợi ý người được giao khi tạo task từ văn bản (BR-AI-DEF-06).
- Lưu bản nháp để mở lại sau khi đóng popup (BR-AI-DEF-07).
- Tạo task từ văn bản ở Personal Mode (BR-AI-DEF-09).

## Business Rules deferred

- BR-AI-DEF-01: Progress report for a fixed time period (for example "completed this week"). Reason: needs a `completedAt` field on tasks, set when a task becomes Done and cleared when it leaves Done. Until then, reports compare with the previous report instead (BR-AI-11).
- BR-AI-DEF-02: AI-drafted reminder emails for the Host to edit and send. Reason: reminders already work without AI.
- BR-AI-DEF-03: Keeping more than the 2 latest progress reports.
- BR-AI-DEF-05: OCR for scanned PDFs and images, the old .doc format, and uploading several files at once for a task draft. Reason: text extraction is limited to PDF and DOCX files that contain text.
- BR-AI-DEF-06: AI suggesting an assignee for each draft task. Reason: it needs member display names sent to the LLM and a name-matching step in the backend; for now the Host picks the assignee in the editing screen.
- BR-AI-DEF-07: Saving a task draft so it can be reopened after the editing screen is closed. Reason: needs a new entity and rules for how long a draft lives; for now only the confirmed result is stored.
- BR-AI-DEF-08 (moved from BR-AI-03 to BR-AI-05 of the previous version): Comment summary of one task. Reason: the comments of a task are usually short and reading them is faster than pressing a button; replaced by creating tasks from text.
- BR-AI-DEF-09: Creating tasks from text in personal mode. Reason: personal mode has no AI feature in this scope.
- BR-AI-DEF-04 (moved from BR-AI-10): Daily limits on AI use per group. The rule was incomplete in the previous version and REQ-001 puts usage limits out of scope.
