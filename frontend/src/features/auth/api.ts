import type { AuthUser } from "./types";

type ApiResponse<T> = { status: number; message: string; data: T | null };
type CurrentUserResponse = { user: AuthUser };

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch("/api/auth/me", {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Could not load your account (HTTP ${response.status}).`);
  }

  let result: ApiResponse<CurrentUserResponse> | null = null;
  try {
    result = (await response.json()) as ApiResponse<CurrentUserResponse>;
  } catch {
    throw new Error("Could not parse account response.");
  }
  if (!result?.data) throw new Error("Account response is missing data.");
  return result.data.user;
}

export function startGoogleLogin() {
  window.location.assign("/api/auth/google");
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Could not sign out (HTTP ${response.status}).`);
  }
}

export async function checkUsernameAvailability(
  username: string,
  signal?: AbortSignal,
): Promise<{ username: string; available: boolean }> {
  const response = await fetch(
    `/api/users/username-availability?username=${encodeURIComponent(username)}`,
    { credentials: "include", signal },
  );
  const result = (await response.json()) as ApiResponse<{
    username: string;
    available: boolean;
  }>;
  if (!response.ok || !result.data)
    throw new Error(result.message || "Could not check username.");
  return result.data;
}

export async function chooseUsername(username: string): Promise<AuthUser> {
  const response = await fetch("/api/users/me/username", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });
  const result = (await response.json()) as ApiResponse<CurrentUserResponse>;
  if (!response.ok || !result.data)
    throw new Error(result.message || "Could not save username.");
  return result.data.user;
}

export async function changeUsername(username: string): Promise<AuthUser> {
  const response = await fetch("/api/users/me/username/change", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });
  const result = (await response.json()) as ApiResponse<CurrentUserResponse>;
  if (!response.ok || !result.data) {
    throw new Error(result.message || "Không thể đổi username.");
  }
  return result.data.user;
}
