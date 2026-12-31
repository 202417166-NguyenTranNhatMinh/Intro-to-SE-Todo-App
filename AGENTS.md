# PulseFlow — Specs & Testing Workflow

Áp dụng cho AI agent và thành viên sửa yêu cầu, chức năng, tài liệu hoặc test trong repository này. Đọc hướng dẫn trước khi thay đổi Specs. Không mở rộng phạm vi ngoài yêu cầu của người dùng.

## 1. Nguồn dữ liệu chuẩn

| Nội dung | Nguồn chuẩn | Cách cập nhật |
|---|---|---|
| Phạm vi V1/Future | `specs/REQ-001-pulseflow-v1.md` và cột Scope trong Requirements Index | Thủ công, giữ thống nhất |
| Định nghĩa US, UC, BR, AC | Các file tương ứng trong `specs/<feature>/`; BR dùng chung trong `specs/shared/task-business-rules.md` | Thủ công |
| Quan hệ UC–US, UC–BR, scope của UC | `specs/requirements-index.md` (cột UC, Scope, US, BR) | Thủ công |
| Quan hệ UC–AC, tên feature/UC | `acceptance-criteria.md`, `use-cases.md` | Script suy ra và cập nhật hai cột sinh tự động trong Requirements Index |
| Quan hệ yêu cầu–test | Nhãn trong tên test và comment AC tại assertion | Script sinh `docs/testing/test-ac-index.md` theo hai chiều |
| Câu hỏi chưa chốt | `open-questions.md` của feature | Liệt kê ngắn, kèm UC/AC/BR liên quan đã tồn tại |
| Nội dung ngoài V1 | `out-of-scope.md` của feature | Thủ công, đồng nhất với REQ-001 |

Không khai báo lại danh sách quan hệ US–UC–BR trong từng file định nghĩa. Không sửa tay các cột sinh tự động trong Requirements Index hoặc toàn bộ Test AC Index. Không tạo thêm index trùng chức năng.

## 2. Quy trình bắt buộc khi thay đổi yêu cầu

### Bước 1 — Phân tích ảnh hưởng (trước khi sửa)

1. Xác định feature, mục tiêu, phạm vi V1/Future và các mã hiện có.
2. Đọc file định nghĩa và tra `specs/requirements-index.md` để tìm UC, US, BR và AC liên quan. Với BR dùng chung, kiểm tra tất cả UC tham chiếu BR đó, kể cả ở feature khác.
3. Tra `docs/testing/test-ac-index.md` theo mã AC/UC/BR để tìm test liên quan. Đọc test thực tế, bao gồm setup, mock, assertion và các trường hợp liên quan không được gắn trực tiếp vào mã đang sửa.
4. Tìm code thực thi, hằng số, validator, API contract, UI, database/migration và tài liệu có liên quan. Không chỉ dựa vào tên test hoặc index.
5. Xác định phần cần thêm/sửa/xóa và phần phải giữ nguyên. Nếu nghiệp vụ chưa rõ, hỏi người dùng hoặc ghi Open Question; không tự chốt quyết định làm thay đổi hành vi.

Nếu người dùng chỉ yêu cầu phân tích hoặc review, dừng ở kết quả phân tích; không chỉnh sửa project.

### Bước 2 — Cập nhật Specs và quan hệ

| Thao tác | Cần làm |
|---|---|
| Sửa nội dung US/UC/BR/AC hiện có | Giữ ID nếu ý nghĩa nhận diện không đổi. Sửa định nghĩa và các yêu cầu liên quan bị ảnh hưởng, không sửa quan hệ nếu quan hệ vẫn đúng. |
| Thêm US hoặc BR | Tạo ID chưa dùng, định nghĩa trong file phù hợp; thêm tham chiếu vào các dòng UC liên quan trong Requirements Index. |
| Thêm UC | Tạo định nghĩa UC, nhóm AC và tiêu chí kiểm chứng; thêm dòng UC với Scope, US, BR vào Requirements Index. Cập nhật REQ-001 nếu phạm vi thay đổi. |
| Thêm AC cho UC hiện có | Thêm AC trong nhóm UC tương ứng tại `acceptance-criteria.md`. Không thêm tay vào cột AC trong index. Viết test hoặc bổ sung assertion thực sự kiểm chứng AC. |
| Sửa quan hệ UC–US hoặc UC–BR | Sửa đúng cột US/BR tại các dòng UC trong Requirements Index. Giữ nguyên các quan hệ không bị ảnh hưởng. |
| Xóa US hoặc BR | Kiểm tra mọi UC và test đang tham chiếu; xóa/thay thế các tham chiếu không còn hợp lệ, xóa định nghĩa nếu thực sự bỏ yêu cầu. Không để US/BR còn tồn tại nhưng không nối UC. |
| Xóa UC | Xử lý các AC thuộc UC, dòng index, phạm vi REQ-001, tài liệu, code và test; giữ lại các US/BR vẫn được UC khác sử dụng. |
| Xóa AC | Xóa định nghĩa, xử lý nhãn/comment và test tương ứng theo nghiệp vụ còn lại; script sẽ loại AC khỏi cột sinh tự động. |
| Đổi ID hoặc chuyển AC sang UC khác | Chỉ thực hiện khi cần. Cập nhật tất cả tham chiếu, link, nhãn test và Open Questions. Không dùng lại ID đã loại bỏ cho yêu cầu khác nếu gây nhầm lẫn lịch sử. |
| Đổi V1/Future | Cập nhật Scope trong Requirements Index, REQ-001, trạng thái AC liên quan và Out of Scope khi cần. Không tuyên bố đã triển khai chỉ vì có Specs hoặc test. |

