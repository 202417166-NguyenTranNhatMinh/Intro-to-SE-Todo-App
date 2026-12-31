# Open Questions: AI

- **OQ-AI-08:** Giới hạn độ dài văn bản và số task nháp là bao nhiêu (đề xuất 5.000 từ, 30 task; giữ 30 task đầu và thông báo)?
  - Tham chiếu: [UC-027](use-cases.md#uc-027-tạo-bản-nháp-task-bằng-ai), [BR-AI-03](business-rules.md#br-ai-03), [BR-AI-09 và BR-AI-12](business-rules.md), [AC-027-3](acceptance-criteria.md#ac-027-3-tệp-sai-định-dạng), [AC-027-30](acceptance-criteria.md#ac-027-30-từ-chối-tệp-vượt-dung-lượng), [AC-027-5](acceptance-criteria.md#ac-027-5-văn-bản-rỗng), [AC-027-24](acceptance-criteria.md#ac-027-24-giới-hạn-số-task-trong-bản-nháp-đề-xuất--oq-ai-08).
- **OQ-AI-09:** Cần che những dạng ID, họ tên và số điện thoại nào khi gửi văn bản cho AI, đồng thời giữ nội dung cần thiết?
  - Tham chiếu: [UC-027](use-cases.md#uc-027-tạo-bản-nháp-task-bằng-ai), [BR-AI-06](business-rules.md#br-ai-06), [AC-027-22](acceptance-criteria.md#ac-027-22-ẩn-id-và-email-trước-khi-gọi-llm), [AC-027-31](acceptance-criteria.md#ac-027-31-văn-bản-là-dữ-liệu-không-phải-chỉ-thị).
- **OQ-AI-10:** Có hỏi xác nhận trước khi đóng bản nháp đã chỉnh sửa không?
  - Tham chiếu: [UC-033](use-cases.md#uc-033-xem-và-chỉnh-sửa-bản-nháp-ai), [BR-AI-07](business-rules.md#br-ai-07), [AC-033-1](acceptance-criteria.md#ac-033-1-chỉnh-sửa-nội-dung-task-trong-review), [AC-033-2](acceptance-criteria.md#ac-033-2-không-lưu-bản-nháp).
- **OQ-AI-13:** Xử lý mất phản hồi sau khi giao dịch tạo task đã commit như thế nào để tránh tạo trùng khi thử lại?
  - Tham chiếu: [UC-034](use-cases.md#uc-034-xác-nhận-tạo-task-từ-bản-nháp-ai), [BR-AI-08](business-rules.md#br-ai-08), [AC-034-1](acceptance-criteria.md#ac-034-1-chốt-tạo-toàn-bộ-task), [AC-034-2](acceptance-criteria.md#ac-034-2-lưu-bản-đã-chỉnh-không-phải-bản-ai-gốc), [AC-034-6](acceptance-criteria.md#ac-034-6-chốt-là-một-giao-dịch).
