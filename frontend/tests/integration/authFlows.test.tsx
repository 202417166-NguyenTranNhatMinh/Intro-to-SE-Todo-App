import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedRoute, useProtectedAuth } from "../../src/app/ProtectedRoute";
import { clearPendingInvitation, savePendingInvitation } from "../../src/features/invitations/pending";
import { ChooseUsernamePage } from "../../src/pages/ChooseUsernamePage";
import { ForgotPasswordPage } from "../../src/pages/ForgotPasswordPage";
import { LandingPage } from "../../src/pages/LandingPage";
import { LoginPage } from "../../src/pages/LoginPage";
import { RegisterPage } from "../../src/pages/RegisterPage";
import { ResetPasswordPage } from "../../src/pages/ResetPasswordPage";
import { VerifyEmailPage } from "../../src/pages/VerifyEmailPage";

function json(status: number, data: unknown, message = "OK"): Response {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify({ status, message, data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function WorkspaceStub() {
  const { user, onSignOut } = useProtectedAuth();
  return (
    <div>
      <h1>Workspace for @{user.username}</h1>
      <button type="button" onClick={onSignOut}>
        Sign out now
      </button>
    </div>
  );
}

describe("Auth pages & ProtectedRoute (Integration)", () => {
  beforeEach(() => {
    clearPendingInvitation();
    window.history.pushState({}, "", "/");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearPendingInvitation();
  });

  it("[TECH] renders LandingPage navigation links to sign in", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText(/Make space for the work that/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "PulseFlow home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Get started" })).toHaveAttribute("href", "/login");
  });

  it("[AC-036-1][AC-036-2] handles auth retry, passwordUpdated notice, validation, invalid credentials, and login success", async () => {
    const user = userEvent.setup();
    const authedUser = {
      id: "user-1",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: "hangle",
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/me") {
        if (fetchMock.mock.calls.length === 1) {
          return json(500, null, "Server unavailable");
        }
        return json(401, null, "Authentication required");
      }
      if (url === "/api/auth/login") {
        return json(200, { user: authedUser }, "Success");
      }
      return json(404, null, "Not found");
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={[{ pathname: "/login", state: { passwordUpdated: true } }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/personal" element={<div>PERSONAL WORKSPACE</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Could not load your account/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText(/Password updated\. Sign in with your new password\./i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter your email address.")).toBeInTheDocument();
    expect(screen.getByText("Use at least 6 characters.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email address"), "hang@example.com");
    await user.type(screen.getByLabelText("Password"), "ValidPass!1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("PERSONAL WORKSPACE")).toBeInTheDocument();
  });

  it("[AC-028-1][AC-028-3][AC-035-1][AC-035-2] validates RegisterPage, renders Check your email, and handles VerifyEmailPage states", async () => {
    const user = userEvent.setup();
    const validToken = "a".repeat(64);
    const expiredToken = "b".repeat(64);
    const errorToken = "c".repeat(64);

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/auth/register") {
        return json(201, { registered: true, authenticated: false }, "Verification email sent");
      }
      if (url === "/api/auth/verify-email") {
        const body = JSON.parse(String(init?.body)) as { token: string };
        if (body.token === validToken) return json(200, { verified: true }, "Email verified");
        if (body.token === expiredToken) return json(400, null, "Invalid or expired verification link.");
        return json(500, null, "Server error");
      }
      return json(404, null);
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>LOGIN PAGE</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Full name"), "Hang Le");
    await user.type(screen.getByLabelText("Email"), "Hang@Example.com");
    await user.type(screen.getByLabelText("Password"), "ValidPass!1");
    await user.type(screen.getByLabelText("Confirm password"), "Mismatch!1");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "ValidPass!1");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByText("hang@example.com")).toBeInTheDocument();
    expect(screen.getByText("Please verify your email to activate your account.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByText(/resend/i)).not.toBeInTheDocument();
    unmount();

    // Malformed token -> expired view without calling backend
    const malformed = render(
      <MemoryRouter initialEntries={["/verify-email#token=short"]}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Link expired or invalid" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register again" })).toHaveAttribute("href", "/register");
    expect(fetchMock).toHaveBeenCalledTimes(1); // Only the register call above
    malformed.unmount();

    // Expired 64-hex token (HTTP 400) -> Register again without resend
    const expired = render(
      <MemoryRouter initialEntries={[`/verify-email#token=${expiredToken}`]}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "Link expired or invalid" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register again" })).toHaveAttribute("href", "/register");
    expect(screen.queryByText(/resend/i)).not.toBeInTheDocument();
    expired.unmount();

    // Server error (HTTP 500) -> retryable error view
    const serverErr = render(
      <MemoryRouter initialEntries={[`/verify-email#token=${errorToken}`]}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "Could not verify email" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
    serverErr.unmount();

    // Valid 64-hex token (HTTP 200) -> Email verified! + Continue to login
    render(
      <MemoryRouter initialEntries={[`/verify-email#token=${validToken}`]}>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "Email verified!" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to login" })).toHaveAttribute("href", "/login");
  });

  it("[AC-029-0][AC-037-1][AC-037-2][AC-029-2] covers ForgotPasswordPage server errors, ResetPasswordPage expired-token & cancel, and valid reset", async () => {
    const user = userEvent.setup();
    let failForgot = true;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/auth/forgot-password") {
          if (failForgot) {
            failForgot = false;
            return json(500, null, "Mail service temporarily down.");
          }
          return json(202, { accepted: true }, "Accepted");
        }
        if (url === "/api/auth/reset-password") {
          const body = JSON.parse(String(init?.body)) as { token: string };
          if (body.token === "expired-token") {
            return json(400, null, "Reset link expired.");
          }
          return json(200, { reset: true }, "OK");
        }
        return json(404, null);
      }),
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={["/forgot-password"]}>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<div>BACK TO LOGIN</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email address"), "hang@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Mail service temporarily down.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(await screen.findByText("Request accepted")).toBeInTheDocument();
    unmount();

    const missingTokenView = render(
      <MemoryRouter initialEntries={["/reset-password"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("This reset link is incomplete")).toBeInTheDocument();
    missingTokenView.unmount();

    const expiredTokenView = render(
      <MemoryRouter initialEntries={["/reset-password?token=expired-token"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/login" element={<div>LOGIN ON CANCEL</div>} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("New password"), "NewPass!123");
    await user.type(screen.getByLabelText("Confirm new password"), "NewPass!123");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("Reset link expired.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/login");
    expiredTokenView.unmount();

    render(
      <MemoryRouter initialEntries={["/reset-password?token=valid-reset-token"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/login" element={<div>LOGIN AFTER RESET</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText("New password"), "NewPass!123");
    await user.type(screen.getByLabelText("Confirm new password"), "NewPass!123");
    await user.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("LOGIN AFTER RESET")).toBeInTheDocument();
  });

  it("[AC-002-1][AC-002-2][AC-002-3][AC-005-1] checks ChooseUsernamePage suggestions, uppercase normalization, sign out, and ProtectedRoute guards", async () => {
    const user = userEvent.setup();
    let currentUser: {
      id: string;
      email: string;
      displayName: string;
      avatarUrl: string | null;
      username: string | null;
    } | null = {
      id: "u-onboard",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: null,
    };
    const submittedUsernames: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url === "/api/auth/me") {
          return currentUser ? json(200, { user: currentUser }) : json(401, null);
        }
        if (url.startsWith("/api/users/username-availability")) {
          const name = new URL(url, "http://localhost:5173").searchParams.get("username");
          return json(200, { username: name, available: name !== "taken_name" });
        }
        if (url === "/api/users/me/username") {
          const body = JSON.parse(String(init?.body)) as { username: string };
          submittedUsernames.push(body.username);
          currentUser = { ...currentUser!, username: body.username };
          return json(200, { user: currentUser });
        }
        if (url === "/api/tasks") return json(200, []);
        if (url === "/api/tasks/personal-view") return json(200, { personalView: "IMPORTANCE" });
        if (url === "/api/auth/logout") {
          currentUser = null;
          return json(204, null);
        }
        return json(404, null);
      }),
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={["/personal"]}>
        <Routes>
          <Route path="/login" element={<div>REDIRECTED LOGIN</div>} />
          <Route path="/choose-username" element={<ChooseUsernamePage />} />
          <Route
            path="/invitations/:token"
            element={<div>INVITATION ACCEPT ROUTE</div>}
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<WorkspaceStub />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Missing username redirects ProtectedRoute -> /choose-username
    expect(await screen.findByRole("heading", { name: "Choose a username" })).toBeInTheDocument();

    // Verify Sign out directly from ChooseUsernamePage returns to /login
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("REDIRECTED LOGIN")).toBeInTheDocument();
    unmount();

    // Restore authenticated onboarding user and verify suggestion chips + lowercase normalization
    currentUser = {
      id: "u-onboard",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: null,
    };

    render(
      <MemoryRouter initialEntries={["/choose-username"]}>
        <Routes>
          <Route path="/login" element={<div>REDIRECTED LOGIN</div>} />
          <Route path="/choose-username" element={<ChooseUsernamePage />} />
          <Route
            path="/invitations/:token"
            element={<div>INVITATION ACCEPT ROUTE</div>}
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<WorkspaceStub />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const input = await screen.findByLabelText("Username");
    await user.type(input, "ab");
    expect(screen.getByText("Invalid username format.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save username" })).toBeDisabled();

    await user.clear(input);
    await user.type(input, "taken_name");
    await waitFor(
      () => expect(screen.getByText("Username already taken")).toBeInTheDocument(),
      { timeout: 2500 },
    );
    expect(screen.getByRole("button", { name: "Save username" })).toBeDisabled();

    // Click suggestion chip -> fills username -> checks availability
    await user.click(screen.getByRole("button", { name: "@hang_le_work" }));
    expect(input).toHaveValue("hang_le_work");
    await waitFor(
      () => expect(screen.getByText("Username available")).toBeInTheDocument(),
      { timeout: 2500 },
    );

    // Also test uppercase input normalized to lowercase (BR-AUTH-06)
    await user.clear(input);
    await user.type(input, "HaNg_Pf_99");
    await waitFor(
      () => expect(screen.getByText("Username available")).toBeInTheDocument(),
      { timeout: 2500 },
    );

    await user.click(screen.getByRole("button", { name: "Save username" }));
    expect(await screen.findByText("Workspace for @hang_pf_99")).toBeInTheDocument();
    expect(submittedUsernames).toEqual(["hang_pf_99"]);

    // Sign out clears session back to /login
    await user.click(screen.getByRole("button", { name: "Sign out now" }));
    expect(await screen.findByText("REDIRECTED LOGIN")).toBeInTheDocument();

    // Pending invitation redirect check when authenticated with username
    currentUser = {
      id: "u-onboard",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: "hang_pf_99",
    };
    const token = "b".repeat(64);
    savePendingInvitation(`/invitations/${token}?action=accept`);

    render(
      <MemoryRouter initialEntries={["/personal"]}>
        <Routes>
          <Route path="/invitations/:token" element={<div>INVITATION ACCEPT ROUTE</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/personal" element={<WorkspaceStub />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText("INVITATION ACCEPT ROUTE")).toBeInTheDocument();
  });
});
