# PulseFlow — Backend Test ↔ Acceptance Criteria Mapping

> **Scope:** Đây là danh mục **test Backend đang có**, chia theo 4 feature, **không phải yêu cầu phải viết test cho toàn bộ AC**. Đối chiếu với `specs/*-feature/acceptance-criteria.md` và 27 file test trong `backend-ac-final-review.zip` được xuất từ branch `test/backend-ac-coverage` ngày 30/12/2026.
>
> **Kết quả chạy gần nhất:** người thực hiện báo `190/190` với `npm run test:all` và `RUN_DB_INTEGRATION=1`. Tài liệu này được lập bằng cách đọc source và assertions, không phải kết quả chạy lại test ở môi trường khác.

**Cách đọc:** **Direct** = assertion trực tiếp kiểm chứng hành vi Backend tương ứng; **Partial** = chỉ kiểm chứng một phần điều kiện của AC; **Support** = test liên quan nhưng không đủ làm bằng chứng độc lập cho AC. Một AC còn yêu cầu UI không được mặc nhiên xem là đã cover toàn bộ chỉ nhờ Backend test.

Các đường dẫn ngắn trong bảng tính từ thư mục `backend/tests/`.

## 1. Authentication feature

**Spec:** `specs/auth-feature/acceptance-criteria.md`.

| Test / assertion thực tế | File (dòng gần đúng) | AC | Mức | Bằng chứng |
|---|---|---|---|---|
| Google đăng nhập lần đầu | `auth/googleAuthIntegration.test.ts:175` | `AC-001-1` | Direct | Tài khoản mới trong PostgreSQL, JWT/cookie 7 ngày. |
| Google đăng nhập lần hai | `auth/googleAuthIntegration.test.ts:225` | `AC-001-2` | Direct | Giữ nguyên user ID, không tạo user trùng. |
| Email Google đổi | `auth/googleAuthIntegration.test.ts:242` | `AC-001-3` | Direct | Nhận dạng theo Google ID. |
| Google email chưa xác minh | `auth/googleAuthIntegration.test.ts:266` | `AC-001-4` | Direct | Từ chối đăng nhập, không tạo user/session. |
| JWT hết hạn, còn hạn, bị chỉnh sửa | `auth/authSessionExpiry.test.ts:77,94,121` | `AC-001-5` | Direct | Expired/modified bị từ chối, token còn hạn hoạt động. |
| Đăng ký, đăng nhập mật khẩu và session | `auth/backendAuthE2e.test.ts:115` | `AC-028-1`, `AC-002-1` | Direct | HTTP 201, 401, 200; cookie HttpOnly/7 ngày; username ban đầu null. DB mock. |
| Logout | `auth/backendAuthE2e.test.ts:214` | `AC-005-1` | Direct | Cookie bị xóa; không cookie 401; token sao chép trước vẫn dùng được. DB mock. |
| Chặn API khi chưa chọn username | `personal/personalIntegration.test.ts` | `AC-002-1` | Direct | `/api/tasks` trả 403 trước chọn username. |
| Chọn username, normalize, kiểm tra trùng | `personal/personalIntegration.test.ts` | `AC-002-2`, `AC-002-3` | Direct (Backend) | Availability và save trả chữ thường, tài khoản thứ hai không chọn tên trùng. Không kiểm tra debounce UI 500ms. |
| Username không hợp lệ | `auth/usernameConcurrency.test.ts:65` | `AC-002-3` | Direct | Input không hợp lệ bị từ chối, DB không đổi. |
| Đổi username và giải phóng tên cũ | `auth/usernameConcurrency.test.ts:162`; `personal/personalIntegration.test.ts` | `AC-004-1` | Direct (Backend) | Tên cũ có thể dùng lại, `/me` trả username mới. |
| Từ chối username hiện tại/trùng | `auth/usernameConcurrency.test.ts:179`; `personal/personalIntegration.test.ts` | `AC-004-2` | Direct (Backend) | Trả lỗi và không thay đổi tên. |
| Race chọn cùng username | `auth/usernameConcurrency.test.ts:93` | `AC-004-3` | Direct | Chỉ một trong các request đồng thời thắng. |
| Task vẫn gắn với user sau đổi username | `groups/groupTask.test.ts:378` | `AC-004-4` | Direct | Assignee ID không đổi, API hiển thị username mới, DB vẫn tham chiếu đúng user. |
| Đọc Profile qua `/api/auth/me` | `auth/passwordIntegration.test.ts`; `personal/personalIntegration.test.ts` | `AC-003-1` | Partial | Trả email, username và một số trường user; fallback avatar là UI. |
| Email trùng khác hoa thường và xung đột Google/password | `auth/passwordIntegration.test.ts` | `AC-028-2` | Direct | Đăng ký trùng 409; xung đột provider từ DB và API. |
| Quy tắc mật khẩu khi đăng ký | `auth/passwordIntegration.test.ts` | `AC-028-3` | Direct (API) | Từ chối nhiều mật khẩu sai quy tắc; chấp nhận `Abcde!`. |
| Quên mật khẩu: response 202, thông báo cho Google account | `auth/passwordIntegration.test.ts` | `AC-029-2` | Partial | Đã kiểm tra 202 và email cho tài khoản Google không chứa token; chưa cover mọi tình huống email chưa tồn tại/lỗi gửi. |
| Reset link cũ, đã dùng, hết hạn | `auth/passwordIntegration.test.ts:358` và test cha | `AC-029-1` | Direct | Token cũ/expired/reused bị từ chối, token mới đổi password, password cũ không còn đăng nhập. |
| Password mới sai không tiêu thụ token | `auth/passwordIntegration.test.ts` | `AC-029-3` | Direct | Password invalid trả 400, token sau đó vẫn reset thành công. |
| HTTP 202 trả trước khi mail hoàn tất | `auth/passwordIntegration.test.ts` | `AC-029-4` | Partial | Mock email chậm; chưa kiểm tra nhánh Resend lỗi và nội dung log. |

