# REQ-001: Yêu cầu PulseFlow v1

> Specs mô tả PulseFlow v1, gồm chức năng đã triển khai và chức năng Planned sẽ làm trong v1. Xem [trạng thái và quy ước](status.md).

- **Trạng thái:** draft
- **Business Rules:** [auth](auth-feature/business-rules.md), [personal](personal-feature/business-rules.md), [task chung](shared/task-business-rules.md), [group và nhắc việc](group-feature/business-rules.md), [AI](ai-feature/business-rules.md) (các mã BR-xxx).
- **Tài liệu liên quan:** [auth](auth-feature/use-cases.md), [personal](personal-feature/use-cases.md), [group](group-feature/use-cases.md), [AI](ai-feature/use-cases.md), [entity-model.md](entity-model.md)

## Goal
Giúp cá nhân và nhóm nhỏ quản lý công việc trong một ứng dụng web có hai chế độ: Personal Mode (task riêng) và Group Mode (Host giao việc, cả nhóm cùng theo dõi và trao đổi). Ở Group Mode, AI giúp Host tạo nhanh nhiều task từ biên bản họp hoặc văn bản phân việc (dán trực tiếp hoặc tải tệp PDF, DOCX). Bản nháp task chỉ được lưu khi Host chỉnh sửa xong và bấm chốt.

## Roles
| Vai trò | Mô tả |
|---|---|
| Người dùng cá nhân | Dùng Personal Mode, quản lý task riêng |
| Host | Người tạo nhóm. Mỗi nhóm có đúng một Host. Là người duy nhất được thêm, sửa, xóa, giao task, nhắc việc và dùng AI tạo task từ văn bản hoặc tệp. Quyền nhắc việc thuộc UC-024 (Planned). Cũng có thể đổi trạng thái và bình luận như Worker |
| Worker | Thành viên của nhóm không phải Host. Xem toàn bộ task, đổi trạng thái, quản lý subtask và bình luận trên **bất kỳ** task nào, không phụ thuộc task có được giao cho mình hay không |
| Người được giao | Không phải một vai trò quyền hạn, chỉ là thuộc tính của task: thành viên (Host hoặc Worker) chịu trách nhiệm chính cho task đó |
| Hệ thống | Gửi email, gọi LLM |

**Phân quyền trong nhóm (tóm tắt):** Host được thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản, PDF hoặc DOCX bằng AI) và nhắc việc (UC-024, Planned). Mọi thành viên được đổi trạng thái task, quản lý subtask và bình luận; cùng thấy danh sách task và bộ lọc.

## Success Metrics (đề xuất)
- 100% tiêu chí chấp nhận của phạm vi hiện tại có ít nhất một test tự động.
- Mọi hành động ngoài quyền của Worker (thêm, sửa, xóa task, giao việc, nhắc việc, tạo bản nháp từ văn bản hoặc tệp và chốt task) đều bị từ chối trong test.
- Tệp không trích được văn bản, văn bản rỗng hoặc vượt giới hạn thì không gọi LLM (0 lần gọi, kiểm tra bằng test).
- Bản nháp task không được lưu vào cơ sở dữ liệu cho đến khi Host chốt; đóng popup mà không chốt thì 0 task được tạo (kiểm tra bằng test).
- Chốt bản nháp là một giao dịch: tạo đủ toàn bộ task và subtask, hoặc không tạo gì.
- Deadline tương đối trong văn bản được tính từ ngày họp, hoặc để trống nếu không xác định được ngày họp (LLM không tính ngày).
- Host nhận được bản nháp task trong thời gian chấp nhận được khi demo (đề xuất dưới 10 giây).

