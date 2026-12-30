# Frontend Test Scenarios — Authentication, Personal Tasks & Personal Calendar

**Scope:** Authentication & Route Protection, Personal Tasks Management, Personal Calendar.  
**Reference Branch:** `develop` (`fb82201`) · **Test Branch:** `test/frontend-personal-auth`  
**Testing Stack:**
- **Unit & Integration Tests:** Vitest + React Testing Library + jsdom (`frontend/tests/unit/`, `frontend/tests/integration/`)
- **End-to-End (E2E) Tests:** Playwright on Chromium (`frontend/tests/e2e/auth.spec.ts`, `frontend/tests/e2e/personal-tasks.spec.ts`, `frontend/tests/e2e/calendar.spec.ts`) with `attachRuntimeGuards` (`0 pageerror`, `0 console.error` outside intentional HTTP error negative tests) and deterministic API mocking via `page.route` (running alongside `frontend/tests/e2e/email-verification.spec.ts` from `develop` PR #48).

---

## 1. Test Coverage Summary (for Presentation Slides)

| Feature Area | Unit Tests | Integration Tests | E2E Tests (Playwright) | Total Test Cases |
|---|---:|---:|---:|---:|
| **Authentication & Routing** (`LandingPage`, `LoginPage`, `RegisterPage`, `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `ChooseUsernamePage`, `ProtectedRoute`) | 7 | 5 | 7 *(+3 in `email-verification.spec.ts` from `develop`)* | **19** |
| **Personal Tasks** (`PersonalPage`, `SubtaskRow`, `DeadlineFields`, `PersonalOverview`, `PersonalViewPicker`, `useTaskDeadlineClock`) | 4 | 3 | 3 *(includes 1 `test.fail` catching pre-existing 390px CSS overflow)* | **10** |
| **Personal Calendar** (`CalendarPage`, `CalendarControlsBar`, `TimeBlockGrid`, `MiniMonthCalendar`, `CalendarTaskDialogs`, `TimeBlockModal`, `UnscheduledTasksCard`) | 4 | 3 | 3 | **10** |
| **Total** | **15** | **11** | **13** | **39** |

---

## 2. Intentional Exclusions (Aligned with `develop`)

The following items appeared in older outlines but are **excluded rather than mocked as fake tests** because they are not implemented on `develop` (`fb82201`) or conflict with the current specification:

1. **Personal AI Sort (`useAiSort` & `frontend/tests/e2e/ai-sort.spec.ts`):** All files in `frontend/src/features/ai-sort/` (`api.ts`, `types.ts`, `hooks/useAiSort.ts`) are currently empty `0-byte` placeholders. Per `README.md` and [specs/ai-feature/use-cases.md](../../specs/ai-feature/use-cases.md), the AI feature implemented on `develop` is `UC-027` (AI Task Suggestion for Group Host via `AiTaskSuggestionModal`), not Personal Mode AI Sort.
2. **Manual Task Reordering (`useReorderTasks`) & Personal Search/Filtering:** `frontend/src/features/tasks/hooks/useReorderTasks.ts` is currently an empty `0-byte` file. Additionally, [BR-TASK-14](../../specs/personal-feature/business-rules.md) and [AC-010-11](../../specs/personal-feature/acceptance-criteria.md#ac-010-11-danh-sách-cá-nhân-không-có-lọc-và-tìm-kiếm) explicitly state that the Personal Tasks list has no filter or search bar—only view mode switching between `View: Importance` and `View: Time` (`PersonalViewPicker`).
3. **Direct Completion Toggle on `CalendarPage` Grid (`Day/Week/Month`):** Per [AC-012-3](../../specs/personal-feature/acceptance-criteria.md#ac-012-3-xem-chi-tiết-chỉ-đọc), items rendered on `CalendarPage` open a read-only `Task details` dialog (`To make changes, open My Tasks.`). Accordingly, status synchronization from `My Tasks` to `Calendar` is tested end-to-end per [AC-012-2](../../specs/personal-feature/acceptance-criteria.md#ac-012-2-đồng-bộ-với-my-tasks), while `TimeBlockGrid` (`viewMode="schedule"`), `TimeBlockModal`, and `UnscheduledTasksCard` (not yet wired into `CalendarPage`) are covered separately at the Integration tier.

> **Pre-existing UI Defect Noted in Responsive Mobile Testing (`390×844`):**  
> `/login` and `/calendar` render without horizontal overflow at `390×844`, and `/personal` passes cleanly at Tablet `768×1024`; however, `/personal` overflows horizontally at `390×844` (`scrollWidth = 449 > clientWidth = 390` on the latest run) because production CSS (`PersonalPage.css`) does not yet constrain `.pf-quick-add-row` / `.pf-stats-grid` on narrow viewports. Test case #13 in `frontend/tests/e2e/personal-tasks.spec.ts` (`1/13` E2E tests) retains `test.fail()` (without modifying production CSS) to track this defect; **once the team fixes `PersonalPage.css`, remove `test.fail()` so this test becomes a normal regression guard.**

---

## 3. Unit Test Scenarios (`frontend/tests/unit/`)

| TC ID | Spec Ref (UC/AC/BR) | File | Function / Hook Under Test | Scenario & Expected Result |
|---|---|---|---|---|
| UT-AUTH-01 | `BR-AUTH-01`, `UC-028` | `authValidation.test.ts` | `validateEmail` | Rejects empty input, whitespace, invalid format (`a@b`), and length > 254 chars; trims valid emails |
| UT-AUTH-02 | `BR-AUTH-01`, `UC-028` | `authValidation.test.ts` | `validatePassword` | Enforces login password length boundaries of `6–128` characters |
| UT-AUTH-03 | `AC-028-3`, `BR-AUTH-01` | `authValidation.test.ts` | `validateNewPassword` | Accepts `Abcde!`, `Überpass@1` (Unicode uppercase); rejects `Abc!1`, `abcdef!`, `Abc123`, `Abc12 ` (spaces do not count as special characters) |
| UT-AUTH-04 | `UC-016` / Guard | `authValidation.test.ts` | `pending.ts` | Persists only `/invitations/<64-hex>?action=accept\|reject` paths in `sessionStorage`, rejecting malformed/malicious URLs |
| UT-AUTH-05..07 | `AC-001-5`, `AC-028-1`, `AC-028-4`, `AC-029-2` | `authValidation.test.ts` | `features/auth/api.ts` | Verifies HTTP `200/201/202/204/400/401/500` contracts for login, register, verify-email, forgot/reset password, `/me`, username & logout |
| UT-PER-01 | `AC-006-3`, `AC-010-5`, `AC-010-6` | `personalTasksUtils.test.ts` | `evaluateTaskTiming`, `getTodayDateString` | Evaluates overdue status in `+07:00`; `completed` tasks or tasks without deadlines always have `isOverdue: false` |
| UT-PER-02 | `UC-006`, `UC-009`, `UC-011` | `personalTasksUtils.test.ts` | `toBackendStatus`, `mapTask` | Maps `TODO/IN_PROGRESS/DONE` and converts UTC deadlines to `Asia/Ho_Chi_Minh` |
| UT-PER-03 | `AC-006-1`, `AC-010-4`, `BR-TASK-09` | `personalTasksUtils.test.ts` | `createPersonalTask`, `patchPersonalTask`, `getSavedViewMode`, `saveViewMode` | Sends `+07:00` payloads, retains only persisted subtask UUIDs, and saves `IMPORTANCE/TIME` view mode |
| UT-PER-04 | `AC-010-5`, `BR-TASK-13` | `personalTasksUtils.test.ts` | `useTaskDeadlineClock` | Advances fake timers past `14:30+07:00` and triggers window `focus` → task flips automatically to `isOverdue: true` |
| UT-CAL-01 | `UC-012` | `calendarUtils.test.ts` | `addDays`, `addMonths` | Adds/subtracts across year boundaries and clamps month-ends (`31/01 → 28/02` or `29/02` in leap years) |
| UT-CAL-02 | `UC-012` | `calendarUtils.test.ts` | `getWeekStartMonday`, `getWeekDays`, `getMonthCalendarCells` | Starts weeks on Monday; month grid always generates 42 day cells |
| UT-CAL-03 | `UC-012` | `calendarUtils.test.ts` | `formatTime12h`, `formatRangeHeading`, `formatLongDate` | Formats `12h` times, `9–11a` ranges, `Wednesday, Dec 30, 2026`, and `Today •` / `This Week` headings |
| UT-CAL-04 | `TimeBlockGrid` | `calendarUtils.test.ts` | `layoutDayTimeBlocks`, `findOverlappingBlock`, `findNextFreeSlot` | Splits overlapping blocks into side-by-side columns (`columnCount: 2`) and locates the `10:00` free slot |

---

## 4. Integration Test Scenarios (`frontend/tests/integration/`)

| TC ID | Spec Ref (UC/AC/BR) | File | Integrated Components | Test Scenario & Expected Result |
|---|---|---|---|---|
| IT-AUTH-01 | `UC-001`, `UC-028` | `authFlows.test.tsx` | `LandingPage` + Router | Renders hero heading and links `Get started` to `/login` |
| IT-AUTH-02 | `AC-028-1`, `UC-001` | `authFlows.test.tsx` | `LoginPage` + `LoginForm` + `useAuth` | Recovers from `/api/auth/me` error via `Try again`; shows `Password updated` banner; validates empty fields; signs in to `/personal` |
| IT-AUTH-03 | `AC-028-2..4`, `BR-AUTH-09` | `authFlows.test.tsx` | `RegisterPage` + `VerifyEmailPage` | Reports name/email/password mismatch errors; renders `Check your email` (lowercase address, `Back to sign in`, no resend); verifies `VerifyEmailPage` malformed/expired (`400`), server error (`500`), and `Email verified!` (`200`) states |
| IT-AUTH-04 | `UC-029`, `AC-029-0..4` | `authFlows.test.tsx` | `ForgotPasswordPage` + `ResetPasswordPage` | Handles `500` error then retries `202 Accepted`; blocks missing token & `expired-token` (`400`); supports `Cancel` to `/login` and valid reset |
| IT-AUTH-05 | `UC-002`, `AC-002-1..3`, `AC-005-1`, `BR-AUTH-06` | `authFlows.test.tsx` | `ChooseUsernamePage` + `ProtectedRoute` | Redirects missing username to `/choose-username`; supports `Sign out`; validates short/taken names, suggestion chip `@hang_le_work`, lowercase normalization, and pending invite guard |
| IT-PER-01 | `UC-006..UC-011`, `AC-010-8..10`, `AC-011-1..3` | `personalTasksFlow.test.tsx` | `PersonalPage` + `TasksProvider` + `PersonalOverview` + `PersonalViewPicker` + `DeadlineFields` + `SubtaskRow` | Quick Add; modal `Cancel`; `DeadlineFields` (`Choose time` + `Clear`); `SubtaskRow` toggle; `Done → Completed → In progress`; `☆ Normal → ★ Important` toggle; view switch & Delete |
| IT-PER-02 | `AC-010-1/2/6/7/11`, `BR-TASK-10..14` | `personalTasksFlow.test.tsx` | `PersonalPage` + `useTasks` + `PersonalViewPicker` | Verifies absence of search/filter (`AC-010-11`), `P1 → P2 → N1 → N2 → Completed` ordering (`Importance`), ascending deadline ordering (`Time`), and most-recently-updated `Done` first |
| IT-PER-03 | `UC-006..UC-010` | `personalTasksFlow.test.tsx` | `PersonalPage` + `TasksContext` | Recovers from load error via `Retry` → `No personal tasks yet.`; fires `window.alert` and preserves UI state when Create/Edit/Delete returns `500` |
| IT-CAL-01 | `UC-012`, `AC-012-3/5/6`, `AC-012-3-G` | `calendarFlow.test.tsx` | `CalendarPage` + `CalendarControlsBar` + `TimeBlockGrid` + `MiniMonthCalendar` + `CalendarTaskDialogs` | Combines personal + group tasks; switches `Month`/`Day`; opens/closes read-only `Task details` (personal & `Open in team`); cancels/creates task from `New Task`; navigates `Next/Previous/Today` and empty `MiniMonthCalendar` date |
| IT-CAL-02 | `AC-012-1`, `AC-012-4`, `AC-012-5` | `calendarFlow.test.tsx` | `CalendarPage` + `CalendarDayTasks` | Recovers calendar load error via `Try again`; excludes undated tasks; opens `View all` (`CalendarDayTasks`) when > 3 tasks share an hour and opens task details |
| IT-CAL-03 | `UC-012` (Isolated UI) | `calendarFlow.test.tsx` | `TimeBlockModal`, `UnscheduledTasksCard`, `TimeBlockGrid` (`schedule`) | Isolated tests for `UnscheduledTasksCard` (`error/retry`, `+ Block`, task toggle), `TimeBlockModal` (`Delete Block`, Focus Shield overlap warning, Meet URL validation), and `schedule` view checkbox toggle |

---

## 5. E2E Test Scenarios with Playwright (`frontend/tests/e2e/`)

| TC ID | Spec Ref (UC/AC/BR) | File | Chromium Test Flow | Expected Result & Runtime Guards |
|---|---|---|---|---|
| E2E-AUTH-01 | `UC-001` | `auth.spec.ts` | `LandingPage` → click `Get started` | Navigates cleanly to `/login`, `0 pageerror`, `0 console.error` |
| E2E-AUTH-02 | `AC-002-1`, `UC-005`, `UC-016` | `auth.spec.ts` | `ProtectedRoute` guards unauthenticated / missing-username / pending-invitation states | Redirects accurately to `/login`, `/choose-username`, `/invitations/:token?action=accept` |
| E2E-AUTH-03 | `AC-028-1`, `AC-005-1` | `auth.spec.ts` | `LoginPage` (`?authError=password`, empty validation, `Show password`, invalid credentials, login & sign out) | Toggles password visibility, shows `401` error, signs in to `/personal`, signs out to `/login` |
| E2E-AUTH-04 | `AC-028-2..4`, `BR-AUTH-09` | `auth.spec.ts` | `RegisterPage` (empty validation, missing uppercase/special char, confirm mismatch, duplicate email `409`, successful sign-up) | Shows exact error messages and transitions to `Check your email` with `Back to sign in` and no resend action |
| E2E-AUTH-05 | `UC-029`, `AC-029-0..2` | `auth.spec.ts` | `ForgotPasswordPage` (`500` → retry `202`) & `ResetPasswordPage` (missing token, `expired-token`, `Cancel`, valid reset) | Reports expired link error, `Cancel` returns to `/login`, reset succeeds with notice |
| E2E-AUTH-06 | `UC-002`, `AC-002-2..3`, `BR-AUTH-06` | `auth.spec.ts` | `ChooseUsernamePage` (too short, taken, suggestion chip `@hang_le_work`, uppercase normalization, direct `Sign out`) | Disables submit when invalid, saves lowercase username to `/personal`, signs out to `/login` |
| E2E-AUTH-07 | Responsive | `auth.spec.ts` | Mobile `390×844` on `/login` | Full form visible, `scrollWidth <= clientWidth`, `0 pageerror` |
| E2E-PER-01 | `UC-006..UC-011`, `AC-010-4/11` | `personal-tasks.spec.ts` | Quick Add; modal `Cancel`; create task with `DeadlineFields` (`Today` + `Choose time`); toggle `SubtaskRow`; `Done → reopen Overdue`; `View: Time` + reload; edit & delete; assert all 4 `PersonalOverview` stat cards across mutations | No search/filter controls (`AC-010-11`), stats cards stay synchronized, preserves `View: Time` across `page.reload()`, `0 pageerror` |
| E2E-PER-02 | `UC-010` + Responsive | `personal-tasks.spec.ts` | `/personal` `500` error → `Retry` → `No personal tasks yet.` → Quick Add at `390×844` + Tablet `768×1024` check | Flows succeed on mobile and Tablet `768×1024` passes `scrollWidth <= clientWidth` |
| E2E-PER-03 | Defect Detector | `personal-tasks.spec.ts` | Horizontal overflow check on `/personal` at `390×844` (`test.fail`) | Tracks pre-existing CSS overflow (`scrollWidth = 449 > 390`) without editing production CSS |
| E2E-CAL-01 | `UC-012`, `AC-012-1..6`, `AC-012-3-G` | `calendar.spec.ts` | Hides undated items; `Overdue` styling; `Next/Today` controls; empty `MiniMonthCalendar` cell click; `Month/Day` + `Task details`; create/cancel `New Task`; sync `My Tasks → Calendar` | Reflects `1Done` immediately upon returning to `/calendar`, `0 pageerror`, `0 console.error` |
| E2E-CAL-02 | `AC-012-4` | `calendar.spec.ts` | `View all` (`CalendarDayTasks`) in `Week` (`23:00–23:59`) & `Month` views with 4 tasks in the same slot/day → open `Task details` | Lists `4 tasks due`, opens `Task details`, returns to `CalendarDayTasks` on `Escape`, `0 pageerror` |
| E2E-CAL-03 | Responsive | `calendar.spec.ts` | Mobile `390×844` on `/calendar` | `Personal Calendar` & `Day at a glance` render cleanly, `scrollWidth <= clientWidth`, `0 pageerror` |

---

## 6. Test Commands (run from `frontend/`)

```bash
# 1. Unit Tests (15 cases)
npm run test:unit

# 2. Integration Tests (11 cases)
npm run test:integration

# 3. All Unit + Integration Tests (26 cases)
npm test

# 4. E2E Tests on Chromium (16 cases total: 13 in this PR + 3 in email-verification.spec.ts)
npm run test:e2e -- --reporter=list

# 5. TypeScript & Vite production build check
npm run build
```