**Không gán chỉ từ Backend:** `AC-029-0` (hành vi form/Cancel), debounce, avatar fallback và hiển thị Profile cần Frontend test riêng.

## 2. Personal Task feature

**Spec:** `specs/personal-feature/acceptance-criteria.md`.

| Test / assertion thực tế | File (dòng gần đúng) | AC | Mức | Bằng chứng |
|---|---|---|---|---|
| Default NORMAL, input và subtasks hợp lệ | `personal/taskValidation.test.ts:10`; `personal/personalIntegration.test.ts` | `AC-006-1` | Direct | Validate defaults và persisted task status/importance. |
| Tiêu đề trống/field không hợp lệ | `personal/taskValidation.test.ts:19,42` | `AC-006-2` | Direct (validation) | Parser từ chối title rỗng và update sai định dạng. |
| Deadline quá khứ | `personal/personalTaskAcceptance.test.ts:164` | `AC-006-3` | Direct | API tạo task, `isOverdue=true`, DB lưu đúng UTC. |
| Tạo task Important | `personal/personalIntegration.test.ts` | `AC-006-4` | Partial | Persistence của `importance=IMPORTANT`; chưa assert vị trí trong nhóm Important của view. |
| Đổi importance | `personal/personalTaskAcceptance.test.ts:195` | `AC-007-1` | Partial | PATCH và DB thành IMPORTANT; chưa assert vị trí trong view theo importance. |
| Người khác PATCH/DELETE task | `personal/personalTaskAcceptance.test.ts:228` | `AC-007-2`, `AC-008-2` | Direct | HTTP 404; title và owner trong DB giữ nguyên. |
| Xóa parent cascade 2 subtasks | `personal/personalTaskAcceptance.test.ts:278` | `AC-008-1` | Direct | Parent và 2 subtasks không còn trong DB. |
| Subtask thuộc đúng parent | `personal/personalTaskAcceptance.test.ts:278` | `AC-009-1` | Direct | Cả 2 subtasks có `task_id` của parent, status độc lập. |
| Sắp xếp theo deadline/tie-breaker | `personal/personalTaskAcceptance.test.ts:386` | `AC-010-1` | Direct | Thứ tự cụ thể B, A, D, C. |
| Không deadline ở cuối, không overdue | `personal/personalTaskAcceptance.test.ts:386` | `AC-010-6` | Direct | `deadline=null`, `isOverdue=false`, ở cuối. |
| Lưu view TIME trong profile | `personal/personalIntegration.test.ts`; `personal/taskValidation.test.ts:55` | `AC-010-4` | Partial | API lưu `personalView`, parser từ chối giá trị sai; chưa test đăng nhập thiết bị khác/user thứ hai trong cùng kịch bản. |
| DONE xóa overdue, mở lại overdue | `personal/personalTaskAcceptance.test.ts:342` | `AC-011-1`, `AC-011-2`, `AC-011-3`, `AC-011-4` | Direct (status/overdue) | API đổi trạng thái, DB phản ánh IN_PROGRESS và overdue. Chuyển vị trí/gạch ngang UI không được kiểm tra. |
| CRUD HTTP + owner isolation + migration dữ liệu | `personal/personalIntegration.test.ts` | `AC-006-1`, `AC-007-2`, `AC-008-1`, `AC-010-4`, `AC-011-4` | Support | Một bài tích hợp kiểm tra luồng qua HTTP và PostgreSQL, đồng thời kiểm tra migration cũ. |

