import { expect, test, type Page, type Route } from "@playwright/test";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const INVITATION_TOKEN = "a".repeat(64);
const THEME_STORAGE_KEY = `pulseflow:theme:${USER_ID}`;

type User = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  username: string | null;
  createdAt: string;
};

type AccountMockState = {
  user: User;
  availabilityRequests: string[];
  usernameChangeRequests: { username: string }[];
};

const signedInUser: User = {
  id: USER_ID,
  email: "host@example.test",
  displayName: "Host User",
  avatarUrl: null,
  username: "host_user",
  createdAt: "2026-01-01T00:00:00.000Z",
};

function envelope(data: unknown, status = 200, message = "Success") {
  return { status, message, data };
}

async function fulfillJson(
  route: Route,
  data: unknown,
  status = 200,
  message = "Success",
) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(envelope(data, status, message)),
  });
}

async function mockAuthenticatedShell(page: Page, user = signedInUser) {
  await page.route("**/api/auth/me", (route) =>
    fulfillJson(route, { user }),
  );
  await page.route("**/api/tasks", (route) => fulfillJson(route, []));
}

async function setupAccountPage(
  page: Page,
  options: {
    user?: User;
    isUsernameAvailable?: (username: string) => boolean;
    changeStatus?: number;
    changeMessage?: string;
  } = {},
): Promise<AccountMockState> {
  const state: AccountMockState = {
    user: { ...(options.user ?? signedInUser) },
    availabilityRequests: [],
    usernameChangeRequests: [],
  };
  await mockAuthenticatedShell(page, state.user);
  await page.route(
    /\/api\/users\/username-availability(?:\?.*)?$/,
    async (route) => {
      const username = new URL(route.request().url()).searchParams.get("username") ?? "";
      state.availabilityRequests.push(username);
      await fulfillJson(route, {
        username,
        available: options.isUsernameAvailable?.(username) ?? true,
      });
    },
  );
  await page.route("**/api/users/me/username/change", async (route) => {
    const body = route.request().postDataJSON() as { username: string };
    state.usernameChangeRequests.push(body);
    if (options.changeStatus && options.changeStatus !== 200) {
      await fulfillJson(
        route,
        null,
        options.changeStatus,
        options.changeMessage ?? "Could not change username.",
      );
      return;
    }
    state.user = { ...state.user, username: body.username };
    await fulfillJson(route, { user: state.user });
  });
  return state;
}

test("[AC-016-1] Accept invitation submits the action and displays the accepted group", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  let requestBody: unknown;
  await page.route(
    `**/api/invitations/${INVITATION_TOKEN}/respond`,
    async (route) => {
      requestBody = route.request().postDataJSON();
      await fulfillJson(route, {
        groupId: "22222222-2222-4222-8222-222222222222",
        groupName: "Research Team",
        status: "ACCEPTED",
      });
    },
  );

  // When
  await page.goto(`/invitations/${INVITATION_TOKEN}?action=accept`);

  // Then
  await expect(page.getByText("You joined the team")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Research Team", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to My Tasks" }))
    .toHaveAttribute("href", "/personal");
  expect(requestBody).toEqual({ action: "accept" });
});

test("[AC-016-4] Decline invitation submits the action and displays the declined state", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  let requestBody: unknown;
  await page.route(
    `**/api/invitations/${INVITATION_TOKEN}/respond`,
    async (route) => {
      requestBody = route.request().postDataJSON();
      await fulfillJson(route, {
        groupId: "22222222-2222-4222-8222-222222222222",
        groupName: "Research Team",
        status: "REJECTED",
      });
    },
  );

  // When
  await page.goto(`/invitations/${INVITATION_TOKEN}?action=reject`);

  // Then
  await expect(page.getByText("Invitation declined")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Research Team", exact: true }),
  ).toBeVisible();
  expect(requestBody).toEqual({ action: "reject" });
});

