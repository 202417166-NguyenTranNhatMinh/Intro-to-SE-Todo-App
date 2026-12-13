# Open Questions & Future Scope

## Open Questions

8. Giới hạn đề xuất (tệp 5 MB, khoảng 5.000 từ, 30 task mỗi bản nháp): nhóm xác nhận hoặc chỉnh lại.
- Cần xác định các dạng ID cần nhận diện và cách ẩn ID/email trong văn bản trước khi gửi LLM, đồng thời bảo đảm ngày họp và nội dung cần tạo task vẫn xử lý được (BR-AI-08).
- Cần xác nhận tên thành viên xuất hiện sẵn trong văn bản đầu vào có phải ẩn trước khi gửi LLM hay không; hệ thống không bổ sung danh sách hoặc tên thành viên của nhóm.

## Out of Scope

- Xem các mục AI được hoãn và lý do ở phần Out-of-Scope Details bên dưới.

## Out-of-Scope Details

- BR-AI-DEF-02: AI soạn email nhắc việc để Host chỉnh sửa và gửi. Lý do: quy tắc nhắc việc dự kiến không cần AI; chức năng nhắc việc hiện cũng chưa được triển khai.
- BR-AI-DEF-05: Nhận dạng chữ trong PDF scan và hình ảnh, hỗ trợ tệp .doc cũ và tải nhiều tệp cùng lúc để tạo bản nháp task. Lý do: việc trích xuất văn bản chỉ áp dụng với tệp PDF và DOCX có chứa văn bản.
- BR-AI-DEF-06: AI gợi ý người được giao cho từng task trong bản nháp. Lý do: cần gửi tên hiển thị thành viên cho LLM và có bước đối chiếu tên ở backend; hiện Host tự chọn người được giao trong màn hình chỉnh sửa.
- BR-AI-DEF-07: Lưu bản nháp task để mở lại sau khi đóng màn hình chỉnh sửa. Lý do: cần entity mới và quy tắc thời gian tồn tại; hiện chỉ kết quả đã xác nhận được lưu.
- BR-AI-DEF-08 (chuyển từ BR-AI-03 đến BR-AI-05 của phiên bản trước): Tóm tắt bình luận của một task. Lý do: bình luận của một task thường ngắn và đọc trực tiếp nhanh hơn bấm tóm tắt; tính năng này được thay bằng tạo task từ văn bản.
- BR-AI-DEF-09: Tạo task từ văn bản ở chế độ cá nhân. Lý do: chế độ cá nhân không có AI trong phạm vi này.
- BR-AI-DEF-04 (chuyển từ BR-AI-10): Giới hạn số lượt dùng AI hằng ngày theo nhóm. Quy tắc trước đây chưa hoàn chỉnh và REQ-001 đưa giới hạn sử dụng ra ngoài phạm vi.
