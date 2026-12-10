# Công việc còn lại

Danh sách theo dõi các chức năng chưa hoàn thành và hướng cải thiện đã được nêu trong specs hoặc docs. Checklist không tự thay đổi phạm vi đã chốt; xem các file liên kết trước khi triển khai. Các mục ở phần cân nhắc cần được quyết định trước.

## Đồng bộ giữa các thành viên nhóm

- [ ] Thiết kế và triển khai đồng bộ comment theo thời gian thực; cân nhắc SSE hoặc WebSocket. Hiện comment được tải khi mở lại chat hoặc reload. Xem [comment-api.md](../docs/comment-api.md).
- [ ] Đồng bộ các thay đổi task và subtask nhóm cho thành viên đang mở nhóm; bảo đảm bộ lọc, phân trang và thống kê được cập nhật đúng. Xem [group-task-api.md](../docs/group-task-api.md).
- [ ] Với cả hai luồng trên, kiểm tra quyền truy cập nhóm, xử lý mất kết nối/kết nối lại và tải lại dữ liệu để bù các thay đổi bị bỏ lỡ.

**Lưu ý:** đồng bộ live đang được đưa vào danh sách tương lai theo yêu cầu mới; các file out-of-scope trước đây vẫn ghi thông báo thời gian thực ngoài phạm vi. Cần xác nhận phạm vi cụ thể trước khi triển khai.

## AI cho nhóm

- [ ] Tạo bản nháp task từ văn bản dán hoặc một tệp PDF/DOCX chứa văn bản; kiểm tra đầu vào và trích văn bản ở backend.
- [ ] Kiểm tra kết quả LLM theo cấu trúc; backend xử lý deadline tương đối theo giờ Việt Nam. AI không chọn người được giao.
- [ ] Làm giao diện Host chỉnh sửa bản nháp và chọn assignee; chỉ lưu khi Host chốt, tạo toàn bộ task/subtask trong một transaction.
- [ ] Tạo báo cáo tiến độ nhóm: backend tính số liệu và so sánh với báo cáo trước; AI chỉ viết nhận xét, giải thích và gợi ý.
- [ ] Lưu tối đa hai báo cáo gần nhất; xử lý trường hợp không có thay đổi mà không gọi LLM.
- [ ] Bổ sung kiểm thử phân quyền, giới hạn đầu vào, deadline, chốt bản nháp và độ chính xác của báo cáo.

Chi tiết và các giới hạn cần xác nhận: [AI use cases](ai/use-cases.md), [câu hỏi mở AI](ai/open-questions-and-out-of-scope.md).

## Nhóm và lời mời

- [ ] Triển khai nhắc việc qua email theo quyền Host và quy tắc giới hạn tần suất trong [business-rules.md](business-rules.md).
- [ ] Thiết kế và triển khai rời nhóm, xử lý task đã giao theo quy tắc nghiệp vụ.
- [ ] Thiết kế và triển khai thu hồi lời mời đang Pending.
- [ ] Làm rõ quyền xóa thành viên, xóa nhóm và cách xử lý khi Host rời nhóm trước khi triển khai các thao tác này. Xem [câu hỏi mở nhóm](group/open-questions-and-out-of-scope.md).

## Task cá nhân: cải thiện trong tương lai

- [ ] Cân nhắc xử lý lần lượt các request trên cùng một task để tránh phản hồi đến sai thứ tự; các task khác nhau vẫn có thể xử lý song song.
- [ ] Cân nhắc tách API cập nhật từng subtask để giảm nguy cơ ghi đè khi gửi lại toàn bộ danh sách.

Hai mục này là hướng thiết kế chưa chốt; xem [personal-task-api.md](../docs/personal-task-api.md).

## Tài liệu và kiểm thử

- [ ] Cập nhật ảnh `docs/ERD.png` theo [Mermaid ERD](../docs/erd.mmd) và các migration mới nhất.
- [ ] Tiếp tục bổ sung kiểm thử theo acceptance criteria, nhất là phân quyền nhóm, luồng invitation, comment và các chức năng mới.
- [ ] Khi hoàn thành từng chức năng, cập nhật OpenAPI, docs, specs và checklist này.

## Các ý tưởng ngoài phạm vi hiện tại

Chưa mặc định đưa vào triển khai: task định kỳ, đưa task nhóm vào danh sách cá nhân, lọc/tìm kiếm task cá nhân, file đính kèm, nhiều Host, trả lời lồng nhau hoặc sửa lịch sử comment, OCR và các mở rộng AI. Xem [REQ-001](REQ-001-todo-app.md) và file `open-questions-and-out-of-scope.md` của từng feature.
