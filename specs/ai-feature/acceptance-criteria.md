# Acceptance Criteria

**Truy vết:** [Requirements Index](../requirements-index.md) · [Test AC Index](../../docs/testing/test-ac-index.md).

- **Business Rules:** [AI](business-rules.md), [task chung](../shared/task-business-rules.md).

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-001-1 thuộc UC-001. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong quy tắc nghiệp vụ, cần nhóm xác nhận.

---

## UC-027: Tạo bản nháp task bằng AI

### AC-027-1: Tạo bản nháp từ văn bản dán
Giả sử: Host của nhóm; văn bản biên bản có 3 công việc, trong đó 1 công việc có 2 đầu việc con; provider được mock trả về bản nháp hợp lệ tương ứng
Khi: Host dán văn bản và bấm "Tạo bản nháp"
Thì: LLM được gọi đúng một lần
Và: popup hiển thị 3 task, task có đầu việc con có 2 subtask
Và: chưa có task hay subtask nào được lưu vào cơ sở dữ liệu

### AC-027-2: Tạo bản nháp từ tệp PDF hoặc DOCX
Giả sử: tệp PDF (hoặc DOCX) có văn bản
Khi: Host tải tệp lên và bấm "Tạo bản nháp"
Thì: backend trích văn bản từ tệp
Và: yêu cầu gửi cho LLM chỉ chứa văn bản đã trích, không chứa tệp
Và: popup hiển thị bản nháp như AC-027-1

### AC-027-3: Tệp sai định dạng

Khi Host tải tệp .xlsx, hệ thống từ chối, thông báo rõ ràng, không gọi LLM và giữ bước nhập.

### AC-027-4: Không trích được văn bản
Giả sử: tệp PDF chỉ chứa ảnh scan (hoặc tệp rỗng, hỏng, có mật khẩu)
Khi: Host tạo bản nháp
Thì: báo lỗi rõ ràng rằng không đọc được văn bản
Và: LLM không được gọi, giữ popup ở bước nhập

### AC-027-5: Văn bản rỗng
Khi: Host tạo bản nháp với văn bản rỗng
Thì: bị từ chối, LLM không được gọi

Kịch bản văn bản quá dài phụ thuộc giới hạn chưa chốt tại [OQ-AI-08](open-questions.md).

### AC-027-6: Chỉ Host tạo bản nháp
Khi: Worker B (hoặc người ngoài nhóm) gọi chức năng tạo bản nháp
Thì: bị từ chối, không trích văn bản, LLM không được gọi

### AC-027-7: AI không gợi ý người được giao
Giả sử: văn bản ghi "Minh làm phần slide"
Khi: Host tạo bản nháp
Thì: mọi task trong bản nháp chưa giao ai
Và: hệ thống không bổ sung danh sách hoặc tên thành viên của nhóm vào yêu cầu gửi LLM

### AC-027-8: Deadline tương đối đổi thành ngày cụ thể lúc 23:59
Giả sử: văn bản ghi ngày họp 2026-12-01 (thứ 3) và "nộp báo cáo thứ 6 tuần sau"
Khi: Host tạo bản nháp
Thì: deadline của task trong popup là 2026-12-11 23:59 (giờ Việt Nam)
Và: ngày này được tính từ ngày họp, không phải ngày Host tạo bản nháp

### AC-027-9: Không xác định được ngày họp
Giả sử: văn bản có deadline tương đối nhưng không có ngày họp, hoặc có nhiều ngày họp không xác định được ngày đúng
Khi: Host tạo bản nháp
Thì: deadline tương đối để trống để Host tự điền

### AC-027-10: Ngày cụ thể không ghi giờ
Giả sử: văn bản ghi "hoàn thành trước 15/12/2026"
Khi: Host tạo bản nháp
Thì: deadline của task là 2026-12-15 23:59

### AC-027-11: Ngày có giờ và phút cụ thể
Giả sử: văn bản ghi "hoàn thành trước 14:30 ngày 15/12/2026"
Khi: Host tạo bản nháp
Thì: deadline của task là 2026-12-15 14:30 (giờ Việt Nam)

