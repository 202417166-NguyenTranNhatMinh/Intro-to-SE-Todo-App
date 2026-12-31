import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  changeUsername,
  checkUsernameAvailability,
  chooseUsername,
  getCurrentUser,
  loginWithPassword,
  logout,
  register,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
} from "../../src/features/auth/api";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateNewPassword,
  validatePassword,
} from "../../src/features/auth/validation";
import {
  clearPendingInvitation,
  getPendingInvitation,
  savePendingInvitation,
} from "../../src/features/invitations/pending";

function jsonResponse(status: number, payload: unknown): Response {
  if (status === 204) return new Response(null, { status: 204 });
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("auth validation & helpers (Unit)", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("[TECH] validates email addresses across empty, malformed, oversized, and valid inputs", () => {
    expect(validateEmail("")).toBe("Enter your email address.");
    expect(validateEmail("   ")).toBe("Enter your email address.");
    expect(validateEmail("not-an-email")).toBe("Enter a valid email address.");
    expect(validateEmail("a@b")).toBe("Enter a valid email address.");
    expect(validateEmail(`${"a".repeat(246)}@test.com`)).toBe("Enter a valid email address.");
    expect(validateEmail("  user.name@example.com ")).toBeUndefined();
  });

  it("[TECH] validates password length bounds for sign-in", () => {
    expect(validatePassword("12345")).toBe(`Use at least ${PASSWORD_MIN_LENGTH} characters.`);
    expect(validatePassword("a".repeat(PASSWORD_MAX_LENGTH + 1))).toBe(
      `Use no more than ${PASSWORD_MAX_LENGTH} characters.`,
    );
    expect(validatePassword("123456")).toBeUndefined();
  });

  it("[AC-028-3] enforces uppercase letter and special character rules for new passwords", () => {
    expect(validateNewPassword("Abc!1")).toBe(`Use at least ${PASSWORD_MIN_LENGTH} characters.`);
    expect(validateNewPassword("abcdef!")).toBe("Include at least one uppercase letter.");
    expect(validateNewPassword("Abc123")).toBe("Include at least one special character.");
    expect(validateNewPassword("Abc12 ")).toBe("Include at least one special character.");
    expect(validateNewPassword("Abcde!")).toBeUndefined();
    expect(validateNewPassword("SecurePass!1")).toBeUndefined();
    expect(validateNewPassword("Überpass@1")).toBeUndefined();
  });

  it("[TECH] stores only strictly formatted invitation token paths in sessionStorage", () => {
    const validToken = "a".repeat(64);
    savePendingInvitation(`/invitations/${validToken}?action=accept`);
    expect(getPendingInvitation()).toBe(`/invitations/${validToken}?action=accept`);

    savePendingInvitation("/invitations/invalid-token?action=accept");
    expect(getPendingInvitation()).toBe(`/invitations/${validToken}?action=accept`);

    sessionStorage.setItem("pulseflow_pending_invitation", "https://evil.example/phish");
    expect(getPendingInvitation()).toBeNull();

    savePendingInvitation(`/invitations/${validToken}?action=reject`);
    expect(getPendingInvitation()).toBe(`/invitations/${validToken}?action=reject`);
    clearPendingInvitation();
    expect(getPendingInvitation()).toBeNull();
  });
});

describe("auth API client (Unit)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("[AC-036-1][AC-036-2] returns AuthUser on successful loginWithPassword and throws backend message on 401", async () => {
    const user = {
      id: "u1",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: "hangle",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { user } }))
      .mockResolvedValueOnce(jsonResponse(401, { status: 401, message: "Invalid email or password." }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      loginWithPassword({ email: "hang@example.com", password: "Password!1" }),
    ).resolves.toEqual({ user });
    await expect(
      loginWithPassword({ email: "hang@example.com", password: "WrongPassword" }),
    ).rejects.toThrow("Invalid email or password.");
  });

  it("[AC-028-1] handles register response both with and without immediate session", async () => {
    const user = {
      id: "u2",
      email: "new@example.com",
      displayName: "New User",
      avatarUrl: null,
      username: null,
    };

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          jsonResponse(201, {
            status: 201,
            data: { registered: true, authenticated: true, user },
          }),
        )
        .mockResolvedValueOnce(
          jsonResponse(201, {
            status: 201,
            data: { registered: true, authenticated: false },
          }),
        ),
    );

    await expect(
      register({ fullName: "New User", email: "new@example.com", password: "Password!1" }),
    ).resolves.toEqual({ registered: true, authenticated: true, user });

    await expect(
      register({ fullName: "New User", email: "new@example.com", password: "Password!1" }),
    ).resolves.toEqual({ registered: true, authenticated: false, user: undefined });
  });

  it("[AC-037-1][AC-029-2][AC-035-1][AC-005-1] enforces expected 202/200 envelopes on forgot-password, reset-password, verify-email, me, username & logout", async () => {
    const user = {
      id: "u1",
      email: "hang@example.com",
      displayName: "Hang Le",
      avatarUrl: null,
      username: "hangle",
    };

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse(202, { status: 202, data: { accepted: true } }))
        .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { reset: true } }))
        .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { verified: true } }))
        .mockResolvedValueOnce(jsonResponse(400, { status: 400, message: "Invalid or expired verification link.", data: null }))
        .mockResolvedValueOnce(jsonResponse(500, { status: 500, message: "Verification failed", data: null }))
        .mockResolvedValueOnce(jsonResponse(401, { status: 401, message: "Auth required" }))
        .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { user } }))
        .mockResolvedValueOnce(
          jsonResponse(200, { status: 200, data: { username: "hang_new", available: true } }),
        )
        .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { user: { ...user, username: "hang_new" } } }))
        .mockResolvedValueOnce(jsonResponse(200, { status: 200, data: { user: { ...user, username: "hang_renamed" } } }))
        .mockResolvedValueOnce(jsonResponse(204, null)),
    );

    await expect(requestPasswordReset({ email: "hang@example.com" })).resolves.toEqual({ accepted: true });
    await expect(resetPassword({ token: "tok-123", password: "NewPass!1" })).resolves.toEqual({ reset: true });
    await expect(verifyEmail("a".repeat(64))).resolves.toBe(true);
    await expect(verifyEmail("b".repeat(64))).resolves.toBe(false);
    await expect(verifyEmail("c".repeat(64))).rejects.toThrow("Verification failed");
    await expect(getCurrentUser()).resolves.toBeNull();
    await expect(getCurrentUser()).resolves.toEqual(user);
    await expect(checkUsernameAvailability("hang_new")).resolves.toEqual({
      username: "hang_new",
      available: true,
    });
    expect((await chooseUsername("hang_new")).username).toBe("hang_new");
    expect((await changeUsername("hang_renamed")).username).toBe("hang_renamed");
    await expect(logout()).resolves.toBeUndefined();
  });
});
