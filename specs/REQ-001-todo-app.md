# REQ-001: To-do App tích hợp AI

> Specs mô tả cả chức năng hiện tại và dự kiến. Comment/chat lưu trữ, nhắc việc, báo cáo AI, rời nhóm và thu hồi lời mời chưa có API; giao diện chat hiện có chưa kết nối backend. Xem tài liệu API trong thư mục docs để biết các endpoint đã triển khai.

- **Trạng thái:** draft
- **Luật chi tiết:** `business-rules.md` (các mã BR-xxx)
- **Tài liệu liên quan:** [auth](auth/use-cases.md), [task](task/use-cases.md), [group](group/use-cases.md), [AI](ai/use-cases.md), [entity-model.md](entity-model.md)

## Goal
Giúp cá nhân và nhóm nhỏ quản lý công việc trong một ứng dụng web có hai chế độ: Personal Mode (task riêng) và Group Mode (Host giao việc, cả nhóm cùng theo dõi và trao đổi trên một màn hình chung). Ở Group Mode, AI giúp Host tạo nhanh nhiều task từ biên bản họp hoặc văn bản phân việc (dán trực tiếp hoặc tải tệp PDF, DOCX), và lập báo cáo tiến độ nhóm. AI chỉ đọc dữ liệu và viết văn bản, không sửa dữ liệu: bản nháp task chỉ được lưu vào cơ sở dữ liệu khi Host chỉnh sửa xong và bấm chốt.

## Vai trò
| Vai trò | Mô tả |
|---|---|
| Người dùng cá nhân | Dùng Personal Mode, quản lý task riêng |
| Host | Người tạo nhóm. Mỗi nhóm có đúng một Host. Là người duy nhất được thêm, sửa, xóa, giao task, nhắc việc và lập báo cáo tiến độ. Là người duy nhất dùng AI (tạo task từ văn bản, báo cáo tiến độ). Cũng có thể đổi trạng thái và bình luận như Worker |
| Worker | Thành viên của nhóm không phải Host. Xem toàn bộ task, đổi trạng thái, quản lý subtask và bình luận trên **bất kỳ** task nào, không phụ thuộc task có được giao cho mình hay không |
| Người được giao | Không phải một vai trò quyền hạn, chỉ là thuộc tính của task: thành viên (Host hoặc Worker) chịu trách nhiệm chính cho task đó |
| Hệ thống | Gửi email, gọi LLM |

**Phân quyền trong nhóm (tóm tắt):** Host được thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên được đổi trạng thái task, quản lý subtask và bình luận; cùng thấy danh sách task và bộ lọc.

## Success Metrics (đề xuất)
- 100% Acceptance Criteria của phạm vi hiện tại có ít nhất một test tự động.
- Mọi hành động ngoài quyền của Worker (thêm, sửa, xóa task, giao việc, nhắc việc, xem báo cáo, tạo bản nháp và chốt task từ văn bản) đều bị từ chối trong test.
- 100% số liệu trong báo cáo tiến độ khớp với truy vấn trực tiếp trên dữ liệu (LLM không tính số liệu).
- Bấm lập báo cáo khi chưa có gì mới thì không gọi LLM (0 lần gọi, kiểm tra bằng test).
- Tệp không trích được văn bản, văn bản rỗng hoặc vượt giới hạn thì không gọi LLM (0 lần gọi, kiểm tra bằng test).
- Bản nháp task không được lưu vào cơ sở dữ liệu cho đến khi Host chốt; đóng popup mà không chốt thì 0 task được tạo (kiểm tra bằng test).
- Chốt bản nháp là một giao dịch: tạo đủ toàn bộ task và subtask, hoặc không tạo gì.
- Deadline tương đối trong văn bản (ví dụ "thứ 6 tuần sau") được backend đổi đúng thành ngày cụ thể lúc 23:59 (LLM không tính ngày).
- Host nhận được bản nháp task hoặc báo cáo trong thời gian chấp nhận được khi demo (đề xuất dưới 10 giây).

## In Scope (phạm vi hiện tại)
- **Tài khoản:** đăng nhập và đăng xuất bằng Google, phiên 7 ngày. Người chưa có username phải chọn username duy nhất trước khi sử dụng; username có thể đổi trong Profile sau khi kiểm tra duy nhất.
- **Task (cả hai chế độ):** tiêu đề, mô tả, deadline (ngày, giờ và phút), trạng thái, subtask, sắp xếp tự động. Task cá nhân Done ở phần riêng; task nhóm giữ vị trí theo deadline dù trạng thái thay đổi. Bộ lọc thành viên và trạng thái chỉ có ở danh sách nhóm.
- **Personal Mode:** mức quan trọng (Bình thường, Quan trọng), hai cách xem (theo mức quan trọng, theo thời gian) và lựa chọn được nhớ theo tài khoản. Không có lọc và tìm kiếm (hai cách xem đã đủ để sắp xếp). Không có AI.
- **Group Mode:**
  - Tạo nhóm, mời bằng username và gửi lời mời qua email bằng Resend (không lộ email cho Host), trả lời lời mời trong hạn 6 ngày, giao việc, nhắc việc qua email.
  - **Màn hình nhóm dùng chung:** Host và Worker nhìn cùng một màn hình gồm danh sách toàn bộ task của nhóm và cửa sổ chat (bình luận) của task đang chọn. Danh sách luôn theo thời gian, task nhóm không có mức quan trọng.
  - **Bộ lọc dùng chung:** mọi thành viên lọc theo người được giao và trạng thái; kết quả được phân trang.
  - **Quyền:** chỉ Host thêm, sửa, xóa, giao task. Mọi thành viên đổi trạng thái task, quản lý subtask và bình luận trên mọi task.
  - **Xóa task nhóm:** xóa toàn bộ dữ liệu gắn với task (subtask, bình luận, lịch sử nhắc việc).
