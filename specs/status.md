# Trạng thái chức năng

Các mục dưới đây đã có luồng chính trong ứng dụng. Danh sách không khẳng định mọi trường hợp trong acceptance criteria đã được kiểm thử đầy đủ.

- **[Auth](auth-feature/use-cases.md):** Đăng nhập bằng Google, đăng xuất; chọn và đổi username.
- **[Personal](personal-feature/use-cases.md):** Tạo, sửa, xóa và đổi trạng thái task cá nhân; quản lý subtask và xem task có deadline trên Calendar.
- **[Group](group-feature/use-cases.md):** Tạo nhóm, mời thành viên qua email, chấp nhận hoặc từ chối lời mời; quản lý task, subtask và bình luận theo quyền trong nhóm.

Thay đổi task và bình luận nhóm hiện **chưa tự đồng bộ** sang màn hình của thành viên khác.

## Chưa triển khai

- **[AI](ai-feature/use-cases.md):** Tạo bản nháp task từ văn bản hoặc tệp và chốt tạo task.
- **[Group](group-feature/use-cases.md):** Nhắc việc qua email, rời nhóm, theo dõi và thu hồi lời mời; đồng bộ trực tiếp task, subtask và bình luận giữa các thành viên.

Các quyết định chưa chốt nằm trong Open Questions của [AI](ai-feature/open-questions-and-out-of-scope.md) và [Group](group-feature/open-questions-and-out-of-scope.md). Yêu cầu chi tiết và các trường hợp cần kiểm chứng nằm trong từng feature; các cải thiện kỹ thuật được ghi trong tài liệu API tương ứng tại [docs](../docs/).
