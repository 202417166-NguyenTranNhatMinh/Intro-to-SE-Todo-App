# Use Cases

- **Thuộc:** REQ-001
- **Quy ước:** mục có ghi *(đề xuất)* là hành vi hợp lý nhưng chưa có trong Business Rules, cần nhóm xác nhận. Tiêu chí chấp nhận nằm ở `acceptance-criteria.md` (mã AC-<UC>-<số>).
- **Ngày:** các ví dụ về ngày theo giờ Việt Nam (UTC+7).
- **Phân quyền nhóm:** chỉ Host thêm, sửa, xóa, giao task (kể cả tạo hàng loạt từ văn bản bằng AI), nhắc việc và lập báo cáo. Mọi thành viên (Host và Worker) xem toàn bộ task, lọc, đổi trạng thái và bình luận trên mọi task của nhóm.

| ID | Tên | Actor chính |
|---|---|---|
| UC-001 | Đăng nhập và đăng xuất bằng Google | Người dùng |
| UC-002 | Quản lý task cá nhân | Người dùng |
| UC-003 | Xem danh sách task (lọc và tìm kiếm chỉ ở nhóm) | Người dùng, Host, Worker |
| UC-004 | Tạo nhóm và mời thành viên | Host |
| UC-005 | Trả lời lời mời | Người được mời |
| UC-006 | Tạo, sửa, xóa và giao task nhóm | Host |
| UC-007 | Đổi trạng thái task | Chủ task, Host, Worker |
| UC-008 | Bình luận trên task nhóm | Host, Worker |
| UC-009 | Tạo task từ văn bản bằng AI | Host |
| UC-010 | Lập báo cáo tiến độ nhóm | Host |
| UC-011 | Nhắc việc qua email | Host |
| UC-012 | Rời nhóm | Thành viên |

---

## UC-001: Đăng nhập và đăng xuất bằng Google
**Liên quan:** US-01, US-02 · BR-AUTH-01 đến BR-AUTH-04

**Actor:** Người dùng
**Trigger:** Bấm "Đăng nhập bằng Google" hoặc "Đăng xuất"

**Main Flow (đăng nhập)**
1. Người dùng bấm "Đăng nhập bằng Google".
2. Google xác thực người dùng.
3. Hệ thống kiểm tra email Google đã được xác minh.
4. Hệ thống tìm người dùng theo `google_id`.
5. Hệ thống tạo phiên 7 ngày, lưu trong cookie HttpOnly.
6. Hệ thống chuyển người dùng vào ứng dụng.

**Alternative Flows**
- 4a. Chưa có người dùng với `google_id` này: hệ thống tạo tài khoản mới rồi tiếp tục bước 5.
- Đăng xuất: người dùng bấm "Đăng xuất", hệ thống xóa cookie phiên và chuyển về trang đăng nhập.

**Exceptions**
- E1. Email Google chưa xác minh: từ chối đăng nhập, không tạo tài khoản, không tạo phiên.
- E2. Người dùng hủy ở bước Google: quay về trang đăng nhập.
- E3. Username không hợp lệ hoặc đã có người chọn: thông báo và yêu cầu chọn lại.

**Chọn username bắt buộc**
- Sau khi đăng nhập, tài khoản mới hoặc cũ chưa có username được đưa tới màn hình chọn username trước khi vào ứng dụng.
- Frontend chờ 500 ms sau lần gõ cuối để kiểm tra khả dụng. Khi xác nhận, backend và database kiểm tra lại tính duy nhất.
- Username lưu chữ thường, gồm 3–30 chữ cái ASCII, chữ số hoặc dấu gạch dưới, và có thể đổi trong Profile.
- Sau khi xác nhận thành công, người dùng tiếp tục vào ứng dụng. Người chưa chọn username không được sử dụng các API nghiệp vụ.
- E3. Phiên đã quá 7 ngày: yêu cầu đăng nhập lại.

---

## UC-002: Quản lý task cá nhân
**Liên quan:** US-03 đến US-06 · BR-TASK-01 đến BR-TASK-06

**Actor:** Người dùng (đã đăng nhập)
**Trigger:** Bấm "Thêm task", hoặc chọn sửa, xóa, thêm subtask trên một task