- **AI (Group Mode, chỉ Host):**
  - **Tạo task từ văn bản:**
    - Đầu vào: văn bản dán trực tiếp, hoặc một tệp PDF hoặc DOCX có chứa văn bản. Backend trích văn bản từ tệp; LLM không đọc tệp.
    - AI trả về bản nháp gồm danh sách task, mỗi task có tiêu đề, mô tả, deadline (nếu có) và subtask. AI **không** gợi ý người được giao.
    - Deadline tương đối (ví dụ "thứ 6 tuần sau") do backend đổi thành ngày cụ thể theo ngày hôm nay, giữ giờ và phút nếu văn bản có ghi, hoặc mặc định **23:59** nếu chỉ có ngày. Không xác định được thì để trống.
    - Frontend mở popup chỉnh sửa chứa các task và subtask. Host sửa, thêm, xóa tùy ý, và có thể chọn người được giao từ danh sách thành viên.
    - Bản nháp **không lưu vào cơ sở dữ liệu**, đóng popup là mất. Chỉ khi Host bấm chốt, backend kiểm tra lại rồi tạo toàn bộ task và subtask trong một giao dịch; task hiện đầy đủ trên màn hình nhóm.
  - **Báo cáo tiến độ nhóm:** phần so với báo cáo trước chỉ so sánh **tiến độ task** (hoàn thành, bắt đầu, mở lại, thêm, xóa, đổi deadline, quá hạn), không có thông tin về thành viên. Nhận xét của AI kèm lời giải thích ngắn cho từng suy luận. Phần gợi ý việc nên làm trước nêu tên người đảm nhận.

## Out of Scope
- Đăng ký bằng email và mật khẩu, quên mật khẩu (BR-AUTH-DEF-01).
- Đăng nhập nhanh nhiều tài khoản trên một thiết bị, quản lý thông tin tài khoản cơ bản.
- Công việc định kỳ (BR-PER-02, BR-PER-03).
- Thêm task nhóm vào danh sách cá nhân (BR-PER-01).
- Quản lý tài liệu đính kèm (BR-DOC-DEF-01).
- Báo cáo theo khoảng thời gian cố định (BR-AI-DEF-01), AI soạn email nhắc việc (BR-AI-DEF-02), lưu nhiều hơn 2 báo cáo (BR-AI-DEF-03).
- Giới hạn số lượt dùng AI mỗi ngày.
- Nhiều Host trong một nhóm.
- Bình luận trả lời lồng nhau, sửa lịch sử bình luận, thông báo thời gian thực.
- Mức quan trọng cho task nhóm.
- Nhận dạng chữ trong ảnh (OCR) cho PDF dạng ảnh scan, tệp .doc cũ, tải nhiều tệp cùng lúc (BR-AI-DEF-05).
- AI gợi ý người được giao khi tạo task từ văn bản (BR-AI-DEF-06).
- Lưu bản nháp để mở lại sau khi đóng popup (BR-AI-DEF-07).
- Tạo task từ văn bản ở Personal Mode (BR-AI-DEF-09).
- Lọc và tìm kiếm trong danh sách cá nhân.

## Ràng buộc
- LLM không nhận ID hay email. Văn bản người dùng dán, nội dung tệp, tiêu đề, mô tả và tên hiển thị được gửi như dữ liệu, không phải chỉ thị (BR-AI-08). Tên hiển thị của người đảm nhận chỉ được gửi ở báo cáo tiến độ để AI gợi ý việc nên ưu tiên; ở tính năng tạo task từ văn bản, LLM không nhận tên thành viên nào.
- Tạo task từ văn bản: LLM bắt buộc trả kết quả theo cấu trúc cố định, backend loại bỏ mọi mục không đúng cấu trúc. Backend trích văn bản từ tệp và đổi deadline tương đối ra ngày cụ thể; LLM không tính ngày (BR-AI-03, BR-AI-05).
- Giới hạn (đề xuất): tệp tối đa 5 MB, văn bản tối đa khoảng 5.000 từ, một bản nháp tối đa 30 task.
- Mọi số liệu trong báo cáo, kể cả phần so với lần trước, do backend tính (BR-AI-06).
- Người dùng được nhận diện bằng `google_id` (BR-AUTH-01).