**Không tự gán coverage:** `AC-010-2/3/5/7/8/9/10/11` và `AC-012-*` có các điều kiện sắp xếp/giao diện/Calendar chưa được assert trực tiếp trong các test trên. Điều này **không đồng nghĩa** phải viết thêm chúng trong phạm vi công việc hiện tại.

## 3. Group feature

**Spec:** `specs/group-feature/acceptance-criteria.md`.

| Test / assertion thực tế | File (dòng gần đúng) | AC | Mức | Bằng chứng |
|---|---|---|---|---|
| Tạo nhóm và Host thành member | `groups/groupIntegration.test.ts:12` | `AC-014-1` | Direct | Group mới, host ID và membership; trigger lỗi làm rollback. |
| Host gửi lời mời username hợp lệ | `invitations/invitationIntegration.test.ts:12` | `AC-015-1` | Direct (API) | 201, trạng thái PENDING, email gửi đúng người, TTL 6 ngày. |
| Username không tồn tại | `invitations/invitationIntegration.test.ts` | `AC-015-2` | Direct | API 404. |
| Không gửi trùng pending invite | `invitations/invitationIntegration.test.ts` | `AC-015-3` | Direct | API 409, email không gửi thêm. |
| Hết hạn thì mời lại | `invitations/invitationIntegration.test.ts` | `AC-015-4` | Direct | Expired invite không còn hợp lệ, mời mới 201. |
| Dịch vụ mail lỗi | `invitations/invitationIntegration.test.ts` | `AC-015-5` | Direct | API 503, không có row lời mời tồn dư. |
| Người ngoài nhóm không mời được | `invitations/invitationIntegration.test.ts` | `AC-015-8` | Partial | Đã test outsider 403; **chưa test Worker đã Accepted cố mời**. |
| Accept đúng người, không duplicate member | `invitations/invitationIntegration.test.ts` | `AC-016-1` | Direct | 200, một membership, gọi lại vẫn một bản ghi. |
| Sai người và expired token | `invitations/invitationIntegration.test.ts` | `AC-016-3` | Direct | 403/409, không tạo membership. |
| Reject lời mời | `invitations/invitationIntegration.test.ts` | `AC-016-4` | Direct | 200, user không vào nhóm. |
| Đếm pending invitations | `invitations/invitationIntegration.test.ts` | `AC-016-7` | Direct | Worker có 1 pending; outsider 0; accept thành 0. |
| Host tạo group task / giao cho Worker | `groups/groupTask.test.ts` (Postgres CRUD) | `AC-017-1`, `AC-017-2` | Direct | 201, persisted `groupId`, `assignee.id`, status TODO; importance NULL. |
| Danh sách thành viên để chọn assignee | `groups/groupTask.test.ts` | `AC-017-3` | Direct (API) | API member list chỉ chứa host/worker, outsider 404; dropdown là UI. |
| Giao việc cho chính Host | `groups/groupTask.test.ts` | `AC-017-5` | Direct | PATCH assigneeId=host, response là host. |
| Không giao cho outsider | `groups/groupTask.test.ts` | `AC-017-6` | Direct | POST/PATCH với assignee ngoài nhóm trả 400. |
| Worker không tạo, sửa, xóa task | `groups/groupTask.test.ts` | `AC-017-7`, `AC-018-4`, `AC-019-2` | Direct | POST/PATCH/DELETE trả 403. |
| Host giao lại / bỏ người được giao | `groups/groupTask.test.ts` | `AC-018-1`, `AC-018-2`, `AC-018-3` | Direct | PATCH assignee username/id, bỏ giao = null, outsider 400. |
| Xóa task và subtasks liên quan | `groups/groupTask.test.ts` (phần DELETE) | `AC-019-1` | Direct | 204, GET 404, không còn child rows, task khác giữ nguyên. |
| Group list và quyền xem | `groups/groupTask.test.ts` | `AC-020-1`, `AC-020-2`, `AC-020-7` | Direct | Host/Worker xem được, outsider 404. |
| Lọc status/assignee, phân trang, giữ Done theo deadline | `groups/groupTask.test.ts` | `AC-020-3`, `AC-020-5`, `AC-020-6`, `AC-020-8`, `AC-020-9` | Partial | API trả total/ID và Done không bị đưa xuống cuối; chưa chứng minh tất cả tổ hợp filter theo đặc tả. |
| Worker đổi trạng thái task được giao | `groups/groupTaskAcceptance.test.ts:183` | `AC-021-1` | Direct | IN_PROGRESS rồi DONE, xác nhận DB. |
| Worker đổi trạng thái task của thành viên khác | `groups/groupTaskAcceptance.test.ts:216` | `AC-021-2` | Direct | Status trong DB thay đổi. |
| Host đổi trạng thái | `groups/groupTaskAcceptance.test.ts:246` | `AC-021-3` | Direct | Host PATCH status task nhóm. |
| Worker đổi trạng thái task chưa giao | `groups/groupTaskAcceptance.test.ts:264` | `AC-021-4` | Direct | HTTP và DB. |
| Outsider đổi trạng thái | `groups/groupTaskAcceptance.test.ts:291` | `AC-021-5` | Direct | Bị chặn, DB giữ nguyên. |
| Subtask CRUD với Worker; chống stale titleVersion | `groups/groupTaskAcceptance.test.ts:315`; `groups/groupTask.test.ts` | `AC-022-1` | Direct | Worker thêm, sửa, hoàn thành, xóa; 409 khi titleVersion cũ. |
| Outsider không quản lý subtask | `groups/groupTaskAcceptance.test.ts:372` | `AC-022-2` | Direct | Người ngoài bị từ chối. |
| Không tìm thấy subtask sau xóa | `groups/groupTask.test.ts` | `AC-022-3` | Partial | DELETE/PATCH sau xóa trả 404; chưa test nhầm subtask thuộc task cha khác. |
| Subtask blank title | `groups/groupTaskAcceptance.test.ts:421` | `AC-022-4` | Direct | Bị từ chối không đổi DB. |
| Host/Worker comment, outsider bị chặn | `groups/commentIntegration.test.ts:12` | `AC-023-1`, `AC-023-2`, `AC-023-3` | Direct | HTTP 201/404, owner và content được trả đúng. |
| Comment list theo thứ tự | `groups/commentIntegration.test.ts` | `AC-023-4` | Partial | Assert thứ tự content `Hello`, `Hi`, chưa assert timestamp. |
| Comment rỗng và forged authorId | `groups/commentIntegration.test.ts` | `AC-023-5` | Direct | 400, không tạo comment. |
| SSE thay đổi task/comment/subtask nhóm | `groups/commentIntegration.test.ts:12,198` | `AC-020-21`, `AC-023-7`, `AC-026-8` | Partial | Sự kiện `comment.created`, `task.changed`, stream chỉ đến đúng group; chưa test full reconnect/resync UI. |
| Assigned-task API và ngày lọc | `groups/commentIntegration.test.ts` | `AC-026-1`, `AC-026-2`, `AC-026-6` | Partial | Worker có các task được giao, Host không có; 20 task trong ngày và page 2 task ngày sau. Chưa có **hai nhóm** hoặc **21 task cùng ngày**. |
| SSE cho danh sách task được giao | `groups/commentIntegration.test.ts` | `AC-026-7`, `AC-026-8` | Partial | Change assignee/deadline/subtask tạo event cho đúng người; không test đầy đủ 2 client cùng xem và UI cập nhật. |