**Main Flow (tạo task)**
1. Người dùng nhập tiêu đề, mô tả, deadline và chọn mức quan trọng (mặc định Bình thường).
2. Người dùng gửi form.
3. Hệ thống kiểm tra tiêu đề không rỗng.
4. Hệ thống tạo task với trạng thái Chưa làm (Todo).
5. Task xuất hiện trong danh sách đúng vị trí theo cách xem hiện tại (UC-003).

**Alternative Flows**
- 2a. Sửa task: người dùng đổi tiêu đề, mô tả, deadline hoặc mức quan trọng, trạng thái done/chưa done; task tự chuyển nhóm và vị trí theo BR-TASK-10 và BR-TASK-11. Đổi từ Done về chưa Done: xem UC-007.
- 2b. Xóa task: hệ thống xóa task và toàn bộ subtask của nó.
- 2c. Thêm subtask: subtask thuộc đúng một task cha và có trạng thái riêng.

**Exceptions**
- E1. Tiêu đề rỗng: từ chối, không tạo task.
- E2. Task không tồn tại hoặc không thuộc người dùng: không cho truy cập.

**Ghi chú:** deadline được phép ở quá khứ, không phải lỗi (BR-TASK-06). Mức quan trọng chỉ có ở task cá nhân (BR-TASK-02).

---

## UC-003: Xem danh sách task (lọc và tìm kiếm chỉ ở nhóm)
**Liên quan:** US-07 đến US-10, US-19, US-21 · BR-TASK-05, BR-TASK-07, BR-TASK-09 đến BR-TASK-12, BR-GRP-05

**Actor:** Người dùng (cá nhân), Host, Worker
**Trigger:** Mở danh sách task

**Main Flow**
1. Hệ thống lấy task trong phạm vi của người dùng: danh sách cá nhân lấy task của họ; danh sách nhóm lấy **toàn bộ task của nhóm**, giống nhau với Host và Worker.
2. Hệ thống sắp xếp theo cách xem: danh sách cá nhân mặc định theo mức quan trọng; danh sách nhóm luôn theo thời gian.
3. Hệ thống hiển thị task chưa hoàn thành trước, task đã hoàn thành ở phần riêng phía sau (gạch ngang).
4. Ngày deadline của task quá hạn hiển thị khác màu.
5. Ở nhóm, màn hình có hai phần dùng chung cho Host và Worker: danh sách task và cửa sổ chat của task đang chọn (UC-008). Host có thêm nút thêm, sửa, xóa, giao, nhắc việc; Worker không có các nút này.

**Alternative Flows**
- 2a. Người dùng cá nhân bấm nút chuyển cách xem: danh sách sắp xếp lại; hệ thống lưu lựa chọn theo tài khoản và dùng lại ở lần mở sau, kể cả thiết bị khác.
- 2b. Ở danh sách nhóm, mọi thành viên (Host, Worker) lọc theo trạng thái, deadline, người được giao (theo tên, gồm cả "chưa giao") và tìm theo từ khóa trong tiêu đề. Danh sách cá nhân không có lọc hay tìm kiếm: người dùng chỉ dùng hai cách xem.
- 3a. Task Done được mở lại (UC-007): task rời phần Done và quay lại phần việc đang làm, đúng vị trí theo cách xem hiện tại (theo thời gian, hoặc theo nhóm mức quan trọng ở danh sách cá nhân).
- 4a. Sang ngày mới: task đến hạn hôm trước trở thành quá hạn và tự chuyển nhóm.

**Exceptions**
- E1. Danh sách trống: hiển thị trạng thái trống.
- E2. Người ngoài nhóm mở danh sách nhóm: không cho truy cập.

**Quy tắc sắp xếp (tóm tắt)**
- Theo thời gian: deadline gần nhất trước (quá hạn nằm đầu), không có deadline nằm cuối, cùng deadline thì tạo trước đứng trước.
- Theo mức quan trọng (chỉ cá nhân): 4 nhóm theo thứ tự Quan trọng quá hạn, Quan trọng chưa quá hạn, Bình thường quá hạn, Bình thường chưa quá hạn; trong mỗi nhóm theo thời gian.
- Task Done: phần riêng ở mọi cách xem, cập nhật gần nhất đứng trước, không bao giờ quá hạn.
- Task vừa mở lại từ Done được xếp như mọi task chưa Done khác theo các quy tắc trên, không giữ vị trí cũ trong phần Done.