test("[AC-016-3] Invalid invitation links show an error and do not call the response API", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  let responseRequests = 0;
  await page.route(/\/api\/invitations\/[^/]+\/respond$/, async (route) => {
    responseRequests += 1;
    await fulfillJson(route, null, 400, "Invalid invitation link.");
  });

  // When
  await page.goto("/invitations/not-a-valid-token?action=accept");

  // Then
  await expect(page.getByRole("heading", { name: "Unable to process invitation" }))
    .toBeVisible();
  await expect(page.getByRole("alert")).toHaveText("Invalid invitation link.");
  expect(responseRequests).toBe(0);
});

test("[AC-016-3] Expired invitation API response is shown without backend-side assertions", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);
  let requestBody: unknown;
  await page.route(
    `**/api/invitations/${INVITATION_TOKEN}/respond`,
    async (route) => {
      requestBody = route.request().postDataJSON();
      await fulfillJson(route, null, 410, "This invitation link has expired.");
    },
  );

  // When
  await page.goto(`/invitations/${INVITATION_TOKEN}?action=accept`);

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "This invitation link has expired.",
  );
  await expect(
    page.getByRole("heading", { name: "Unable to process invitation" }),
  ).toBeVisible();
  expect(requestBody).toEqual({ action: "accept" });
});

test("[AC-003-1][AC-004-2] Profile shows the signed-in user and validates username changes", async ({
  page,
}) => {
  // Given
  const state = await setupAccountPage(page, {
    user: { ...signedInUser, avatarUrl: "/missing-avatar.png" },
    isUsernameAvailable: (username) => username !== "duplicate_name",
  });
  await page.route("**/missing-avatar.png", (route) => route.abort());

  // When
  await page.goto("/profile");

  // Then
  await expect(
    page.getByRole("heading", { name: "My Profile", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Host User", exact: true }))
    .toBeVisible();
  await expect(
    page.getByRole("region", { name: "Host User" }).getByText(
      "host@example.test",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Host User" }).getByText("H", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText("@host_user", { exact: true }).first()).toBeVisible();

  // When
  await page.getByRole("button", { name: "Change Username" }).click();
  const dialog = page.getByRole("dialog", { name: "Change username" });
  const usernameInput = dialog.getByRole("textbox", { name: "New username" });
  const saveButton = dialog.getByRole("button", { name: "Save username" });

  // Then
  await expect(saveButton).toBeDisabled();
  expect(state.availabilityRequests).toHaveLength(0);

  // When
  await usernameInput.fill("bad-name");

  // Then
  await expect(
    dialog.getByText("Use 3–30 letters, numbers, or underscores.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(saveButton).toBeDisabled();
  expect(state.availabilityRequests).toHaveLength(0);

  // When
  await usernameInput.fill("duplicate_name");

  // Then
  await expect(dialog.getByText("Username already taken.")).toBeVisible();
  await expect(saveButton).toBeDisabled();
  expect(state.availabilityRequests).toEqual(["duplicate_name"]);
  expect(state.usernameChangeRequests).toHaveLength(0);
});

test("[AC-004-1] A valid username is normalized, saved, and shown after the dialog closes", async ({
  page,
}) => {
  // Given
  const state = await setupAccountPage(page);
  await page.goto("/profile");
  await page.getByRole("button", { name: "Change Username" }).click();
  const dialog = page.getByRole("dialog", { name: "Change username" });
  const usernameInput = dialog.getByRole("textbox", { name: "New username" });

  // When
  await usernameInput.fill("  New_Handle  ");

  // Then
  await expect(dialog.getByText("Username available.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Save username" }))
    .toBeEnabled();
  expect(state.availabilityRequests).toEqual(["new_handle"]);

  // When
  await dialog.getByRole("button", { name: "Save username" }).click();

  // Then
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("@new_handle", { exact: true }).first())
    .toBeVisible();
  expect(state.usernameChangeRequests).toEqual([{ username: "new_handle" }]);
});

test("[AC-004-3] A mocked username conflict during save keeps the current profile unchanged", async ({
  page,
}) => {
  // Given
  const state = await setupAccountPage(page, {
    changeStatus: 409,
    changeMessage: "Username was just claimed by another user.",
  });
  await page.goto("/profile");
  await page.getByRole("button", { name: "Change Username" }).click();
  const dialog = page.getByRole("dialog", { name: "Change username" });

  // When
  await dialog.getByRole("textbox", { name: "New username" }).fill("new_owner");
  await expect(dialog.getByText("Username available.")).toBeVisible();
  await dialog.getByRole("button", { name: "Save username" }).click();

  // Then
  await expect(
    dialog.getByText("Username was just claimed by another user."),
  ).toBeVisible();
  await expect(dialog).toBeVisible();
  await expect(page.getByText("@host_user", { exact: true }).first())
    .toBeVisible();
  expect(state.usernameChangeRequests).toEqual([{ username: "new_owner" }]);
});

test("[FE-SMOKE][Pending AC] Settings defaults to Light, switches to Dark, and persists after reload", async ({
  page,
}) => {
  // Pending AC: multi-tab behavior, server-side per-user sync, and reset on logout/account switch.
  // Given
  await mockAuthenticatedShell(page);

  // When
  await page.goto("/settings");

  // Then
  await expect(page.getByRole("radio", { name: /Light/ })).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(
    page.getByRole("radio", { name: /System/ }),
  ).toHaveCount(0);

  // When
  await page.getByRole("radio", { name: /Dark/ }).click();

  // Then
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: /Dark/ })).toBeChecked();
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY))
    .toBe("dark");

  // When
  await page.reload();

  // Then
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: /Dark/ })).toBeChecked();
});

