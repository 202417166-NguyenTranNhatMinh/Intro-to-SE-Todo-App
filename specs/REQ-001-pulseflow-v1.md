# REQ-001: Yêu cầu PulseFlow v1

- **Phiên bản:** V1 — phạm vi chức năng hiện có tại ngày 2026-12-31 (migrations 001–015).
- **Trạng thái tài liệu:** đặc tả V1 theo hiện trạng triển khai; không phải báo cáo nghiệm thu hay cam kết mọi test đã pass.
- **Danh mục use case và phạm vi:** [Requirements Index](requirements-index.md).
- **Mô hình nghiệp vụ:** [Entity Model](entity-model.md).
- **Business Rules:** [Auth](auth-feature/business-rules.md), [Personal](personal-feature/business-rules.md), [Task chung](shared/task-business-rules.md), [Group](group-feature/business-rules.md), [AI](ai-feature/business-rules.md), [Workspace](workspace-feature/business-rules.md).

## Goal

Giúp cá nhân và nhóm nhỏ quản lý công việc trong ứng dụng web có Personal Mode (task riêng) và Group Mode (Host giao việc, thành viên theo dõi và trao đổi). AI hỗ trợ Host tạo hàng loạt task và subtask từ văn bản hoặc tệp PDF/DOCX, chỉ lưu các công việc sau khi Host xác nhận bản nháp đã chỉnh sửa.

## Roles

| Vai trò | Trách nhiệm |
|---|---|
| Người dùng cá nhân | Quản lý task riêng, Calendar và xem task nhóm được giao. |
| Host | Người tạo nhóm; mỗi nhóm có đúng một Host. Được mời thành viên, thêm, sửa, xóa, giao task nhóm và dùng AI. Cũng được đổi trạng thái, quản lý subtask và bình luận. |
| Worker | Thành viên không phải Host. Xem toàn bộ task của nhóm; đổi trạng thái, quản lý subtask và bình luận trên mọi task của nhóm. |
| Người được giao | Thuộc tính của task nhóm (Host hoặc Worker), không phải vai trò phân quyền. |
| Hệ thống bên ngoài | Google OAuth, Resend gửi email và nhà cung cấp LLM. |

## In Scope — V1