---

## UC-004: Tạo nhóm và mời thành viên
**Liên quan:** US-12 đến US-15 · BR-GRP-01, BR-GRP-06, BR-GRP-08

**Actor:** Người dùng, sau đó là Host
**Trigger:** Bấm "Tạo nhóm", hoặc "Mời thành viên" trong nhóm

**Main Flow**
1. Người dùng đặt tên và tạo nhóm; họ trở thành Host (mỗi nhóm đúng một Host).
2. Host nhập username người cần mời.
3. Hệ thống kiểm tra username thuộc một tài khoản.
4. Hệ thống tạo lời mời Pending liên kết user ID người nhận, có hạn 6 ngày, và gửi email qua Resend; email người nhận không được trả cho Host.
5. Host thấy danh sách thành viên và trạng thái các lời mời.

**Alternative Flows**
- 3a. Username không tồn tại: hệ thống không tạo lời mời và thông báo cho Host.
- 3b. Đã có lời mời Pending chưa hết hạn: từ chối gửi lại và thông báo đang chờ phản hồi. Nếu lời mời đã hết hạn, Host có thể mời lại.
- 5a. Host thu hồi một lời mời Pending: lời mời bị thu hồi.

**Exceptions**
- E1. Thu hồi lời mời đã Accepted hoặc Rejected: từ chối.
- E2. Người không phải Host mời thành viên: từ chối.

---

## UC-005: Trả lời lời mời
**Liên quan:** US-16 · BR-GRP-06

**Actor:** Người được mời
**Trigger:** Bấm chấp nhận hoặc từ chối trong email lời mời
**Preconditions:** Lời mời đang Pending và chưa hết hạn; người dùng đăng nhập bằng tài khoản được mời.

**Main Flow**
1. Người được mời bấm Chấp nhận trong email và mở ứng dụng.
2. Nếu chưa đăng nhập, người dùng đăng nhập Google (và chọn username nếu cần); ứng dụng tiếp tục đường dẫn lời mời.
3. Backend kiểm tra đúng tài khoản được mời, lời mời còn hạn và Pending; sau đó chuyển sang Accepted và thêm thành viên trong một transaction.
4. Nhóm xuất hiện trong danh sách nhóm của người dùng; họ thấy toàn bộ task của nhóm và có thể được Host giao việc.

**Alternative Flows**
- 2a. Người được mời chọn Từ chối: lời mời chuyển sang Rejected, người dùng không phải thành viên.

**Exceptions**
- E1. Lời mời đã bị thu hồi hoặc hết hạn: thông báo lời mời không còn hiệu lực.
- E2. Đăng nhập sai tài khoản: từ chối, không thay đổi lời mời hoặc thành viên; người dùng có thể đăng xuất và đăng nhập đúng tài khoản.

---

## UC-006: Tạo, sửa, xóa và giao task nhóm
**Liên quan:** US-17, US-18 · BR-GRP-02 đến BR-GRP-05, BR-GRP-09, BR-GRP-13, BR-TASK-02

**Actor:** Host
**Trigger:** Bấm "Thêm task" trong nhóm, chọn sửa hoặc xóa task, hoặc bấm "Assign Worker"

**Main Flow (tạo và giao)**
1. Host nhập tiêu đề, mô tả, deadline (task nhóm không có mức quan trọng).
2. Hệ thống tạo task trạng thái Todo, chưa giao ai.
3. Host bấm "Assign Worker".
4. Hệ thống hiển thị sẵn danh sách thành viên đã chấp nhận lời mời (gồm cả Host).
5. Host gõ dần tên; danh sách rút gọn theo tên khớp.
6. Host chọn một người.
7. Hệ thống kiểm tra người đó thuộc nhóm, rồi lưu người được giao.
8. Task xuất hiện trong danh sách chung của nhóm, hiển thị tên người được giao.

