import { expect, test } from "@playwright/test";
import { attachRuntimeGuards, installPulseFlowApiMock } from "./helpers/mockApi";

test.describe("Auth & Route Protection E2E (UC-001, UC-002, UC-005, UC-028, UC-029, UC-035, UC-036, UC-037)", () => {
  test("[TECH] LandingPage navigates cleanly to LoginPage via Get started without runtime errors", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401] });
    await installPulseFlowApiMock(page, { user: null });

    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Make space for the work/i })).toBeVisible();
    await page.getByRole("link", { name: "Get started" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    guards.assertClean();
  });

  test("[AC-002-1][AC-016-2] ProtectedRoute guards unauthenticated, missing-username, and pending-invitation users", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401] });
    await installPulseFlowApiMock(page, { user: null });

    await page.goto("/personal");
    await expect(page).toHaveURL(/\/login$/);

    await installPulseFlowApiMock(page, {
      user: {
        id: "u-no-handle",
        email: "hang@example.com",
        displayName: "Hang Le",
        avatarUrl: null,
        username: null,
        personalView: "IMPORTANCE",
      },
    });
    await page.goto("/personal");
    await expect(page).toHaveURL(/\/choose-username$/);
    await expect(page.getByRole("heading", { name: "Choose a username" })).toBeVisible();

    const inviteToken = "c".repeat(64);
    await installPulseFlowApiMock(page);
    await page.addInitScript((token) => {
      sessionStorage.setItem("pulseflow_pending_invitation", `/invitations/${token}?action=accept`);
    }, inviteToken);
    await page.goto("/personal");
    await expect(page).toHaveURL(new RegExp(`/invitations/${inviteToken}\\?action=accept$`));
    guards.assertClean();
  });

  test("[AC-036-1][AC-036-2][AC-005-1] LoginPage validates inputs, handles wrong password, toggles password, signs in & out", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401] });
    await installPulseFlowApiMock(page, { user: null });
    await page.goto("/login?authError=password");

    await expect(
      page.getByText("This email already uses a password. Sign in with your email and password."),
    ).toBeVisible();

    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await expect(page.getByText("Use at least 6 characters.")).toBeVisible();

    const passwordInput = page.getByLabel("Password", { exact: true });
    await expect(passwordInput).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password", exact: true }).click();
    await expect(passwordInput).toHaveAttribute("type", "text");

    await page.getByLabel("Email address", { exact: true }).fill("hang@example.com");
    await passwordInput.fill("WrongPass!1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Incorrect email or password.")).toBeVisible();

    await passwordInput.fill("ValidPass!1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/personal$/);
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    guards.assertClean();
  });

  test("[AC-028-1][AC-028-2][AC-028-3][AC-028-4] RegisterPage validates form, prevents duplicate email, and shows Check your email", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401, 403, 409] });
    await installPulseFlowApiMock(page, { user: null });
    await page.goto("/register");

    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your full name.")).toBeVisible();

    await page.getByLabel("Full name", { exact: true }).fill("Hang Le");
    await page.getByLabel("Email", { exact: true }).fill("existing@example.com");

    // AC-028-3: Missing uppercase letter & missing special character validation
    await page.getByLabel("Password", { exact: true }).fill("abcdef!");
    await page.getByLabel("Confirm password", { exact: true }).fill("abcdef!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Include at least one uppercase letter.")).toBeVisible();

    await page.getByLabel("Password", { exact: true }).fill("Abc123");
    await page.getByLabel("Confirm password", { exact: true }).fill("Abc123");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Include at least one special character.")).toBeVisible();

    await page.getByLabel("Password", { exact: true }).fill("StrongPass!1");
    await page.getByLabel("Confirm password", { exact: true }).fill("Mismatch!1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Passwords do not match.")).toBeVisible();

    await page.getByLabel("Confirm password", { exact: true }).fill("StrongPass!1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("This email already has an account or a pending registration.")).toBeVisible();

    await page.getByLabel("Email", { exact: true }).fill("hang.autologin@example.com");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect(page.getByText("hang.autologin@example.com", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
    await expect(page.getByText(/resend/i)).toHaveCount(0);

    // Registration must not create a session or allow login before verification.
    await page.getByRole("link", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email address", { exact: true }).fill("hang.autologin@example.com");
    await page.getByLabel("Password", { exact: true }).fill("StrongPass!1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Verify your email before signing in.")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/personal");
    await expect(page).toHaveURL(/\/login$/);
    guards.assertClean();
  });

  test("[AC-029-0][AC-037-1][AC-037-2][AC-029-2] ForgotPasswordPage handles server error & retry; ResetPasswordPage guards missing/expired tokens & Cancel", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [400, 401, 500] });
    await installPulseFlowApiMock(page, { user: null, failForgotPasswordOnce: true });

    await page.goto("/forgot-password");
    await page.getByLabel("Email address", { exact: true }).fill("hang@example.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Mail service temporarily down.")).toBeVisible();

    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Request accepted")).toBeVisible();

    await page.goto("/reset-password");
    await expect(page.getByText("This reset link is incomplete")).toBeVisible();

    // Expired token -> HTTP 400 + Cancel returns to /login (AC-029-0, AC-037-1)
    await page.goto("/reset-password?token=expired-token");
    await page.getByLabel("New password", { exact: true }).fill("UpdatedPass!1");
    await page.getByLabel("Confirm new password", { exact: true }).fill("UpdatedPass!1");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Reset link expired.")).toBeVisible();

    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Valid token flow
    await page.goto("/reset-password?token=valid-reset-token");
    await page.getByLabel("New password", { exact: true }).fill("UpdatedPass!1");
    await page.getByLabel("Confirm new password", { exact: true }).fill("UpdatedPass!1");
    await page.getByRole("button", { name: "Update password" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("Password updated. Sign in with your new password.")).toBeVisible();
    guards.assertClean();
  });

  test("[AC-002-2][AC-002-3][AC-005-1] ChooseUsernamePage checks availability, supports suggestions, uppercase normalization & Sign out", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401] });
    const mockState = await installPulseFlowApiMock(page, {
      user: {
        id: "u-new",
        email: "hang@example.com",
        displayName: "Hang Le",
        avatarUrl: null,
        username: null,
        personalView: "IMPORTANCE",
      },
    });

    await page.goto("/choose-username");
    const input = page.getByRole("textbox", { name: "Username", exact: true });
    const saveBtn = page.getByRole("button", { name: "Save username" });

    await input.fill("ab");
    await expect(page.getByText("Invalid username format.")).toBeVisible();
    await expect(saveBtn).toBeDisabled();

    await input.fill("taken_user");
    await expect(page.getByText("Username already taken")).toBeVisible();
    await expect(saveBtn).toBeDisabled();

    // Suggestion chip fills username and checks availability
    await page.getByRole("button", { name: "@hang_le_work" }).click();
    await expect(input).toHaveValue("hang_le_work");
    await expect(page.getByText("Username available")).toBeVisible();

    // Uppercase characters normalize cleanly (BR-AUTH-06)
    await input.fill("HaNg_E2E_Handle");
    await expect(page.getByText("Username available")).toBeVisible();
    await expect(saveBtn).toBeEnabled();

    await saveBtn.click();
    await expect(page).toHaveURL(/\/personal$/);

    // Re-check Sign out from ChooseUsernamePage directly
    mockState.user = {
      id: "u-new-2",
      email: "other@example.com",
      displayName: "Other User",
      avatarUrl: null,
      username: null,
      personalView: "IMPORTANCE",
    };
    await page.goto("/choose-username");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    guards.assertClean();
  });

  test("[TECH] Responsive Mobile (390x844): LoginPage renders cleanly with no runtime error or horizontal overflow", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page, { expectedHttpErrorStatuses: [401] });
    await page.setViewportSize({ width: 390, height: 844 });
    await installPulseFlowApiMock(page, { user: null });

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(overflow).toBe(true);
    guards.assertClean();
  });
});