| Feature | Phạm vi hiện có | Đặc tả |
|---|---|---|
| Authentication & Profile | Đăng ký bằng email, xác minh email, đăng nhập mật khẩu/Google, logout, khôi phục mật khẩu, chọn và đổi username, xem Profile. | [Use cases](auth-feature/use-cases.md) |
| Personal Tasks | CRUD task, Quick Add, mức quan trọng, trạng thái, subtask, hai cách xem Importance/Time lưu theo tài khoản. Task Done ở phần riêng; tự cập nhật quá hạn khi deadline đi qua. | [Use cases](personal-feature/use-cases.md) |
| Calendar | Hiển thị task cá nhân và task nhóm được giao có deadline theo giờ Việt Nam; Day/Week/Month, xem chi tiết chỉ đọc, thống kê ngày và đồng bộ dữ liệu. | [UC-012](personal-feature/use-cases.md#uc-012-xem-task-cá-nhân-trên-calendar) |
| My Teams & Invitations | Tạo nhóm, Managed Teams/Joined Teams, tìm kiếm theo tên/mô tả, số nhóm/thành viên/task đang mở; Host mời bằng username qua Resend, người nhận phản hồi trong hạn 6 ngày và xem số lời mời đến còn hiệu lực. | [Use cases](group-feature/use-cases.md) |
| Group Tasks & Collaboration | Host CRUD/giao task; mọi thành viên đổi trạng thái, quản lý subtask và bình luận. Lọc theo trạng thái/người được giao, phân trang 20 task, chat từng task và đồng bộ SSE. | [Use cases](group-feature/use-cases.md) |
| Assigned Group Tasks | Tổng hợp task được giao ở các nhóm, kể cả Done; lọc theo khoảng ngày, phân trang, xem subtask chỉ đọc và mở nhóm nguồn. SSE làm mới task được giao và Calendar. | [UC-026](group-feature/use-cases.md#uc-026-xem-các-task-nhóm-được-giao) |
| AI Task Suggestion | Host tạo nháp từ văn bản/PDF/DOCX, chỉnh sửa task và subtask, chọn người được giao, Confirm để lưu nguyên tử trong một giao dịch. Không lưu bản nháp để mở lại. | [UC-027](ai-feature/use-cases.md#uc-027-tạo-bản-nháp-task-bằng-ai), [UC-033](ai-feature/use-cases.md#uc-033-xem-và-chỉnh-sửa-bản-nháp-ai), [UC-034](ai-feature/use-cases.md#uc-034-xác-nhận-tạo-task-từ-bản-nháp-ai) |
| Settings & Help | Light/Dark Mode lưu theo tài khoản trên trình duyệt; Help & Docs gồm hướng dẫn, tìm kiếm, lọc chủ đề, FAQ và liên kết điều hướng. | [Use cases](workspace-feature/use-cases.md) |

### Quy tắc và ràng buộc chính

- Đăng ký email chưa tạo User hoặc session trước khi xác minh token dùng một lần, hạn 30 phút; hết hạn phải đăng ký lại, không hỗ trợ resend. Reset mật khẩu dùng link 15 phút; phiên JWT cookie HttpOnly có hạn 7 ngày. Người chưa có username phải chọn username duy nhất sau khi đăng nhập ([BR-AUTH](auth-feature/business-rules.md)).
- Task có tiêu đề bắt buộc, mô tả tùy chọn, deadline tùy chọn, trạng thái Todo/In progress/Done và subtask. Ngày không có giờ dùng 23:59 giờ Việt Nam; task Done hoặc không có deadline không tính quá hạn. Task cá nhân có importance; task nhóm không có importance và giữ thứ tự deadline khi đổi trạng thái.
- Personal Mode không có lọc, tìm kiếm task hoặc AI. Tìm kiếm My Teams và lọc ngày ở Assigned Group Tasks không phải tìm kiếm My Tasks.
- Một task nhóm được giao tối đa cho một thành viên hiện tại hoặc để trống. Chỉ Host được chỉnh sửa thông tin hoặc xóa task nhóm; mọi thành viên quản lý subtask và bình luận. Xóa task xóa subtask và comment. Xung đột tiêu đề subtask nhóm được xử lý bằng phiên bản và xác nhận xóa trên dòng ([BR-GRP-21, BR-GRP-22](group-feature/business-rules.md)).
- AI dùng một nguồn mỗi lượt, tệp PDF/DOCX có văn bản tối đa 20 MiB; backend trích xuất, chuẩn hóa và lọc email/ID theo mẫu trước khi gọi LLM. Không bổ sung danh sách thành viên hoặc tự gợi ý người được giao. Bộ lọc có giới hạn nhận diện, không bảo đảm loại bỏ mọi thông tin cá nhân hay chống mọi prompt injection.
- Deadline tương đối của AI được backend tính từ ngày họp theo UTC+7; nếu thiếu căn cứ thì để trống. AI phải trả cấu trúc cố định, backend loại mục không hợp lệ; Host chỉnh sửa và chỉ lưu khi Confirm thành công. Confirm rỗng bị từ chối.
- AI có token bucket tối đa 3 lượt theo Host (hồi 1 lượt/20 giây) và tối đa 3 lượt/ngày/nhóm (UTC+7); xác nhận không trừ lượt. Giới hạn nghiệp vụ về độ dài văn bản và số task chưa chốt ([OQ-AI-08](ai-feature/open-questions.md)).
- Theme được lưu tại localStorage theo tài khoản và trình duyệt, không đồng bộ qua backend/database. Help & Docs sử dụng nội dung hướng dẫn tích hợp trong frontend.

## Success Metrics (mục tiêu kiểm chứng, không phải kết quả đã đạt)

- Mọi acceptance criteria thuộc phạm vi V1 có bằng chứng kiểm chứng phù hợp; phân biệt test tự động, test thủ công và phần chưa kiểm chứng.
- Hành động ngoài quyền của Worker bị từ chối; người ngoài nhóm không truy cập được dữ liệu nhóm.
- Không gọi LLM đối với đầu vào bị từ chối trước bước gọi provider. Đóng bản nháp không tạo task; Confirm thành công tạo toàn bộ task/subtask hoặc rollback toàn bộ khi giao dịch lỗi.
- Deadline AI tương đối được tính từ ngày họp hoặc để trống; Calendar và Group Tasks phản ánh thay đổi task được giao.
- Thời gian trả nháp dưới 10 giây là mục tiêu demo đề xuất, phụ thuộc nhà cung cấp và chưa phải SLA đã đo xác nhận.

## Future Development — ngoài phạm vi V1

Các mục sau là backlog đã được đề xuất trước đây, không được mô tả như chức năng có sẵn hoặc tính vào nghiệm thu V1. Giữ mã UC/US/AC/BR cũ để truy vết lịch sử yêu cầu.

| Backlog | Tham chiếu |
|---|---|
| Task định kỳ | [UC-013](personal-feature/use-cases.md#uc-013-sử-dụng-task-định-kỳ), [OQ-PER-02](personal-feature/open-questions.md) |
| Nhắc việc qua email và lịch sử nhắc việc | [UC-024](group-feature/use-cases.md#uc-024-nhắc-việc-qua-email) |
| Worker rời nhóm | [UC-025](group-feature/use-cases.md#uc-025-rời-nhóm) |
| Host xem trạng thái lời mời đi và thu hồi lời mời | [UC-015](group-feature/use-cases.md#uc-015-mời-thành-viên-vào-nhóm), [OQ-GRP-07](group-feature/open-questions.md) |

Các câu hỏi chưa chốt về các UC đã liệt kê được ghi trong Open Questions riêng của từng feature. Không có cam kết phiên bản hay ngày thực hiện cho backlog.

## Out of Scope

Xem các tài liệu [Auth](auth-feature/out-of-scope.md), [Personal](personal-feature/out-of-scope.md), [Group](group-feature/out-of-scope.md), [AI](ai-feature/out-of-scope.md) và [Workspace](workspace-feature/out-of-scope.md). Việc loại một mục khỏi V1 không đồng nghĩa loại bỏ khỏi mọi phiên bản tương lai.
