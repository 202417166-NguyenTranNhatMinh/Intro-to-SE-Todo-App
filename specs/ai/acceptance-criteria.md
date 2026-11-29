# Acceptance Criteria

- **Quy ước mã:** `AC-<UC>-<số>`, ví dụ AC-006-3 thuộc UC-006. Mỗi test tự động nên mang tên AC mà nó bảo vệ.
- **Ngày trong ví dụ:** hôm nay là 2026-12-01, giờ Việt Nam (UTC+7).
- **Dấu *(đề xuất)*:** hành vi chưa có trong Business Rules, cần nhóm xác nhận.
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task, nhắc việc, lập báo cáo. Mọi thành viên (Host, Worker) xem, lọc, đổi trạng thái, bình luận, tóm tắt AI trên mọi task nhóm.

---

## UC-009: Tóm tắt trao đổi trên task

### AC-009-1: Tóm tắt lần đầu
Given: task có 5 bình luận, chưa có bản tóm tắt
When: Worker B (không phải người được giao) bấm "Tóm tắt trao đổi"
Then: LLM được gọi đúng một lần
And: bản tóm tắt có tổng quan ngắn, các điểm đã thống nhất, các điểm còn vướng
And: bản tóm tắt được lưu kèm thời điểm tạo

### AC-009-2: Ít hơn 2 bình luận
Given: task có 1 bình luận
When: bấm tóm tắt
Then: bị từ chối, LLM không được gọi

### AC-009-3: Giới hạn 100 bình luận
Given: task có 150 bình luận
When: tóm tắt
Then: chỉ 100 bình luận mới nhất được gửi cho LLM

### AC-009-4: Chưa có bình luận mới
Given: bản tóm tắt tạo lúc T, chưa có bình luận mới sau T
When: Host hoặc Worker bấm tóm tắt
Then: hiển thị bản cũ kèm thông báo "chưa có bình luận mới kể từ lúc T"
And: LLM không được gọi

### AC-009-5: Có bình luận mới
Given: bản tóm tắt tạo lúc T, có bình luận mới sau T
When: bấm tóm tắt
Then: tạo bản mới thay bản cũ

### AC-009-6: Worker tóm tắt task giao cho người khác
Given: task T giao cho người khác, có ít nhất 2 bình luận
When: Worker B bấm tóm tắt T
Then: tóm tắt thành công như với task của chính B

### AC-009-7: Không gửi ID và email
Given: bình luận do người dùng có email x và ID y gửi
When: tóm tắt
Then: yêu cầu gửi cho LLM không chứa ID hay email nào
And: nội dung bình luận nằm trong phần dữ liệu, không nằm trong phần chỉ thị

### AC-009-8: Mọi thành viên xem được bản đã lưu
Given: task có bản tóm tắt
When: Host và một Worker bất kỳ mở task
Then: cả hai đều xem được bản tóm tắt

### AC-009-9: LLM lỗi *(đề xuất)*
Given: task đã có bản tóm tắt cũ
When: LLM lỗi hoặc trả kết quả không đọc được
Then: báo lỗi và bản tóm tắt cũ không đổi

### AC-009-10: Người ngoài nhóm
When: người không thuộc nhóm bấm tóm tắt
Then: bị từ chối, LLM không được gọi

---

## UC-010: Lập báo cáo tiến độ nhóm

### AC-010-1: Chỉ Host
When: Worker yêu cầu báo cáo tiến độ
Then: bị từ chối, LLM không được gọi, không thấy báo cáo nào

### AC-010-2: Số liệu do hệ thống tính
Given: nhóm có 3 Todo, 2 In progress, 4 Done; 2 task quá hạn; 1 task chưa giao
When: Host tạo báo cáo
Then: số liệu hiển thị khớp: 3 Todo, 2 In progress, 4 Done, 5 đang mở, 2 quá hạn, 1 chưa giao
And: các số này do hệ thống tính, không lấy từ kết quả của LLM

