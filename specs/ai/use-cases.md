# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` cùng thư mục (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task, nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái, bình luận và tóm tắt AI trên mọi task của nhóm.

## UC-009: Tóm tắt trao đổi trên task
**Liên quan:** US-25, US-26 · BR-AI-01 đến BR-AI-05, BR-AI-08

**Actor:** Host, Worker (mọi task nhóm, vì task của người này có thể ảnh hưởng người khác)
**Trigger:** Bấm "Tóm tắt trao đổi" ở chi tiết task

**Main Flow**
1. Người dùng bấm "Tóm tắt trao đổi".
2. Hệ thống kiểm tra người dùng là thành viên của nhóm (BR-AI-01).
3. Hệ thống kiểm tra task có ít nhất 2 bình luận.
4. Hệ thống lấy tối đa 100 bình luận mới nhất và gửi cho LLM như dữ liệu (không có ID, email).
5. LLM trả về tổng quan ngắn, các điểm đã thống nhất, các điểm còn vướng.
6. Hệ thống lưu bản tóm tắt (thay bản cũ nếu có) kèm thời điểm tạo.
7. Hệ thống hiển thị bản tóm tắt; mọi thành viên nhóm đều xem được bản đã lưu.

**Alternative Flows**
- 3a. Đã có bản tóm tắt và chưa có bình luận mới kể từ lúc tạo: hiển thị bản cũ kèm thông báo "chưa có bình luận mới kể từ lúc ...", không gọi LLM.

**Exceptions**
- E1. Ít hơn 2 bình luận: từ chối, không gọi LLM.
- E2. Người ngoài nhóm tóm tắt: từ chối, không gọi LLM.
- E3. LLM lỗi hoặc trả kết quả không đọc được: báo lỗi, giữ nguyên bản tóm tắt cũ *(đề xuất)*.

---

## UC-010: Lập báo cáo tiến độ nhóm
**Liên quan:** US-27 đến US-31 · BR-AI-01, BR-AI-02, BR-AI-06, BR-AI-08, BR-AI-11

**Actor:** Host
**Trigger:** Bấm "Báo cáo tiến độ" ở trang nhóm

**Main Flow**
1. Host bấm "Báo cáo tiến độ".
2. Hệ thống kiểm tra người dùng là Host.
3. Hệ thống tính số liệu: task theo trạng thái, task quá hạn, task đang mở (Todo và In progress), task đến hạn trong 7 ngày tới, số việc đang mở của từng thành viên, task chưa giao.
4. Hệ thống so ảnh chụp task hiện tại với báo cáo gần nhất và tính phần so sánh **chỉ về tiến độ task**: việc mới hoàn thành, mới bắt đầu, mở lại, mới thêm, bị xóa, đổi deadline, mới quá hạn, vẫn quá hạn, số việc còn lại. Không so sánh thông tin thành viên (người mới, người cũ, đổi người được giao).
5. Hệ thống gửi cho LLM: số liệu, phần thay đổi, và danh sách task đang mở kèm **tên hiển thị của người đảm nhận** (hoặc "chưa giao"). Không gửi ID, email. Tên và tiêu đề là dữ liệu, không phải chỉ thị (BR-AI-08).
6. LLM viết nhận xét: tổng quan, điểm đáng chú ý, rủi ro, gợi ý vài việc nên làm trước (nêu tên người đảm nhận) dựa trên deadline và trạng thái. **Mỗi nhận định, rủi ro và gợi ý kèm lời giải thích ngắn** nêu căn cứ (ví dụ: "vì quá hạn 3 ngày và vẫn Todo").
7. Hệ thống lưu báo cáo mới (nhận xét, số liệu, thời điểm, ảnh chụp task); giữ tối đa 2 báo cáo gần nhất và xóa báo cáo cũ nhất.
8. Hệ thống hiển thị số liệu do hệ thống tính ngay cạnh nhận xét của AI.

**Alternative Flows**
- 4a. Không có gì thay đổi về tiến độ task (tập task, trạng thái, deadline, trạng thái quá hạn) so với ảnh chụp: hiển thị báo cáo cũ kèm thông báo "chưa có thay đổi kể từ lúc ...", không gọi LLM, không lưu báo cáo mới.
- 4b. Đây là báo cáo đầu tiên của nhóm: không có phần so sánh.

**Exceptions**
- E1. Người không phải Host: từ chối, không gọi LLM, không thấy báo cáo.
- E2. LLM lỗi hoặc trả kết quả không đọc được: báo lỗi, không lưu báo cáo mới *(đề xuất)*.

---
