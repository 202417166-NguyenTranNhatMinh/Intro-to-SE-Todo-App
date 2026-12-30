import { expect, type Page } from "@playwright/test";

export interface MockAuthUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  username: string | null;
  personalView?: "IMPORTANCE" | "TIME";
}

export interface MockBackendTask {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  importance: "NORMAL" | "IMPORTANT";
  deadline: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  subtasks: { id: string; title: string; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
}

export interface MockGroupTask {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  deadline: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  assignee: { id: string; displayName: string; username: string | null } | null;
  subtasks: { id: string; title: string; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
}

export interface MockApiState {
  user: MockAuthUser | null;
  tasks: MockBackendTask[];
  groupTasks: MockGroupTask[];
  takenUsernames?: string[];
  failForgotPasswordOnce?: boolean;
  failInitialTasksLoadOnce?: boolean;
}

export function getVietnamTodayIso(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function attachRuntimeGuards(
  page: Page,
  options?: { expectedHttpErrorStatuses?: number[] },
) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const expected = options?.expectedHttpErrorStatuses ?? [];

  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    const isExpectedNetworkStatus = expected.some((code) =>
      text.includes(`status of ${code}`),
    );
    if (!isExpectedNetworkStatus) {
      consoleErrors.push(text);
    }
  });

  return {
    assertClean() {
      expect(pageErrors, `Unexpected pageerror(s): ${pageErrors.join("; ")}`).toEqual([]);
      expect(consoleErrors, `Unexpected console.error(s): ${consoleErrors.join("; ")}`).toEqual([]);
    },
  };
}