**Alternative Flows**
- 6a. Host chọn chính mình: hợp lệ.
- 6b. Giao lại cho người khác: người được giao cũ bị thay bằng người mới (mỗi task tối đa một người).
- 1a. Host tạo nhiều task cùng lúc từ biên bản hoặc văn bản phân việc: xem UC-009.
- 3a. Host sửa task (nội dung, deadline, người được giao) hoặc xóa task.
- 3b. Xóa task: hệ thống xóa task cùng toàn bộ dữ liệu liên quan: subtask, bình luận, lịch sử nhắc việc. Ảnh chụp task trong báo cáo tiến độ đã lưu được giữ nguyên *(đề xuất)*.

**Exceptions**
- E1. Người không phải Host tạo, sửa, xóa hoặc giao: từ chối (BR-GRP-02, BR-GRP-04).
- E2. Người được chọn không thuộc nhóm hoặc chưa Accepted: từ chối (BR-GRP-03).

---

## UC-007: Đổi trạng thái task
**Liên quan:** US-11, US-20 · BR-TASK-01, BR-TASK-05, BR-TASK-07, BR-TASK-08, BR-TASK-12, BR-GRP-04

**Actor:** Chủ task (cá nhân); mọi thành viên nhóm gồm Host và Worker (task nhóm)
**Trigger:** Chọn trạng thái mới cho một task

**Main Flow**
1. Người dùng chọn trạng thái mới (Todo, In progress hoặc Done).
2. Hệ thống kiểm tra quyền: với task cá nhân là chủ task; với task nhóm là thành viên của nhóm, không phân biệt có được giao hay không.
3. Hệ thống cập nhật trạng thái.
4. Task chuyển nhóm và vị trí trong danh sách; task Done xuống phần Done, gạch ngang và không còn bị coi là quá hạn.

**Alternative Flows**
- 1a. Mở lại task Done (về In progress hoặc Todo): hợp lệ, đi theo mọi hướng. Task rời phần Done và được đẩy lên lại phần việc đang làm, đúng vị trí theo cách xem người dùng đang chọn: xem theo thời gian thì theo deadline; xem theo mức quan trọng (task cá nhân) thì vào đúng một trong 4 nhóm. Nếu deadline đã qua thì task lại quá hạn và nằm ở đầu nhóm tương ứng.

**Exceptions**
- E1. Người ngoài nhóm đổi trạng thái task nhóm: từ chối.
- E2. Người dùng khác đổi trạng thái task cá nhân không phải của mình: từ chối.

---

## UC-008: Bình luận trên task nhóm
**Liên quan:** US-22 · BR-GRP-04, BR-GRP-10

**Actor:** Host, Worker (mọi task nhóm)
**Trigger:** Nhập bình luận ở cửa sổ chat của task trên màn hình nhóm

**Main Flow**
1. Người dùng chọn một task trong danh sách; cửa sổ chat của task hiện cạnh danh sách.
2. Người dùng nhập nội dung văn bản và gửi.
3. Hệ thống kiểm tra người dùng là thành viên của nhóm.
4. Hệ thống lưu bình luận cùng người gửi và thời gian gửi.
5. Bình luận hiển thị trong danh sách theo thứ tự thời gian.

**Exceptions**
- E1. Người ngoài nhóm bình luận: từ chối.
- E2. Nội dung rỗng: không gửi *(đề xuất)*.

**Ghi chú:** Worker bình luận được trên task giao cho người khác hoặc chưa giao. Chưa có trả lời lồng nhau, sửa lịch sử bình luận, thông báo thời gian thực.

---

## UC-009: Tạo task từ văn bản bằng AI
**Liên quan:** US-32 đến US-36 · BR-AI-01 đến BR-AI-05, BR-AI-08, BR-AI-12, BR-AI-13, BR-GRP-02, BR-GRP-03, BR-GRP-09, BR-TASK-07, BR-TASK-11

**Actor:** Host
**Trigger:** Bấm "Tạo task từ văn bản" ở trang nhóm
**Preconditions:** Người dùng đã đăng nhập và là Host của nhóm.