### AC-010-3: Việc đang mở của từng thành viên
Given: thành viên B có 2 task đang mở, Host có 1
When: tạo báo cáo
Then: hiển thị B: 2, Host: 1

### AC-010-4: Đến hạn trong 7 ngày tới
Given: task chưa Done có deadline 2026-12-03 và task chưa Done có deadline 2026-12-20
When: tạo báo cáo
Then: chỉ task có deadline 2026-12-03 được tính là đến hạn trong 7 ngày tới

### AC-010-5: Báo cáo đầu tiên
Given: nhóm chưa có báo cáo nào
When: tạo báo cáo
Then: báo cáo được lưu kèm nhận xét, số liệu, thời điểm và ảnh chụp task
And: không có phần so với lần trước

### AC-010-6: Không có thay đổi
Given: báo cáo gần nhất tạo lúc T, sau đó không có thay đổi nào về tập task, trạng thái, deadline hay trạng thái quá hạn
When: Host bấm báo cáo
Then: hiển thị báo cáo cũ kèm thông báo "chưa có thay đổi kể từ lúc T"
And: LLM không được gọi và không lưu báo cáo mới

### AC-010-7: So sánh với lần trước
Given: báo cáo gần nhất tạo lúc T; sau đó task X từ Todo sang In progress, task Y sang Done, task Z từ Done về In progress, task W được thêm, task V bị xóa, task U đổi deadline, task S mới quá hạn
When: Host bấm báo cáo
Then: phần "so với lần trước" liệt kê đủ: mới bắt đầu (X), mới hoàn thành (Y), mở lại (Z), mới thêm (W), bị xóa (V), đổi deadline (U), mới quá hạn (S)
And: số việc còn lại đúng
And: phần so sánh do hệ thống tính từ ảnh chụp, không do LLM

### AC-010-8: Giữ tối đa 2 báo cáo
Given: nhóm đã có báo cáo R1 và R2
When: tạo báo cáo R3
Then: nhóm lưu R2 và R3, R1 bị xóa

### AC-010-9: Không gửi ID và email
When: tạo báo cáo
Then: yêu cầu gửi cho LLM không chứa ID hay email nào
And: tên hiển thị và tiêu đề nằm trong phần dữ liệu, không nằm trong phần chỉ thị

### AC-010-10: Số liệu hiển thị cạnh nhận xét
When: báo cáo được hiển thị
Then: số liệu do hệ thống tính nằm cạnh phần nhận xét của AI

### AC-010-11: LLM lỗi *(đề xuất)*
When: LLM lỗi hoặc trả kết quả không đọc được
Then: báo lỗi và không lưu báo cáo mới

### AC-010-12: So sánh không xét thành viên
Given: báo cáo gần nhất tạo lúc T; sau đó có thành viên mới vào nhóm, một thành viên rời nhóm và task X đổi người được giao, ngoài ra không có thay đổi tiến độ task
When: Host bấm báo cáo
Then: phần so sánh không có mục nào về thành viên hay người được giao
And: hiển thị báo cáo cũ kèm thông báo "chưa có thay đổi kể từ lúc T", LLM không được gọi
And: ảnh chụp task không lưu người được giao

### AC-010-13: Gợi ý việc nên làm trước nêu tên người đảm nhận
Given: task X (quá hạn, đang Todo, giao cho "Minh") và task Y (chưa giao)
When: Host tạo báo cáo
Then: yêu cầu gửi cho LLM chứa tên hiển thị "Minh" gắn với task X, và task Y được đánh dấu chưa giao
And: phần gợi ý việc nên làm trước nêu tên người đảm nhận của từng task được gợi ý (hoặc ghi chưa giao)

### AC-010-14: Mỗi suy luận kèm lời giải thích ngắn
When: báo cáo được hiển thị
Then: mỗi điểm đáng chú ý, rủi ro và gợi ý của AI kèm lời giải thích ngắn nêu căn cứ từ dữ liệu (deadline, trạng thái, thay đổi so với lần trước)
And: lời giải thích nằm trong phần nhận xét của AI, không thay thế số liệu do hệ thống tính

---