**Không tự gán:** AC Planned (`AC-015-6/7/9`, `AC-016-6`, ...), popup/UI, hoặc những tình huống chưa có assertion trực tiếp. Không coi chúng là lỗi của bộ test Backend hiện tại.

## 4. AI feature

**Spec:** `specs/ai-feature/acceptance-criteria.md`.

| Test / assertion thực tế | File (dòng gần đúng) | AC | Mức | Bằng chứng |
|---|---|---|---|---|
| Host gọi AI text draft thành công | `ai/aiApiIntegration.test.ts:332`; `ai/aiDraftService.test.ts:77` | `AC-027-1` | Partial | Gọi LLM đúng 1 lần, nội dung task/subtask/deadline; không đúng toàn bộ kịch bản 3 task/2 subtasks và UI. |
| Host upload PDF/DOCX và chỉ gửi extracted text | `ai/aiFileApiIntegration.test.ts:508,549` | `AC-027-2` | Direct (Backend) | Upload hợp lệ, LLM nhận text, không nhận binary; các case thiếu file/đa file bị chặn. |
| Sai định dạng, file quá 20 MiB | `ai/aiFileApiIntegration.test.ts:343,357` | `AC-027-3` | Direct | HTTP lỗi, không gọi LLM. |
| File rỗng, hỏng, scan, encrypted PDF | `ai/aiFileApiIntegration.test.ts:372-451` | `AC-027-4` | Direct | PDF/DOCX các biến thể bị từ chối, không gọi LLM. |
| Input rỗng, không đọc được, không phải string | `ai/aiApiIntegration.test.ts:318`; `ai/inputValidationService.test.ts:15-48` | `AC-027-5` | Direct | 400/validation error, không gọi LLM. |
| Chặn Worker/outsider và unauthenticated trước LLM/file parse | `ai/aiApiIntegration.test.ts:222-301`; `ai/aiFileApiIntegration.test.ts:267-317` | `AC-027-6` | Direct | HTTP 401/403/404, provider call không tăng. |
| Bỏ assignee, importance do LLM tự đề xuất | `ai/aiDraftService.test.ts:219`; `ai/aiOutputValidationService.test.ts:115` | `AC-027-7` | Partial | Draft output không có assignee; phần không đưa danh sách member vào prompt cần đối chiếu các test LLM. |
| Deadline tương đối so với meetingDate | `ai/deadlineService.test.ts:42-83`; `ai/aiDraftService.test.ts:77` | `AC-027-8` | Direct | Thứ Sáu tuần sau -> 11/12/2026 23:59 UTC+7. |
| Thiếu/mâu thuẫn ngày họp | `ai/deadlineService.test.ts:84,112,122,132`; `ai/aiDraftService.test.ts:147` | `AC-027-9` | Direct (Backend) | Deadline trở thành null. |
| Ngày cụ thể không có giờ | `ai/deadlineService.test.ts:10,17` | `AC-027-10` | Direct | 23:59 theo UTC+7. |
| Ngày giờ cụ thể | `ai/deadlineService.test.ts:26,33`; `ai/aiDraftService.test.ts:119` | `AC-027-11` | Direct | Giữ nguyên 14:30. |
| Deadline không xác định / input invalid | `ai/deadlineService.test.ts:91,144,153` | `AC-027-12` | Direct | Deadline null, không tự đặt sai 23:59. |
| 23:59/overdue | `ai/deadlineService.test.ts` | `AC-027-13` | Partial | Xác nhận parse 23:59; chưa kiểm tra riêng `isOverdue` trước và sau mốc thời gian. |
| Chốt 3 task, 3 subtasks, title đã chỉnh | `ai/aiConfirmPostgres.integration.ts:175`; `ai/aiConfirmApiIntegration.test.ts:451`; `ai/aiConfirmRepo.test.ts:215` | `AC-027-15`, `AC-027-16` | Direct (Backend) | PostgreSQL thực/HTTP kiểm tra persisted tasks + subtasks + edited title. Popup và view UI ngoài phạm vi. |
| Chốt validate dữ liệu, mixed valid/invalid, không insert | `ai/aiConfirmPostgres.integration.ts:368,400`; `ai/aiConfirmApiIntegration.test.ts:365,409`; `ai/aiConfirmService.test.ts:328-383` | `AC-027-17` | Direct | HTTP 400/DB không đổi, kể cả có một task hợp lệ. |
| Assignee không thuộc group | `ai/aiConfirmPostgres.integration.ts:336`; `ai/aiConfirmRepo.test.ts:434`; `ai/aiConfirmService.test.ts:412` | `AC-027-18` | Direct | Từ chối, không lưu bất kỳ task nào. |
| Worker/outsider không được confirm | `ai/aiConfirmPostgres.integration.ts:284,309`; `ai/aiConfirmApiIntegration.test.ts:322,335` | `AC-027-19` | Direct | Chặn trước ghi DB. |
| Lỗi insert thứ tư rollback | `ai/aiConfirmPostgres.integration.ts:461`; `ai/aiConfirmApiIntegration.test.ts:520`; `ai/aiConfirmRepo.test.ts:474,513` | `AC-027-20` | Direct | PostgreSQL transaction rollback cả task và subtask. |
| Draft chỉ trả data, không lưu trước confirm | `ai/aiDraftService.test.ts:77`; `ai/aiApiIntegration.test.ts:332` | `AC-027-21` | Support | Draft/service trả output, không thực hiện confirm; chưa chứng minh popup reload không giữ draft. |
| Redact ID/email và input trong phần dữ liệu, không lộ ra prompt | `ai/privacyService.test.ts:12-147`; `ai/inputValidationService.test.ts:120`; `ai/llmService.test.ts:113`; `ai/aiApiIntegration.test.ts:332` | `AC-027-22` | Direct (Backend) | Email/ID biến thành placeholders; JSON sourceDocument ở user message; không tạo action DB. |
| Filter invalid task/subtask/unknown fields | `ai/aiDraftService.test.ts:172,219`; `ai/aiOutputValidationService.test.ts:61-115` | `AC-027-23` | Direct | Task title sai bị bỏ, unknown properties bị bỏ, task hợp lệ còn lại. |
| AI trả `tasks: []` | `ai/aiApiIntegration.test.ts:477`; `ai/aiDraftService.test.ts:267` | `AC-027-25` | Partial | API trả empty draft; flow thông báo/Review và quota/UI cần Frontend test. |
| LLM lỗi/invalid JSON/response structure | `ai/aiApiIntegration.test.ts:414,433`; `ai/llmService.test.ts:341-410`; `ai/aiDraftService.test.ts:368-410` | `AC-027-26` | Direct (Backend) | HTTP lỗi an toàn và không tạo task. Popup giữ bước nhập là UI. |
| Token bucket: lần thứ 4 bị chặn | `ai/aiApiIntegration.test.ts:450` | `AC-027-27` | Partial | 429 và Retry-After, còn các tình huống qua nhóm/refill cần test liên quan. |
| Empty Confirm | `ai/aiConfirmPostgres.integration.ts:434`; `ai/aiConfirmApiIntegration.test.ts:432` | `AC-027-28` | Direct (Backend) | `tasks: []` -> 400, không INSERT; disable/alert Review UI không kiểm tra. |
| Daily group quota: 3 lượt, fourth 429, rollover | `groups/groupTask.test.ts` (`reserveGroupDraft`); `ai/aiApiIntegration.test.ts:461` | `AC-027-29` | Partial | 3/4 reservations, ngày mới reset, API chặn trước LLM; concurrent thật trên nhiều DB connections và 00:00 UTC+7 chưa được chứng minh. |
| Validation task/subtask và transaction | `ai/aiConfirmService.test.ts:229-446`; `ai/aiConfirmRepo.test.ts:215-513` | `AC-027-15` ... `AC-027-20` | Support | Unit/repo có mock để khoanh vùng lỗi, các case PostgreSQL và HTTP ở trên là bằng chứng chính. |