## In Scope
- **Tài khoản:** đăng ký bằng email và xác minh qua link dùng một lần, đăng nhập bằng mật khẩu hoặc Google, đăng xuất, khôi phục mật khẩu qua email, phiên 7 ngày. Người chưa có username phải chọn username duy nhất trước khi sử dụng; Profile hiển thị thông tin cơ bản và cho phép đổi username sau khi kiểm tra duy nhất.
- **Task (cả hai chế độ):** tiêu đề, mô tả, deadline (ngày, giờ và phút), trạng thái, subtask, sắp xếp tự động. Task cá nhân Done ở phần riêng; task nhóm giữ vị trí theo deadline dù trạng thái thay đổi. Bộ lọc thành viên và trạng thái chỉ có ở danh sách nhóm.
- **Personal Mode:** task cá nhân với mức quan trọng, hai cách xem và Calendar; task định kỳ thuộc v1 nhưng chưa triển khai *(Planned)*. Xem chi tiết tại [Personal Use Cases](personal-feature/use-cases.md) và [OQ-PER-02](personal-feature/open-questions.md). Không có lọc và tìm kiếm task hoặc AI trong v1.
- **Group Mode:**
  - Tạo nhóm, mời bằng username và gửi lời mời qua email bằng Resend (không lộ email cho Host), trả lời lời mời trong hạn 6 ngày, giao việc. Nhắc việc qua email, rời nhóm, xem và thu hồi lời mời thuộc v1 nhưng chưa triển khai *(Planned)*.
  - **Đồng bộ trực tiếp:** thay đổi task, subtask và comment được cập nhật cho các thành viên đang mở nhóm.
  - **Màn hình nhóm dùng chung:** Host và Worker xem danh sách task của nhóm và có thể mở cửa sổ chat của từng task. Khi mở chat, danh sách task không hiển thị đồng thời; người dùng có thể quay lại danh sách. Danh sách luôn theo thời gian, task nhóm không có mức quan trọng.
  - **Bộ lọc dùng chung:** mọi thành viên lọc theo người được giao và trạng thái; kết quả được phân trang.
  - **Task nhóm được giao:** người dùng xem tập trung task được giao từ các nhóm mình tham gia theo deadline, lọc theo khoảng ngày và phân trang. Task có deadline cũng xuất hiện trên Calendar cá nhân. Người dùng điều hướng tới nhóm chứa task; xem [UC-026](group-feature/use-cases.md#uc-026-xem-các-task-nhóm-được-giao).
  - **Quyền:** chỉ Host thêm, sửa, xóa, giao task. Mọi thành viên đổi trạng thái task, quản lý subtask và bình luận trên mọi task.
  - **Xóa task nhóm:** xóa toàn bộ dữ liệu gắn với task (subtask, bình luận, lịch sử nhắc việc khi UC-024 được triển khai).
- **AI (Group Mode, chỉ Host):**
  - **Tạo task từ văn bản:**
    - Đầu vào: văn bản dán trực tiếp, hoặc một tệp PDF hoặc DOCX có chứa văn bản. Backend trích văn bản từ tệp; LLM không đọc tệp.
    - AI trả về bản nháp gồm danh sách task, mỗi task có tiêu đề, mô tả, deadline (nếu có) và subtask. AI **không** gợi ý người được giao.
    - Deadline trong bản nháp tuân theo [BR-AI-05](ai-feature/business-rules.md).
    - Frontend mở popup chỉnh sửa chứa các task và subtask. Host sửa, thêm, xóa tùy ý, và có thể chọn người được giao từ danh sách thành viên.
    - Bản nháp **không lưu vào cơ sở dữ liệu**, đóng popup là mất. Chỉ khi Host bấm chốt, backend kiểm tra lại rồi tạo toàn bộ task và subtask trong một giao dịch; task hiện đầy đủ trên màn hình nhóm.

## Out of Scope

Các mục ngoài phạm vi được quản lý theo feature: [auth](auth-feature/out-of-scope.md), [personal](personal-feature/out-of-scope.md), [group](group-feature/out-of-scope.md) và [AI](ai-feature/out-of-scope.md). Các câu hỏi và rule chưa chốt nằm trong Open Questions của từng feature. Trạng thái các chức năng đã xác định làm sau được theo dõi trong [status.md](status.md).

## Ràng buộc
- LLM không nhận ID hay email; phải ẩn cả ID/email có trong văn bản trước khi gửi. Văn bản sau xử lý và nội dung task được gửi như dữ liệu, không phải chỉ thị (BR-AI-06). Hệ thống không bổ sung tên hoặc danh sách thành viên khi tạo task từ văn bản.
- Tạo task từ văn bản: LLM bắt buộc trả kết quả theo cấu trúc cố định, backend loại bỏ mọi mục không đúng cấu trúc. Backend trích văn bản từ tệp và đổi deadline tương đối ra ngày cụ thể; LLM không tính ngày (BR-AI-03, BR-AI-05).
- Tạo nháp áp dụng đồng thời giới hạn ngắn hạn theo Host và hạn mức ngày theo nhóm. Xem [BR-AI-09 và BR-AI-12](ai-feature/business-rules.md).
- Tệp tối đa 20 MiB. Giới hạn văn bản sau trích xuất và số task trong bản nháp chưa chốt; xem [OQ-AI-08](ai-feature/open-questions.md).
- Tài khoản dùng `users.id` làm định danh nội bộ. Đăng nhập Google nhận diện bằng `google_id`, đăng nhập mật khẩu dùng email chuẩn hóa. Mỗi email chỉ thuộc một tài khoản (BR-AUTH-01).

**BR-AUTH-01:** Mật khẩu mới khi đăng ký hoặc đặt lại dài 6–128 ký tự (đơn vị UTF-16), có ít nhất một chữ hoa và một dấu câu hoặc ký hiệu Unicode (ví dụ !, @, #). Khoảng trắng không tính là ký tự đặc biệt. Đăng nhập vẫn chấp nhận mật khẩu cũ.