Giữ định dạng hiện tại để script đọc được:

- US: `- **US-xx** ...`
- UC: `## UC-xxx: ...`
- BR: `### BR-FEATURE-xx`
- AC: `### AC-xxx-n: ...`, nằm trong mục `## UC-xxx: ...` tương ứng. Giữ quy ước hậu tố đang có khi phù hợp.

Mỗi AC nên mô tả một hành vi có thể kiểm chứng, với điều kiện và kết quả rõ ràng; bổ sung luồng lỗi, biên và phân quyền khi liên quan. Không tạo AC trùng chỉ để tăng số lượng test. Không renumber hàng loạt các mã hiện hữu.

### Bước 3 — Cập nhật implementation và tài liệu liên quan

- Thực hiện thay đổi theo Specs đã chốt, giữ nguyên hành vi ngoài phạm vi thay đổi.
- Đồng bộ Backend và Frontend khi thay đổi validation, API, quyền hoặc dữ liệu hiển thị.
- Khi thay đổi schema, cập nhật migration phù hợp, `specs/entity-model.md` và `docs/design/erd.md`; không tự sửa migration đã áp dụng hoặc reset database có dữ liệu.
- Khi thay đổi API, kiểm tra `docs/design/openapi.yaml` và tài liệu API liên quan trong `docs/api/`.
- Cập nhật REQ-001/Open Questions/Out of Scope khi nội dung thay đổi; không thêm feature chưa được chốt vào V1.

### Bước 4 — Cập nhật test

- AC mới: viết test mới hoặc mở rộng assertion hiện có để kiểm chứng hành vi mới. AC thuộc V1 phải có nguồn test phù hợp; Future/proposed có thể chưa có test nếu chưa triển khai.
- AC/BR thay đổi: cập nhật dữ liệu, mock, expected result, boundary và nhãn của các test bị ảnh hưởng. Giữ các assertion vẫn đúng.
- AC bị xóa: không xóa cả test nếu test còn bảo vệ AC khác hoặc kiểm chứng hành vi kỹ thuật có ích. Chỉ bỏ assertion không còn là yêu cầu; giữ tên/nhãn tương ứng hành vi còn lại.
- Thêm test hồi quy cho lỗi được sửa. Không giảm assertion, tăng timeout tùy tiện, skip hoặc biến test thành expected failure chỉ để đạt kết quả pass.
- Chọn tầng test thích hợp: Backend theo feature trong `backend/tests/`; Frontend Unit/Integration/E2E trong `frontend/tests/unit/`, `frontend/tests/integration/`, `frontend/tests/e2e/`. Không mặc định mỗi AC cần đủ mọi tầng. Playwright mock API không chứng minh persistence, transaction hay phân quyền Backend thật.
- Nếu thêm hoặc di chuyển file Backend test, cập nhật các danh sách `test:unit`, `test:integration`, `test:e2e` trong `backend/package.json` để file thuộc đúng một nhóm. Kiểm tra cấu hình runner khi di chuyển file.

Nhãn phải đặt ở đầu tên test và phản ánh assertion thật:

```typescript
it("[AC-027-30] rejects an oversized file before calling the LLM", async () => {
  // assertions
});
```

- Nhiều AC: `[AC-xxx-n][AC-xxx-m]` nếu test thực sự kiểm chứng cả hai.
- Test nhiều bước: gắn comment `// [AC-xxx-n] ...` cạnh assertion tương ứng khi cần truy vết chi tiết.
- `[UC-xxx]` hoặc `[BR-...]`: khi test trực tiếp bảo vệ hành vi ở mức UC/BR nhưng không có AC cụ thể phù hợp.
- `[TECH]`: test kỹ thuật không gắn yêu cầu nghiệp vụ cụ thể; `[SUITE]`: test cha dùng để nhóm các subtest. Không dùng nhãn này để che thiếu AC.
- TODO/FIXME không phải bằng chứng test. Không thêm nhãn AC chỉ để index báo có mapping.