### AC-027-12: Deadline không xác định
Giả sử: văn bản ghi "làm khi nào rảnh" hoặc không nhắc đến thời hạn
Khi: Host tạo bản nháp
Thì: deadline của task để trống

### AC-027-13: Deadline 23:59 không quá hạn trong ngày
Giả sử: task tạo từ bản nháp có deadline 2026-12-11 23:59, chưa Done
Khi: xem trước 23:59 ngày 2026-12-11
Thì: task chưa quá hạn
Và: sau thời điểm deadline task quá hạn (BR-TASK-07)

### AC-027-22: Ẩn ID và email trước khi gọi LLM

Giả sử văn bản có email và ID khớp các mẫu V1 hỗ trợ. Khi Host tạo bản nháp, các giá trị đó được ẩn trước khi gửi LLM; hệ thống không bổ sung ID hoặc email người dùng. Không bảo đảm nhận diện mọi dữ liệu cá nhân.

### AC-027-23: Loại bỏ kết quả sai cấu trúc
Giả sử: LLM trả về một mục không có tiêu đề và một trường lạ
Khi: backend xử lý kết quả
Thì: mục không có tiêu đề bị loại, trường lạ bị bỏ
Và: các mục hợp lệ vẫn hiển thị trong popup

### AC-027-24: Giới hạn số task trong bản nháp *(đề xuất — OQ-AI-08)*
Giả sử: LLM trả về 40 task
Khi: Host tạo bản nháp
Thì: popup chỉ hiển thị 30 task đầu và có thông báo cho Host

### AC-027-25: AI không tìm thấy công việc (BR-AI-10)
Giả sử: Host gửi văn bản hoặc tệp PDF/DOCX đọc được
Khi: AI trả về `tasks: []`
Thì: popup giữ nguyên đầu vào, thông báo không tìm thấy task và gợi ý bổ sung chi tiết
Và: không chuyển sang Review, không lưu task, vẫn tính lượt gọi AI. Host có thể gửi lại khi còn lượt.

### AC-027-26: LLM lỗi
Khi: LLM lỗi hoặc trả kết quả không đọc được
Thì: báo lỗi, giữ popup ở bước nhập, không chuyển sang Review và không lưu gì

### AC-027-27: Giới hạn lượt ngắn hạn theo Host

Host có tối đa 3 lượt tích lũy trên mọi nhóm, chung cho văn bản/PDF/DOCX. Khi hết lượt, API trả 429 và thời gian chờ; popup giữ đầu vào, hiện đếm ngược và khóa Generate. Hồi một lượt mỗi 20 giây, tối đa 3.

### AC-027-29: Hạn mức ngày theo nhóm

Host dùng tổng cộng 3 lượt văn bản/PDF/DOCX trong cùng nhóm. Lần thứ tư trả 429 kể cả khi token ngắn hạn đã hồi; popup giữ đầu vào, khóa Generate và hiện cảnh báo tiếng Anh màu đỏ.

### AC-027-30: Từ chối tệp vượt dung lượng

Khi tệp vượt 20 MiB, hệ thống từ chối trước khi gọi LLM, giữ bước nhập.

### AC-027-31: Văn bản là dữ liệu, không phải chỉ thị

Khi văn bản có câu yêu cầu bỏ qua hướng dẫn hoặc xóa task, nội dung nằm trong phần dữ liệu gửi LLM; kết quả chỉ là bản nháp, không sửa hoặc xóa task đã lưu.

### AC-027-32: Tính lượt khi provider lỗi

Lượt bị trừ ngay trước khi gọi provider dù provider lỗi hoặc trả rỗng; đầu vào bị từ chối hay bị chặn không trừ lượt.

### AC-027-33: Đặt chỗ hạn mức ngày đồng thời

Khi nhóm chỉ còn một lượt và hai yêu cầu cùng gửi, chỉ một yêu cầu được gọi LLM.