export async function installPulseFlowApiMock(page: Page, initialState: Partial<MockApiState> = {}) {
  const state: MockApiState = {
    user:
      initialState.user === undefined
        ? {
            id: "10000000-0000-4000-8000-000000000001",
            email: "hang.le@example.com",
            displayName: "Hang Le",
            avatarUrl: null,
            username: "hang_le",
            personalView: "IMPORTANCE",
          }
        : initialState.user,
    tasks: [...(initialState.tasks ?? [])],
    groupTasks: [...(initialState.groupTasks ?? [])],
    takenUsernames: [...(initialState.takenUsernames ?? ["taken_user", "admin"])],
    failForgotPasswordOnce: initialState.failForgotPasswordOnce ?? false,
    failInitialTasksLoadOnce: initialState.failInitialTasksLoadOnce ?? false,
  };

  let seq = 100;
  const pendingRegistrations = new Map<string, string>();

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method();

    const json = (status: number, data: unknown, message = "Success") =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify({ status, message, data }),
      });

    if (pathname === "/api/auth/me" && method === "GET") {
      if (!state.user) return json(401, null, "Authentication required");
      return json(200, { user: state.user });
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      const body = req.postDataJSON() as { email: string; password: string };
      const pendingPassword = pendingRegistrations.get(body.email.trim().toLowerCase());
      if (pendingPassword !== undefined) {
        return body.password === pendingPassword
          ? json(403, null, "Verify your email before signing in.")
          : json(401, null, "Incorrect email or password.");
      }
      if (body.password === "WrongPass!1") {
        return json(401, null, "Incorrect email or password.");
      }
      state.user = {
        id: "10000000-0000-4000-8000-000000000001",
        email: body.email,
        displayName: "Hang Le",
        avatarUrl: null,
        username: "hang_le",
        personalView: "IMPORTANCE",
      };
      return json(200, { user: state.user });
    }

    if (pathname === "/api/auth/register" && method === "POST") {
      const body = req.postDataJSON() as { email: string; password: string };
      const email = body.email.trim().toLowerCase();
      if (email === "existing@example.com" || pendingRegistrations.has(email) || state.user?.email.toLowerCase() === email) {
        return json(409, null, "This email already has an account or a pending registration.");
      }
      pendingRegistrations.set(email, body.password);
      return json(
        201,
        { registered: true, authenticated: false },
        "Verification email sent",
      );
    }

    if (pathname === "/api/auth/forgot-password" && method === "POST") {
      if (state.failForgotPasswordOnce) {
        state.failForgotPasswordOnce = false;
        return json(500, null, "Mail service temporarily down.");
      }
      return json(202, { accepted: true }, "Accepted");
    }

    if (pathname === "/api/auth/reset-password" && method === "POST") {
      const body = req.postDataJSON() as { token: string };
      if (body.token === "expired-token") {
        return json(400, null, "Reset link expired.");
      }
      return json(200, { reset: true });
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      state.user = null;
      return route.fulfill({ status: 204 });
    }

    if (pathname === "/api/users/username-availability" && method === "GET") {
      const candidate = (url.searchParams.get("username") ?? "").toLowerCase();
      return json(200, {
        username: candidate,
        available: !(state.takenUsernames ?? []).includes(candidate),
      });
    }

    if (pathname === "/api/users/me/username" && method === "PATCH") {
      const body = req.postDataJSON() as { username: string };
      if (!state.user) return json(401, null, "Authentication required");
      state.user = { ...state.user, username: body.username.toLowerCase() };
      return json(200, { user: state.user });
    }

    if (pathname === "/api/tasks/personal-view" && method === "PATCH") {
      const body = req.postDataJSON() as { personalView: "IMPORTANCE" | "TIME" };
      if (state.user) state.user = { ...state.user, personalView: body.personalView };
      return json(200, { personalView: body.personalView });
    }

    if (pathname === "/api/tasks" && method === "GET") {
      if (state.failInitialTasksLoadOnce) {
        state.failInitialTasksLoadOnce = false;
        return json(500, null, "Failed to load personal tasks.");
      }
      return json(200, state.tasks);
    }

    if (pathname === "/api/tasks" && method === "POST") {
      const body = req.postDataJSON() as {
        title: string;
        description?: string | null;
        importance?: "NORMAL" | "IMPORTANT";
        deadline?: string | null;
        subtasks?: { title: string; status: "TODO" | "IN_PROGRESS" | "DONE" }[];
      };
      const id = `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
      const nowIso = new Date().toISOString();
      const created: MockBackendTask = {
        id,
        title: body.title,
        description: body.description ?? null,
        status: "TODO",
        importance: body.importance ?? "NORMAL",
        deadline: body.deadline ?? null,
        isOverdue: false,
        createdAt: nowIso,
        updatedAt: nowIso,
        subtasks: (body.subtasks ?? []).map((s, idx) => ({
          id: `00000000-0000-4000-9000-${String(seq * 10 + idx).padStart(12, "0")}`,
          title: s.title,
          status: s.status ?? "TODO",
        })),
      };
      state.tasks = [created, ...state.tasks];
      return json(201, created, "Created");
    }

    if (pathname.startsWith("/api/tasks/") && method === "PATCH") {
      const id = pathname.split("/").pop()!;
      const body = req.postDataJSON() as Partial<MockBackendTask>;
      state.tasks = state.tasks.map((task) => {
        if (task.id !== id) return task;
        return {
          ...task,
          title: body.title ?? task.title,
          description: body.description !== undefined ? body.description : task.description,
          status: body.status ?? task.status,
          importance: body.importance ?? task.importance,
          deadline: body.deadline !== undefined ? body.deadline : task.deadline,
          updatedAt: new Date().toISOString(),
          subtasks: body.subtasks
            ? body.subtasks.map((s, idx) => ({
                id:
                  s.id ??
                  `00000000-0000-4000-9100-${String(++seq * 10 + idx).padStart(12, "0")}`,
                title: s.title,
                status: s.status,
              }))
            : task.subtasks,
        };
      });
      const updated = state.tasks.find((t) => t.id === id);
      return updated ? json(200, updated) : json(404, null, "Not found");
    }

    if (pathname.startsWith("/api/tasks/") && method === "DELETE") {
      const id = pathname.split("/").pop()!;
      state.tasks = state.tasks.filter((t) => t.id !== id);
      return route.fulfill({ status: 204 });
    }

    if (pathname === "/api/users/me/group-tasks/events") {
      return route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
        body: ": connected\n\n",
      });
    }

    if (pathname === "/api/users/me/group-tasks" && method === "GET") {
      return json(200, {
        items: state.groupTasks,
        pagination: { page: 1, limit: 20, total: state.groupTasks.length },
      });
    }

    if (pathname.endsWith("/status") && pathname.startsWith("/api/groups/") && method === "PATCH") {
      const parts = pathname.split("/");
      const taskId = parts[5];
      const body = req.postDataJSON() as { status: "TODO" | "IN_PROGRESS" | "DONE" };
      state.groupTasks = state.groupTasks.map((t) =>
        t.id === taskId ? { ...t, status: body.status } : t,
      );
      const updated = state.groupTasks.find((t) => t.id === taskId);
      return updated ? json(200, updated) : json(404, null, "Not found");
    }

    if (pathname === "/api/invitations/count" && method === "GET") {
      return json(200, { count: 0 });
    }

    if (
      pathname.startsWith("/api/invitations/") &&
      pathname.endsWith("/respond") &&
      method === "POST"
    ) {
      const body = req.postDataJSON() as { action?: string };
      return json(200, {
        groupId: "grp-1",
        groupName: "SE Team 8",
        status: body.action === "reject" ? "REJECTED" : "ACCEPTED",
      });
    }

    return json(404, null, `Unmocked endpoint: ${method} ${pathname}`);
  });

  return state;
}