### Bước 5 — Sinh lại index và kiểm tra

Từ thư mục gốc (cài dependencies bằng `npm ci` trong `frontend/` nếu thiếu TypeScript; không thay đổi phiên bản package chỉ để chạy script):

```powershell
node scripts/traceability.mjs --write
node scripts/traceability.mjs --check
```

`--write` giữ các quan hệ UC/Scope/US/BR khai báo thủ công, sinh lại cột Feature / Use Case và AC, chuẩn hóa liên kết và sinh lại Test AC Index từ mã nguồn test. `--check` chỉ kiểm tra, không ghi file.

Nếu script báo lỗi, sửa nguồn dữ liệu chuẩn tương ứng rồi chạy lại. Không sửa tay file sinh tự động hoặc bỏ qua lỗi. Nếu sửa script traceability, chạy thêm `node scripts/traceability.test.mjs`.

Kiểm tra diff: quan hệ không liên quan phải được giữ nguyên; AC V1 mới có test thực sự; không còn mã/link cũ hoặc index lỗi thời. Script chỉ kiểm tra cấu trúc/tham chiếu, không xác nhận quan hệ đúng nghiệp vụ hoặc test đủ coverage.

### Bước 6 — Chạy kiểm thử và báo cáo

Ưu tiên test liên quan, sau đó chạy suite phù hợp với mức ảnh hưởng. Dùng Node version theo cấu hình project. Ví dụ:

```powershell
# Backend — từ backend/
npx tsx --test tests/ai/aiFileApiIntegration.test.ts
npm run typecheck
npm run test:unit
npm run test:integration

# Frontend — từ frontend/
npm run test:typecheck
npm test
npm run test:e2e
```

Backend đầy đủ: `npm run test:all` từ `backend/`. Với test DB thật, chỉ bật `$env:RUN_DB_INTEGRATION = "1"` khi đã xác nhận database test an toàn và cấu hình đúng; không sử dụng production hoặc gửi email/gọi dịch vụ AI thật ngoài yêu cầu. Không đổi cấu hình ứng dụng chỉ để chạy test. Đối với chỉnh sửa tài liệu thuần túy, chạy traceability check và chỉ chạy test ứng dụng khi có ảnh hưởng hành vi.

Nếu không thể chạy test hoặc test bị skip, ghi rõ lý do và lệnh cần chạy. Không suy diễn pass từ kết quả traceability, typecheck hoặc test discovery.

## 3. Ví dụ: thay đổi giới hạn upload AI từ 20 MiB xuống 10 MiB

1. Tra `BR-AI-03` trong Requirements Index, tìm `UC-027` và các AC/US liên quan.
2. Sửa giới hạn trong BR, bước kiểm tra kích thước của UC-027 và `AC-027-30`; giữ các mã/quan hệ nếu không đổi nghiệp vụ nhận diện. Kiểm tra các yêu cầu khác có nhắc giới hạn cũ.
3. Tra `AC-027-30` trong Test AC Index, đọc `backend/tests/ai/aiFileApiIntegration.test.ts` và các test/UI liên quan. Kiểm tra boundary (đúng 10 MiB và vượt giới hạn), không gọi LLM khi bị từ chối.
4. Đồng bộ validation, UI và API docs. Đổi expected result, dữ liệu và tên test liên quan; không đụng test không bị ảnh hưởng.
5. Chạy `--write`, `--check` và các test vừa cập nhật. Đây chỉ là ví dụ quy trình, không phải yêu cầu thay đổi giới hạn hiện tại.

## 4. Checklist trước khi hoàn tất

- [ ] Đã phân tích các mã và phần dự án chịu ảnh hưởng, đúng phạm vi V1/Future.
- [ ] Specs, code, tài liệu và test thống nhất với hành vi được yêu cầu.
- [ ] Quan hệ thủ công nằm đúng một nguồn; các quan hệ không liên quan được giữ nguyên.
- [ ] Test kiểm chứng hành vi mới và các edge case cần thiết, không có nhãn sai hoặc stale.
- [ ] Hai index cập nhật tự động, `--check` thành công; self-test của script pass nếu sửa script.
- [ ] Đã chạy các test phù hợp hoặc ghi rõ phần chưa thể xác minh.
- [ ] Báo cáo cho người dùng: mã yêu cầu/file đã sửa, test và kết quả, giới hạn còn lại.

Không tự commit/push nếu người dùng chưa yêu cầu. Không ghi đè thay đổi có sẵn của thành viên khác.