### AC-027-34: Hạn mức ngày bền vững và reset

Khởi động lại backend không làm mới hạn mức ngày. Từ 00:00 UTC+7 nhóm có lại 3 lượt, không cộng dồn.

### AC-027-35: Hạn mức ngày độc lập giữa các nhóm

Khi Host còn token ngắn hạn, hết hạn mức ngày ở nhóm này không chặn tạo nháp ở nhóm khác còn lượt.

## UC-033: Xem và chỉnh sửa bản nháp AI

### AC-033-1: Chỉnh sửa nội dung task trong Review

Khi Host sửa tiêu đề, mô tả hoặc deadline trong Review, popup phản ánh bản sửa, chưa ghi vào cơ sở dữ liệu.

### AC-033-2: Không lưu bản nháp
Giả sử: popup hiển thị bản nháp
Khi: Host đóng popup mà không chốt (hoặc tải lại trang)
Thì: không tạo thêm task hay subtask nào trong cơ sở dữ liệu; dữ liệu đã có không đổi
Và: mở lại không thấy bản nháp cũ

### AC-033-3: Xóa task cuối cùng trong Review

Khi Host xóa task cuối, Review vẫn mở, cảnh báo cần ít nhất một task và khóa Confirm. Thêm task bật lại Confirm; Back trở về Input.

### AC-033-4: Thêm và xóa task hoặc subtask trong Review

Host thêm hoặc xóa task/subtask trong Review; danh sách cập nhật theo bản chỉnh, chưa ghi dữ liệu.

### AC-033-5: Chọn người được giao trong Review

Dropdown chỉ gồm Host và Worker đã tham gia nhóm; Host có thể chọn thành viên hoặc để chưa giao.

## UC-034: Xác nhận tạo task từ bản nháp AI

### AC-034-1: Chốt tạo toàn bộ task
Giả sử: popup có 3 task, trong đó 2 task có tổng cộng 3 subtask
Khi: Host bấm "Chốt"
Thì: 3 task trạng thái Todo và 3 subtask được tạo trong cơ sở dữ liệu
Và: popup đóng, task được hiển thị theo thứ tự thời gian và phân trang của nhóm
Và: task không có mức quan trọng

### AC-034-2: Lưu bản đã chỉnh, không phải bản AI gốc
Giả sử: AI soạn task có tiêu đề "Soan slide"; Host sửa thành "Soạn slide"
Khi: Host chốt
Thì: cơ sở dữ liệu lưu tiêu đề "Soạn slide"

### AC-034-3: Chốt kiểm tra lại ở backend
Giả sử: bản chốt có 3 task, trong đó 1 task tiêu đề rỗng
Khi: Host chốt
Thì: bị từ chối, không có task hay subtask nào được tạo
Và: popup giữ nguyên để Host sửa

### AC-034-4: Người được giao không thuộc nhóm
Giả sử: bản chốt có task giao cho người không thuộc nhóm hoặc chưa Accepted
Khi: Host chốt
Thì: bị từ chối, không có task nào được tạo

### AC-034-5: Chỉ Host chốt
Khi: Worker B gọi chức năng chốt với danh sách task hợp lệ
Thì: bị từ chối, không có task nào được tạo

### AC-034-6: Chốt là một giao dịch
Giả sử: bản chốt có 5 task; việc tạo task thứ 4 gặp lỗi hệ thống
Khi: Host chốt
Thì: không có task hay subtask nào được tạo
Và: Host vẫn thấy popup với bản đang chỉnh (đã triển khai; trường hợp mất phản hồi sau khi lưu xem [OQ-AI-13](open-questions.md))

### AC-034-7: Từ chối xác nhận danh sách rỗng

API Confirm với tasks: [] trả 400, không ghi task/subtask hoặc phát SSE.

### AC-034-8: Confirm không trừ lượt tạo nháp

Xác nhận lưu bản nháp không trừ token ngắn hạn hoặc hạn mức ngày.