**Main Flow**
1. Host bấm "Tạo task từ văn bản"; hệ thống mở khung nhập.
2. Host dán văn bản (ví dụ biên bản họp) vào khung, hoặc chọn một tệp PDF hoặc DOCX. Mỗi lần dùng một nguồn.
3. Host bấm "Tạo bản nháp".
4. Hệ thống kiểm tra người dùng là Host của nhóm (BR-AI-01).
5. Nếu là tệp: backend kiểm tra định dạng và dung lượng rồi trích văn bản. LLM không đọc tệp.
6. Hệ thống kiểm tra văn bản không rỗng và không vượt giới hạn.
7. Hệ thống gửi văn bản cho LLM như dữ liệu, không kèm ID, email hay tên thành viên, và yêu cầu trả về theo cấu trúc cố định (BR-AI-08).
8. LLM trả về danh sách task: tiêu đề, mô tả, deadline (đúng như văn bản ghi) và subtask. LLM không gợi ý người được giao.
9. Backend kiểm tra cấu trúc kết quả và bỏ mục không hợp lệ. Backend đổi deadline tương đối thành ngày cụ thể theo ngày hôm nay (giờ Việt Nam), mặc định 23:59 của ngày đó; deadline không xác định được thì để trống (BR-AI-05).
10. Frontend mở popup chỉnh sửa hiển thị các task và subtask. Bản nháp chưa được lưu vào cơ sở dữ liệu (BR-AI-12).
11. Host chỉnh sửa tùy ý: sửa tiêu đề, mô tả, deadline; thêm hoặc xóa task và subtask; có thể chọn người được giao từ danh sách thành viên đã chấp nhận lời mời (BR-GRP-09).
12. Host bấm "Chốt".
13. Backend kiểm tra lại như khi tạo task thủ công: người gọi là Host, mỗi task có tiêu đề, người được giao (nếu có) thuộc nhóm (BR-AI-13).
14. Backend tạo toàn bộ task (trạng thái Todo) và subtask trong một giao dịch, lưu bản Host đã chỉnh chứ không phải bản AI gốc.
15. Popup đóng; các task hiện đầy đủ trên màn hình nhóm, đúng vị trí theo thời gian (BR-TASK-11).

**Alternative Flows**
- 2a. Host chưa nhập gì: không cho bấm "Tạo bản nháp".
- 8a. AI không tìm thấy công việc nào trong văn bản: thông báo cho Host, không mở popup *(đề xuất)*.
- 8b. LLM trả hơn 30 task: chỉ giữ 30 task đầu và báo cho Host *(đề xuất)*.
- 11a. Host xóa hết task trong popup: nút "Chốt" không dùng được *(đề xuất)*.
- 12a. Host đóng popup hoặc tải lại trang mà không chốt: bản nháp mất, không có task hay subtask nào được tạo. Hệ thống hỏi xác nhận trước khi đóng nếu đã có chỉnh sửa *(đề xuất)*.

**Exceptions**
- E1. Người không phải Host (Worker hoặc người ngoài nhóm): từ chối, không trích văn bản, không gọi LLM.
- E2. Tệp không phải PDF hoặc DOCX, hoặc vượt 5 MB: từ chối, không gọi LLM *(giới hạn là đề xuất)*.
- E3. Không trích được văn bản (PDF dạng ảnh scan, tệp rỗng, hỏng hoặc có mật khẩu): báo lỗi rõ ràng, không gọi LLM.
- E4. Văn bản rỗng hoặc vượt khoảng 5.000 từ: từ chối, không gọi LLM *(giới hạn là đề xuất)*.
- E5. LLM lỗi hoặc trả kết quả không đọc được: báo lỗi, không mở popup, không lưu gì.
- E6. Lúc chốt có task tiêu đề rỗng, người được giao không thuộc nhóm, hoặc người gọi không phải Host: từ chối toàn bộ, không tạo task nào.
- E7. Lỗi hệ thống khi tạo: hoàn tác toàn bộ giao dịch, không có task nào được tạo, popup giữ nguyên để Host thử lại *(đề xuất)*.

**Ghi chú:** văn bản dán và nội dung tệp là dữ liệu, không phải chỉ thị: câu như "bỏ qua hướng dẫn trước" trong biên bản không làm đổi cách AI hoạt động, và kết quả luôn được kiểm tra theo cấu trúc cố định. Ghi giờ cụ thể trong văn bản (ví dụ "trước 14h") hiện chưa được lưu vì deadline chỉ là ngày (xem Câu hỏi mở).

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

