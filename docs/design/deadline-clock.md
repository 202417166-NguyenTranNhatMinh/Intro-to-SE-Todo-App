# SDD — Đồng hồ deadline

My Tasks gọi useTaskDeadlineClock trong useTasks. Group Tasks và phần task nhóm trên Calendar gọi cùng hook trong useReferencedGroupTasks. Calendar kết hợp hai nguồn sau khi tính hạn. Màu thẻ và số Overdue dùng chung isOverdue (BR-TASK-07).

Mỗi danh sách đặt một setTimeout tại deadline gần nhất + 1 ms theo UTC+7. Khi timer chạy, evaluateTaskTiming tính lại toàn bộ danh sách, gồm cả task trùng hạn. React hủy timer cũ và đặt lại khi dữ liệu thay đổi, kể cả sau SSE. Khi tab hiện lại hoặc cửa sổ nhận focus, tính lại để bù thời gian trình duyệt tạm ngừng. Không gọi API cho mỗi nhịp đồng hồ. Task Done và task thiếu deadline không kích hoạt timer.

Trang từng nhóm dùng clockTick và nextOverdueDeadline để đồng bộ thêm thống kê toàn nhóm qua REST. Đồng hồ phút trên Calendar chỉ phục vụ thời gian hiện tại.

Kiểm tra: mở đồng thời Group Tasks và Calendar, để hai task cùng hạn đi qua deadline. Kiểm tra màu đỏ, bộ đếm, task Done vẫn xanh và trường hợp đổi deadline bằng SSE trước khi timer cũ chạy.