test("[FE-SMOKE] Settings reports localStorage write failure but applies the selected theme", async ({
  page,
}) => {
  // Given
  await page.addInitScript((themeKey) => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === themeKey) throw new DOMException("Storage blocked");
      originalSetItem.call(this, key, value);
    };
  }, THEME_STORAGE_KEY);
  await mockAuthenticatedShell(page);
  await page.goto("/settings");

  // When
  await page.getByRole("radio", { name: /Dark/ }).click();

  // Then
  await expect(page.getByRole("alert")).toHaveText(
    "Could not save this theme in your browser.",
  );
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("[FE-SMOKE] HelpDocsPage renders guides and topic/search/FAQ interactions", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);

  // When
  await page.goto("/help");

  // Then
  await expect(
    page.getByRole("heading", { name: "Help & Docs", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Quick Start in 3 Steps" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Feature Guides" }),
  ).toBeVisible();

  // When
  await page.getByRole("button", { name: "Teams & Group Tasks" }).click();

  // Then
  await expect(
    page.getByRole("heading", {
      name: "Teams, Invitations & Host Roles",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Teams & Group Tasks",
    }),
  ).toHaveAttribute("aria-pressed", "true");

  // When
  await page.getByRole("button", { name: "All Topics" }).click();
  const search = page.getByRole("searchbox", {
    name: "Search Help and Docs",
  });
  await search.fill("username");

  // Then
  await expect(
    page.getByRole("heading", {
      name: "Sign In, Username & Profile",
    }),
  ).toBeVisible();
  const usernameFaq = page.getByRole("button", {
    name: "Can I change my @username later without losing my data?",
  });
  await expect(usernameFaq).toBeVisible();
  await usernameFaq.click();
  await expect(usernameFaq).toHaveAttribute("aria-expanded", "true");
});

test("[FE-SMOKE] NotFoundPage shows 404 content and its Open Workspace link navigates to the app", async ({
  page,
}) => {
  // Given
  await mockAuthenticatedShell(page);

  // When
  await page.goto("/non-existent-route-404");

  // Then
  await expect(
    page.getByRole("heading", { name: "Page not found", exact: true }),
  ).toBeVisible();
  const workspaceLink = page.getByRole("link", { name: "Open Workspace" });
  await expect(workspaceLink).toHaveAttribute("href", "/personal");

  // When
  await workspaceLink.click();

  // Then
  await expect(page).toHaveURL(/\/personal$/);
  await expect(
    page.getByRole("main").getByRole("textbox", {
      name: "Quick add a personal task",
    }),
  ).toBeVisible();
});
