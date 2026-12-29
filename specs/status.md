# Trạng thái chức năng

Các mục dưới đây đã có luồng chính trong ứng dụng. Danh sách không khẳng định mọi trường hợp trong acceptance criteria đã được kiểm thử đầy đủ.

- **[Auth](auth-feature/use-cases.md):** Khôi phục mật khẩu qua email (UC-029), đăng ký, đăng nhập bằng email và mật khẩu, đăng nhập bằng Google, đăng xuất; chọn và đổi username.
- **[Personal](personal-feature/use-cases.md):** Tạo, sửa, xóa và đổi trạng thái task cá nhân; quản lý subtask và xem task có deadline trên Calendar.
- **[Group](group-feature/use-cases.md):** Tạo nhóm, mời thành viên qua email, chấp nhận hoặc từ chối lời mời; quản lý task, subtask và bình luận theo quyền trong nhóm.

- **[AI](ai-feature/use-cases.md#uc-027-tạo-task-từ-văn-bản-bằng-ai):** Tạo bản nháp task từ văn bản hoặc tệp để Host chỉnh sửa và chốt. Giới hạn đầu vào và xử lý thông tin còn chờ chốt trong [Open Questions](ai-feature/open-questions.md).

Group Tasks tổng hợp task được giao theo deadline, lọc theo ngày và phân trang. Calendar hiển thị các task được giao có deadline.

Thay đổi task, subtask và bình luận được đồng bộ trực tiếp cho thành viên đang mở nhóm.

## Planned — thuộc v1, chưa triển khai

- **Personal:** [Task định kỳ](personal-feature/use-cases.md#uc-013-sử-dụng-task-định-kỳ); quy tắc lặp còn chờ chốt tại [OQ-PER-02](personal-feature/open-questions.md).
- **Group:** [Nhắc việc qua email](group-feature/use-cases.md#uc-024-nhắc-việc-qua-email), [rời nhóm](group-feature/use-cases.md#uc-025-rời-nhóm), [xem trạng thái và thu hồi lời mời](group-feature/use-cases.md#uc-015-mời-thành-viên-vào-nhóm).

Các quyết định chưa chốt nằm trong Open Questions của [Auth](auth-feature/open-questions.md), [Personal](personal-feature/open-questions.md), [Group](group-feature/open-questions.md) và [AI](ai-feature/open-questions.md). Yêu cầu chi tiết và các trường hợp cần kiểm chứng nằm trong từng feature; các cải thiện kỹ thuật được ghi trong tài liệu API tương ứng tại [docs](../docs/).

Group Tasks và Calendar đồng bộ trực tiếp thay đổi giao việc và deadline cho người được giao (BR-GRP-20).