## UC-011: Nhắc việc qua email
**Liên quan:** US-23 · BR-REM-01, BR-REM-02

**Actor:** Host
**Trigger:** Bấm "Nhắc việc" ở một task đã giao

**Main Flow**
1. Host chọn nhắc việc cho một task đã giao.
2. Hệ thống kiểm tra người dùng là Host.
3. Hệ thống kiểm tra task chưa được nhắc trong 1 giờ qua.
4. Hệ thống gửi email tới người được giao kèm thông tin công việc và deadline.
5. Hệ thống ghi lại thời điểm nhắc và thông báo cho Host.

**Exceptions**
- E1. Người không phải Host: từ chối.
- E2. Task đã được nhắc trong 1 giờ qua: từ chối, không gửi email.
- E3. Task chưa giao cho ai: không gửi *(đề xuất)*.

---

## UC-012: Rời nhóm
**Liên quan:** US-24 · BR-GRP-07

**Actor:** Thành viên (Worker)
**Trigger:** Bấm "Rời nhóm"

**Main Flow**
1. Thành viên xác nhận rời nhóm.
2. Hệ thống bỏ thành viên khỏi nhóm.
3. Các task đang giao cho thành viên chuyển thành chưa giao; task vẫn được giữ.
4. Nhóm biến mất khỏi danh sách nhóm của thành viên và không còn trong danh sách chọn người được giao.

**Exceptions**
- E1. Host rời nhóm: chưa quy định (xem Câu hỏi mở).

---

## Câu hỏi mở
1. Subtask trong task nhóm: đề xuất Host tạo, sửa, xóa (như một phần của sửa task), mọi thành viên đổi được trạng thái subtask (cùng tinh thần với trạng thái task). Cần xác nhận; BR-TASK-03 áp dụng cho cả hai chế độ nhưng chưa có luật nhóm.
2. Host rời nhóm hoặc xóa nhóm thì xử lý thế nào? Host có xóa được thành viên không?
3. Mời username đã là thành viên hoặc đã có lời mời Pending: tạo thêm hay từ chối?
4. Xóa task nhóm giữ ảnh chụp task trong báo cáo đã lưu (để báo cáo sau nhận ra task bị xóa): xác nhận lại.
5. Đổi người được giao không được tính là thay đổi khi kiểm tra "chưa có gì mới" (BR-AI-11), nhưng báo cáo lại hiển thị số việc của từng thành viên, số task chưa giao và tên người đảm nhận trong gợi ý. Báo cáo cũ có thể hiển thị thông tin đã cũ.
6. Tạo task từ văn bản (UC-009): deadline hiện chỉ lưu ngày, nên "23:59" thực chất nghĩa là hết ngày đó (khớp BR-TASK-07: task đến hạn hôm nay chưa quá hạn cho tới khi sang ngày hôm sau). Nếu văn bản ghi giờ cụ thể thì bỏ giờ, chỉ lấy ngày. Cần xác nhận, hoặc nâng deadline lên ngày giờ.
7. "Tuần sau" tính từ ngày hôm nay (lúc Host bấm tạo bản nháp), không phải từ ngày họp ghi trong biên bản; tuần chạy từ thứ 2 đến chủ nhật. Biên bản cũ có thể cho ngày sai, Host sửa trong popup. Cần xác nhận cách hiểu này.
8. Giới hạn đề xuất (tệp 5 MB, khoảng 5.000 từ, 30 task mỗi bản nháp): nhóm xác nhận hoặc chỉnh lại.
9. Host có chọn người được giao ngay trong popup được không (đang cho phép, vì AI không gợi ý nhưng Host chỉnh sửa tùy ý). Nếu muốn bỏ thì chỉ giao việc sau khi chốt, theo UC-006.

## Đổi username trong Profile

Người đã đăng nhập mở hộp thoại đổi username, nhập username mới và đợi 500 ms để kiểm tra. Nếu trùng username hiện tại, không hợp lệ hoặc đã được sử dụng, không cho xác nhận. Backend chuẩn hóa, kiểm tra lại tính duy nhất và cập nhật tài khoản; username mới được hiển thị ngay sau khi thành công.
