import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute, useProtectedAuth } from "../../src/app/ProtectedRoute";
import { PersonalPage } from "../../src/pages/PersonalPage";

type MockSubtask = { id: string; title: string; status: "TODO" | "IN_PROGRESS" | "DONE" };
type MockTask = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  importance: "NORMAL" | "IMPORTANT";
  deadline: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  subtasks: MockSubtask[];
};

function PersonalRoute() {
  const { user, onSignOut } = useProtectedAuth();
  return <PersonalPage user={user} onSignOut={onSignOut} />;
}

function json(status: number, data: unknown, message = "Success"): Response {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify({ status, message, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("PersonalPage, Overview, ViewPicker, SubtaskRow & DeadlineFields (Integration)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("[AC-006-1][AC-006-5][AC-006-6][AC-007-1][AC-008-1][AC-009-1][AC-010-4][AC-010-8][AC-010-10][AC-011-1][AC-011-2][AC-011-3] completes task CRUD, subtask toggle, view switching, importance toggle, and stats updates", async () => {
    const user = userEvent.setup();
    let savedView: "IMPORTANCE" | "TIME" = "IMPORTANCE";
    let seq = 10;

    let tasks: MockTask[] = [
      {
        id: "task-past",
        title: "Overdue Urgent Task",
        description: "Needs attention",
        status: "TODO",
        importance: "IMPORTANT",
        deadline: "2020-01-10T10:00:00+07:00",
        isOverdue: true,
        createdAt: "2026-12-20T01:00:00Z",
        updatedAt: "2026-12-20T01:00:00Z",
        subtasks: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            title: "Sub-step A",
            status: "TODO",
          },
        ],
      },
      {
        id: "task-future",
        title: "Later Normal Task",
        description: null,
        status: "TODO",
        importance: "NORMAL",
        deadline: "2029-12-31T23:59:00+07:00",
        isOverdue: false,
        createdAt: "2026-12-21T01:00:00Z",
        updatedAt: "2026-12-21T01:00:00Z",
        subtasks: [],
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = init?.method ?? "GET";

      if (url === "/api/auth/me") {
        return json(200, {
          user: {
            id: "u1",
            email: "hang@example.com",
            displayName: "Hang Le",
            avatarUrl: null,
            username: "hangle",
            personalView: savedView,
          },
        });
      }
      if (url === "/api/tasks" && method === "GET") {
        return json(200, tasks);
      }
      if (url === "/api/tasks" && method === "POST") {
        const body = JSON.parse(String(init?.body));
        const created: MockTask = {
          id: `task-${++seq}`,
          title: body.title,
          description: body.description ?? null,
          status: "TODO",
          importance: body.importance ?? "NORMAL",
          deadline: body.deadline ?? null,
          isOverdue: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          subtasks: (body.subtasks ?? []).map((s: { title: string; status: MockSubtask["status"] }, idx: number) => ({
            id: `sub-${seq}-${idx}`,
            title: s.title,
            status: s.status ?? "TODO",
          })),
        };
        tasks = [created, ...tasks];
        return json(201, created, "Created");
      }
      if (url.startsWith("/api/tasks/") && url !== "/api/tasks/personal-view" && method === "PATCH") {
        const taskId = url.split("/").pop()!;
        const body = JSON.parse(String(init?.body));
        tasks = tasks.map((item) => {
          if (item.id !== taskId) return item;
          return {
            ...item,
            title: body.title ?? item.title,
            description: body.description !== undefined ? body.description : item.description,
            status: body.status ?? item.status,
            importance: body.importance ?? item.importance,
            deadline: body.deadline !== undefined ? body.deadline : item.deadline,
            updatedAt: new Date().toISOString(),
            subtasks: body.subtasks
              ? body.subtasks.map((s: { id?: string; title: string; status: MockSubtask["status"] }, idx: number) => ({
                  id: s.id ?? `sub-up-${idx}`,
                  title: s.title,
                  status: s.status,
                }))
              : item.subtasks,
          };
        });
        return json(200, tasks.find((item) => item.id === taskId)!);
      }
      if (url.startsWith("/api/tasks/") && method === "DELETE") {
        const taskId = url.split("/").pop()!;
        tasks = tasks.filter((item) => item.id !== taskId);
        return json(204, null);
      }
      if (url === "/api/tasks/personal-view" && method === "PATCH") {
        const body = JSON.parse(String(init?.body));
        savedView = body.personalView;
        return json(200, { personalView: savedView });
      }
      return json(404, null, "Not found");
    });

    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/personal"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<PersonalRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Overview metrics & Importance groups load cleanly
    expect(await screen.findByText("Overdue Urgent Task")).toBeInTheDocument();
    expect(screen.getByText("Important & Overdue")).toBeInTheDocument();
    expect(screen.getByText("Normal & Not Overdue")).toBeInTheDocument();
    const totalCard = screen.getByText("Total Tasks").closest("article")!;
    expect(within(totalCard).getByText("2")).toBeInTheDocument();

    // [AC-006-5] Quick Add
    // Quick Add creates task due today
    const quickInput = screen.getByLabelText("Quick add a personal task");
    await user.type(quickInput, "Quick Groceries");
    await user.click(screen.getByRole("button", { name: "Quick Add" }));
    expect(await screen.findByText("Quick Groceries")).toBeInTheDocument();

    // [AC-006-1][AC-006-6] Task dialog and date selection
    // Add Task modal: Cancel discards draft, then re-open & use DeadlineFields Choose time + Today + Clear
    await user.click(screen.getByRole("button", { name: /Add Task/i }));
    const cancelDialog = screen.getByRole("dialog", { name: "Add New Task" });
    await user.type(within(cancelDialog).getByLabelText(/Task Title/i), "Draft Discarded");
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Add New Task" })).not.toBeInTheDocument();
    expect(screen.queryByText("Draft Discarded")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Add Task/i }));
    const dialog = screen.getByRole("dialog", { name: "Add New Task" });
    await user.type(within(dialog).getByLabelText(/Task Title/i), "Prepare Final Slides");
    await user.selectOptions(within(dialog).getByLabelText("Importance"), "important");

    // Pick time via DeadlineFields Choose time clock popover, then verify Clear disables time
    await user.click(within(dialog).getByRole("button", { name: "Choose time" }));
    const timePopover = within(dialog).getByLabelText("Choose hours and minutes");
    await user.click(within(timePopover).getByRole("button", { name: "09 hours", hidden: true }));
    await user.click(within(timePopover).getByRole("button", { name: "30 minutes", hidden: true }));
    await user.click(within(timePopover).getByRole("button", { name: "Done", hidden: true }));
    expect(within(dialog).getByLabelText("Deadline Time")).toHaveValue("09:30");

    // Open DeadlineFields calendar popover and click Clear
    const deadlineDateBtn = within(dialog).getByRole("button", { name: "Deadline Date" });
    await user.click(deadlineDateBtn);
    const datePopover = within(dialog).getByLabelText("Deadline Date", {
      selector: '[role="dialog"]',
    });
    expect(datePopover).toHaveAttribute("data-popover-open", "true");
    await user.click(within(datePopover).getByRole("button", { name: "Clear", hidden: true }));
    expect(deadlineDateBtn).toHaveTextContent("dd/mm/yyyy");
    expect(within(dialog).getByLabelText("Deadline Time")).toBeDisabled();

    // [AC-009-1] Subtask creation
    // Add a subtask inside modal
    await user.type(within(dialog).getByLabelText(/Subtasks/i), "Export charts");
    await user.click(within(dialog).getByRole("button", { name: "Add" }));
    await user.click(within(dialog).getByRole("button", { name: "Create Task" }));

    expect(await screen.findByText("Prepare Final Slides")).toBeInTheDocument();
    expect(within(totalCard).getByText("4")).toBeInTheDocument();

    // [AC-009-2][AC-009-3] Subtask toggle
    // Expand subtasks on "Overdue Urgent Task" & toggle SubtaskRow checkbox
    const urgentCard = screen.getByText("Overdue Urgent Task").closest("article")!;
    await user.click(within(urgentCard).getByRole("button", { name: "Expand subtasks" }));
    const subtaskCheckbox = within(urgentCard).getByRole("checkbox", { name: "Sub-step A" });
    await user.click(subtaskCheckbox);
    expect(await within(urgentCard).findByText(/1\/1 subtasks/)).toBeInTheDocument();
    await user.click(within(urgentCard).getByRole("checkbox", { name: "Sub-step A" }));
    expect(await within(urgentCard).findByText(/0\/1 subtasks/)).toBeInTheDocument();
    expect(tasks.find(task => task.title === "Overdue Urgent Task")?.subtasks[0].status).toBe("TODO");

    // [AC-011-1][AC-011-2][AC-011-3][AC-010-10] Complete and reopen
    // AC-011-1..3 & AC-010-10: Change task status via dropdown -> Done moves to Completed, then reopen -> In progress restores Overdue
    await user.selectOptions(
      within(urgentCard).getByLabelText("Task status: Overdue Urgent Task"),
      "completed",
    );
    expect(await screen.findByRole("heading", { name: "Completed" })).toBeInTheDocument();
    await user.selectOptions(
      within(screen.getByText("Overdue Urgent Task").closest("article")!).getByLabelText(
        "Task status: Overdue Urgent Task",
      ),
      "in_progress",
    );
    const reopenedCard = screen.getByText("Overdue Urgent Task").closest("article")!;
    expect(reopenedCard.closest("section")).toHaveTextContent(/Important & Overdue/);

    // [AC-007-1][AC-010-8] Importance changes
    // Edit "Later Normal Task" and toggle importance (☆ Normal -> ★ Important)
    await user.click(
      within(screen.getByText("Later Normal Task").closest("article")!).getByRole("button", {
        name: "☆ Normal",
      }),
    );
    const promotedLaterCard = screen.getByText("Later Normal Task").closest("article")!;
    expect(within(promotedLaterCard).getByRole("button", { name: "★ Important" })).toBeInTheDocument();

    // [AC-007-3] Save edited title
    await user.click(
      within(promotedLaterCard).getByRole("button", { name: "Edit task: Later Normal Task" }),
    );
    const editDialog = screen.getByRole("dialog", { name: "Edit Task" });
    const titleBox = within(editDialog).getByLabelText(/Task Title/i);
    await user.clear(titleBox);
    await user.type(titleBox, "Updated Future Task");
    await user.click(within(editDialog).getByRole("button", { name: "Save Changes" }));
    expect(await screen.findByText("Updated Future Task")).toBeInTheDocument();

    // [AC-010-4] Switch personal view
    // Switch PersonalViewPicker from Importance -> Time
    await user.click(screen.getByRole("button", { name: /View:/i }));
    await user.click(screen.getByRole("button", { name: /Time\s*Sort by deadline/i }));
    expect(await screen.findByText("Open Tasks")).toBeInTheDocument();
    expect(savedView).toBe("TIME");

    // [AC-008-1] Delete task
    // Delete "Quick Groceries"
    const quickCard = screen.getByText("Quick Groceries").closest("article")!;
    await user.click(within(quickCard).getByRole("button", { name: "Delete task: Quick Groceries" }));
    await vi.waitFor(() => {
      expect(screen.queryByText("Quick Groceries")).not.toBeInTheDocument();
    });
  }, 15_000);

  it("[AC-010-1][AC-010-2][AC-010-6][AC-010-7][AC-010-11] sorts Importance vs Time lists accurately without search/filter controls", async () => {
    const user = userEvent.setup();
    let savedView: "IMPORTANCE" | "TIME" = "IMPORTANCE";

    const seededTasks: MockTask[] = [
      {
        id: "n2-later",
        title: "N2 Later",
        description: null,
        status: "TODO",
        importance: "NORMAL",
        deadline: "2029-06-01T12:00:00+07:00",
        isOverdue: false,
        createdAt: "2026-12-01T01:00:00Z",
        updatedAt: "2026-12-01T01:00:00Z",
        subtasks: [],
      },
      {
        id: "n2-none",
        title: "N2 Undated",
        description: null,
        status: "TODO",
        importance: "NORMAL",
        deadline: null,
        isOverdue: false,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        subtasks: [],
      },
      {
        id: "p2",
        title: "P2 Important Future",
        description: null,
        status: "TODO",
        importance: "IMPORTANT",
        deadline: "2029-05-01T12:00:00+07:00",
        isOverdue: false,
        createdAt: "2026-12-02T00:00:00Z",
        updatedAt: "2026-12-02T00:00:00Z",
        subtasks: [],
      },
      {
        id: "n1",
        title: "N1 Normal Overdue",
        description: null,
        status: "TODO",
        importance: "NORMAL",
        deadline: "2020-02-01T12:00:00+07:00",
        isOverdue: true,
        createdAt: "2026-12-03T00:00:00Z",
        updatedAt: "2026-12-03T00:00:00Z",
        subtasks: [],
      },
      {
        id: "p1",
        title: "P1 Important Overdue",
        description: null,
        status: "IN_PROGRESS",
        importance: "IMPORTANT",
        deadline: "2020-01-01T12:00:00+07:00",
        isOverdue: true,
        createdAt: "2026-12-04T00:00:00Z",
        updatedAt: "2026-12-04T00:00:00Z",
        subtasks: [],
      },
      {
        id: "done-old",
        title: "Done Older",
        description: null,
        status: "DONE",
        importance: "NORMAL",
        deadline: "2020-01-05T12:00:00+07:00",
        isOverdue: false,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-30T09:00:00Z",
        subtasks: [],
      },
      {
        id: "done-new",
        title: "Done Newer",
        description: null,
        status: "DONE",
        importance: "IMPORTANT",
        deadline: "2020-01-02T12:00:00+07:00",
        isOverdue: false,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-30T10:00:00Z",
        subtasks: [],
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/auth/me") {
          return json(200, {
            user: {
              id: "u1",
              email: "hang@example.com",
              displayName: "Hang Le",
              avatarUrl: null,
              username: "hangle",
              personalView: savedView,
            },
          });
        }
        if (url === "/api/tasks") return json(200, seededTasks);
        if (url === "/api/tasks/personal-view" && init?.method === "PATCH") {
          savedView = JSON.parse(String(init.body)).personalView;
          return json(200, { personalView: savedView });
        }
        return json(404, null);
      }),
    );

    render(
      <MemoryRouter initialEntries={["/personal"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<PersonalRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("P1 Important Overdue")).toBeInTheDocument();

    // AC-010-11 & BR-TASK-14: No search box or filter control in Personal Tasks
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/search|filter/i)).not.toBeInTheDocument();

    // Importance view section order: P1 -> P2 -> N1 -> N2 -> Completed (BR-TASK-10 & 12)
    const sectionHeadings = Array.from(document.querySelectorAll(".pf-task-group h2")).map(
      (h) => h.textContent,
    );
    expect(sectionHeadings).toEqual([
      "Important & Overdue",
      "Important & Not Overdue",
      "Normal & Overdue",
      "Normal & Not Overdue",
      "Completed",
    ]);

    const titlesByImportance = Array.from(document.querySelectorAll(".pf-task-card .pf-task-title")).map(
      (el) => el.textContent,
    );
    expect(titlesByImportance).toEqual([
      "P1 Important Overdue",
      "P2 Important Future",
      "N1 Normal Overdue",
      "N2 Later",
      "N2 Undated",
      "Done Newer",
      "Done Older",
    ]);

    // Switch to Time view -> ordered purely by deadline asc (undated last), Done sorted by updatedAt desc
    await user.click(screen.getByRole("button", { name: /View:/i }));
    await user.click(screen.getByRole("button", { name: /Time\s*Sort by deadline/i }));
    expect(await screen.findByText("Open Tasks")).toBeInTheDocument();

    const titlesByTime = Array.from(document.querySelectorAll(".pf-task-card .pf-task-title")).map(
      (el) => el.textContent,
    );
    expect(titlesByTime).toEqual([
      "P1 Important Overdue",
      "N1 Normal Overdue",
      "P2 Important Future",
      "N2 Later",
      "N2 Undated",
      "Done Newer",
      "Done Older",
    ]);
  });

  it("[AC-010-9] reopens a completed task in deadline order in Time view", async () => {
    const user = userEvent.setup();
    const base = {
      description: null, importance: "NORMAL" as const, isOverdue: false,
      createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z", subtasks: [],
    };
    let tasks: MockTask[] = [
      { ...base, id: "early", title: "Early open", status: "TODO", deadline: "2029-12-01T12:00:00+07:00" },
      { ...base, id: "middle", title: "Middle completed", status: "DONE", deadline: "2029-12-03T12:00:00+07:00" },
      { ...base, id: "late", title: "Late open", status: "TODO", deadline: "2029-12-10T12:00:00+07:00" },
    ];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/auth/me") return json(200, { user: {
        id: "u1", email: "hang@example.com", displayName: "Hang Le", avatarUrl: null,
        username: "hangle", personalView: "TIME",
      } });
      if (url === "/api/tasks") return json(200, tasks);
      if (url === "/api/tasks/middle" && init?.method === "PATCH") {
        tasks = tasks.map(task => task.id === "middle" ? { ...task, ...JSON.parse(String(init.body)) } : task);
        return json(200, tasks.find(task => task.id === "middle"));
      }
      return json(404, null);
    }));
    render(<MemoryRouter initialEntries={["/personal"]}>
      <Routes><Route element={<ProtectedRoute />}><Route path="/personal" element={<PersonalRoute />} /></Route></Routes>
    </MemoryRouter>);
    const card = (await screen.findByText("Middle completed")).closest("article")!;
    await user.selectOptions(within(card).getByLabelText("Task status: Middle completed"), "todo");
    await vi.waitFor(() => {
      expect(Array.from(document.querySelectorAll(".pf-task-card .pf-task-title")).map(el => el.textContent))
        .toEqual(["Early open", "Middle completed", "Late open"]);
    });
  });

  it("[UC-006][UC-007][UC-008][UC-010] recovers from initial Error via Retry, renders Empty state, and alerts cleanly on CRUD API failures", async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    let loadAttempt = 0;
    let shouldFailMutation = false;

    let tasks: MockTask[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        const method = init?.method ?? "GET";

        if (url === "/api/auth/me") {
          return json(200, {
            user: {
              id: "u1",
              email: "hang@example.com",
              displayName: "Hang Le",
              avatarUrl: null,
              username: "hangle",
              personalView: "IMPORTANCE",
            },
          });
        }
        if (url === "/api/tasks" && method === "GET") {
          loadAttempt++;
          if (loadAttempt === 1) return json(500, null, "Failed to load personal tasks.");
          return json(200, tasks);
        }
        if (url === "/api/tasks" && method === "POST") {
          if (shouldFailMutation) return json(500, null, "Create failed on server.");
          const body = JSON.parse(String(init?.body));
          const created: MockTask = {
            id: "t-ok",
            title: body.title,
            description: null,
            status: "TODO",
            importance: "NORMAL",
            deadline: body.deadline ?? null,
            isOverdue: false,
            createdAt: "2026-12-30T00:00:00Z",
            updatedAt: "2026-12-30T00:00:00Z",
            subtasks: [],
          };
          tasks = [created];
          return json(201, created, "Created");
        }
        if (url.startsWith("/api/tasks/") && (method === "PATCH" || method === "DELETE")) {
          if (shouldFailMutation) {
            return json(
              500,
              null,
              method === "DELETE" ? "Delete failed on server." : "Update failed on server.",
            );
          }
        }
        return json(404, null);
      }),
    );

    render(
      <MemoryRouter initialEntries={["/personal"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<PersonalRoute />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // [AC-010-12] Error state -> Retry -> Empty state
    expect(await screen.findByText("Failed to load personal tasks.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No personal tasks yet.")).toBeInTheDocument();

    // Quick Add failure alerts without adding item
    shouldFailMutation = true;
    await user.type(screen.getByLabelText("Quick add a personal task"), "Should Fail");
    await user.click(screen.getByRole("button", { name: "Quick Add" }));
    await vi.waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Create failed on server."));
    expect(screen.queryByText("Should Fail")).not.toBeInTheDocument();

    // Succeed creation, then fail Edit & Delete -> existing item stays intact
    shouldFailMutation = false;
    await user.type(screen.getByLabelText("Quick add a personal task"), "Stable Task");
    await user.click(screen.getByRole("button", { name: "Quick Add" }));
    expect(await screen.findByText("Stable Task")).toBeInTheDocument();

    shouldFailMutation = true;
    await user.click(screen.getByRole("button", { name: "Edit task: Stable Task" }));
    const editModal = screen.getByRole("dialog", { name: "Edit Task" });
    await user.clear(within(editModal).getByLabelText(/Task Title/i));
    await user.type(within(editModal).getByLabelText(/Task Title/i), "Failed Rename");
    await user.click(within(editModal).getByRole("button", { name: "Save Changes" }));
    await vi.waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Update failed on server."));
    expect(screen.getByText("Stable Task")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete task: Stable Task" }));
    await vi.waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Delete failed on server."));
    expect(screen.getByText("Stable Task")).toBeInTheDocument();
  });
});