**Không tự gán:** `AC-027-14` (thao tác trong popup), `AC-027-24` (Proposed), phần UI của `AC-027-25/27/28/29`.

## 5. Tests dùng chung và giới hạn báo cáo

| File | Vai trò | Mapping |
|---|---|---|
| `backend/tests/common/backendUnit.test.ts` | AppError + success response envelope | Unit test kỹ thuật; không gán AC nghiệp vụ cụ thể. |
| `backend/tests/common/backendHttpIntegration.test.ts` | Health, auth, malformed JSON, 404 | HTTP smoke/regression; không gán một AC nghiệp vụ chỉ vì có response 401/404. |
| `backend/tests/ai/documentServiceSmoke.ts` | Document service smoke script | **Không nằm trong** `test:all` (tên không khớp `.test.ts` hoặc `.integration.ts`); không tính vào kết quả 190/190. |

- Các file được lặp ở nhiều feature là **bằng chứng dùng chung**, không phải test chạy nhiều lần hay đếm thêm số test.
- `auth/backendAuthE2e.test.ts` có tên E2E nhưng **mock PostgreSQL**: nên diễn giải là HTTP integration, không phải E2E với database thật.
- `AC-012-3-G` và `AC-012-4-G` là ID riêng, không được gộp với `AC-012-3/4`.
- Mapping này **không tuyên bố coverage 100%**; các trường hợp không được liệt kê nghĩa là chưa xác nhận có test trực tiếp qua lần đọc này.

## 6. Cách chạy và bằng chứng đưa vào PR

```powershell
cd D:\IntroSEProject\Intro-to-SE-Todo-App\backend
$db = ([uri]$env:DATABASE_URL).AbsolutePath.TrimStart('/')
if ($db -ne 'todo_ai_ai_test') { throw 'STOP: incorrect test database' }
$env:RUN_DB_INTEGRATION = '1'
npm.cmd run test:all
npm.cmd run typecheck
```

**PR nên ghi:** “Mapped existing Backend tests to implemented Acceptance Criteria by feature. No claim of complete coverage; UI/Planned criteria excluded from Backend scope. Test suite reported 190/190 PASS locally with test PostgreSQL database.”
