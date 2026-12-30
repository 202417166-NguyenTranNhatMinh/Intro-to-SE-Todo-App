# Trạng thái chức năng

Các mục dưới đây đã có luồng chính trong ứng dụng. Danh sách không khẳng định mọi trường hợp trong acceptance criteria đã được kiểm thử đầy đủ.

- **[Auth](auth-feature/use-cases.md):** Khôi phục mật khẩu qua email (UC-029), đăng ký và xác minh email, đăng nhập bằng email và mật khẩu, đăng nhập bằng Google, đăng xuất; chọn và đổi username.
- **[Personal](personal-feature/use-cases.md):** Tạo, sửa, xóa và đổi trạng thái task cá nhân; quản lý subtask và xem task có deadline trên Calendar.
- **[Group](group-feature/use-cases.md):** Tạo nhóm, mời thành viên qua email, chấp nhận hoặc từ chối lời mời; quản lý task, subtask và bình luận theo quyền trong nhóm.

- **[AI](ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai):** Tạo bản nháp task từ văn bản hoặc tệp để Host chỉnh sửa và chốt. Giới hạn văn bản, số task và phạm vi che thông tin bổ sung còn chờ chốt trong [Open Questions](ai-feature/open-questions.md).

Group Tasks tổng hợp task được giao theo deadline, lọc theo ngày và phân trang. Calendar hiển thị các task được giao có deadline. Cả hai đồng bộ thay đổi giao việc và deadline theo BR-GRP-20.

Thay đổi task, subtask và bình luận được đồng bộ trực tiếp cho thành viên đang mở nhóm.

## Phạm vi triển khai và phần còn mở

- [UC-015](group-feature/use-cases.md#uc-015-mời-thành-viên-vào-nhóm) đã hỗ trợ gửi và đếm lời mời đến còn hiệu lực. Đây là luồng khác với quản lý lời mời đi của Host.
- [UC-022](group-feature/use-cases.md#uc-022-quản-lý-subtask-nhóm) đã xử lý xung đột tiêu đề khi lưu và xác nhận xóa trên dòng. Đổi trạng thái độc lập với phiên bản tiêu đề.
- [UC-027](ai-feature/use-cases.md) đã xử lý kết quả rỗng, nháp bị xóa hết, hạn mức Host và hạn mức ngày theo nhóm. Xem [BR-AI-09 đến BR-AI-12](ai-feature/business-rules.md).
- [Settings](../docs/api/settings.md) đã hỗ trợ Light và Dark theo tài khoản trên trình duyệt. Không có API lưu theme.

## Planned — thuộc v1, chưa triển khai

- **Personal:** [Task định kỳ](personal-feature/use-cases.md#uc-013-sử-dụng-task-định-kỳ); quy tắc lặp còn chờ chốt tại [OQ-PER-02](personal-feature/open-questions.md).
- **Group:** [Nhắc việc qua email](group-feature/use-cases.md#uc-024-nhắc-việc-qua-email), [rời nhóm](group-feature/use-cases.md#uc-025-rời-nhóm), [xem trạng thái và thu hồi lời mời](group-feature/use-cases.md#uc-015-mời-thành-viên-vào-nhóm).

Các quyết định chưa chốt nằm trong Open Questions của [Auth](auth-feature/open-questions.md), [Personal](personal-feature/open-questions.md), [Group](group-feature/open-questions.md) và [AI](ai-feature/open-questions.md). Yêu cầu chi tiết và các trường hợp cần kiểm chứng nằm trong từng feature; các cải thiện kỹ thuật được ghi trong tài liệu API tương ứng tại [docs/api](../docs/api/).
