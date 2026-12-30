import type { AuthUser } from "./types";

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  user: AuthUser;
};

export type ForgotPasswordRequest = {
  email: string;
};

export type ForgotPasswordResponse = {
  accepted: true;
};

export type ResetPasswordRequest = {
  token: string;
  password: string;
};

export type ResetPasswordResponse = {
  reset: true;
};

export type RegisterRequest = {
  fullName: string;
  email: string;
  password: string;
};

export type RegisterResponse = {
  registered: true;
  authenticated: boolean;
  user?: AuthUser;
};

type ApiResponse<T = unknown> = {
  status?: number;
  message?: string;
  data?: T | null;
};

type CurrentUserResponse = {
  user: AuthUser;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.email === "string" &&
    typeof value.displayName === "string" &&
    (typeof value.avatarUrl === "string" || value.avatarUrl === null) &&
    (typeof value.username === "string" || value.username === null)
  );
}

async function readApiResponse(response: Response): Promise<ApiResponse | null> {
  try {
    const body: unknown = await response.json();
    return isRecord(body) ? (body as ApiResponse) : null;
  } catch {
    if (response.ok) {
      throw new Error("Could not parse the server response.");
    }
    return null;
  }
}

function responseError(response: Response, body: ApiResponse | null): Error {
  return new Error(
    typeof body?.message === "string"
      ? body.message
      : `The request could not be completed (HTTP ${response.status}).`,
  );
}

export async function loginWithPassword(
  request: LoginRequest,
): Promise<LoginResponse> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const result = await readApiResponse(response);

  if (!response.ok) throw responseError(response, result);
  if (response.status !== 200) {
    throw new Error("The server returned an unexpected sign-in response.");
  }
  if (!isRecord(result?.data) || !isAuthUser(result.data.user)) {
    throw new Error("The sign-in response is missing valid account data.");
  }

  return { user: result.data.user };
}

export async function requestPasswordReset(
  request: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  const response = await fetch("/api/auth/forgot-password", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const result = await readApiResponse(response);

  if (!response.ok) throw responseError(response, result);
  if (
    response.status !== 202 ||
    !isRecord(result?.data) ||
    result.data.accepted !== true
  ) {
    throw new Error("The server did not confirm the password reset request.");
  }
  return { accepted: true };
}

export async function resetPassword(
  request: ResetPasswordRequest,
): Promise<ResetPasswordResponse> {
  const response = await fetch("/api/auth/reset-password", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const result = await readApiResponse(response);

  if (!response.ok) throw responseError(response, result);
  if (
    response.status !== 200 ||
    !isRecord(result?.data) ||
    result.data.reset !== true
  ) {
    throw new Error("The server did not confirm the password reset.");
  }
  return { reset: true };
}

export async function register(
  request: RegisterRequest,
): Promise<RegisterResponse> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const result = await readApiResponse(response);

  if (!response.ok) throw responseError(response, result);
  if (response.status !== 201) {
    throw new Error("The server returned an unexpected registration response.");
  }
  if (!isRecord(result?.data) || result.data.registered !== true) {
    throw new Error("The server did not confirm account registration.");
  }

  const authenticated = result.data.authenticated === true;
  const user =
    isRecord(result.data.user) && isAuthUser(result.data.user)
      ? result.data.user
      : undefined;

  return { registered: true, authenticated, user };
}

export async function verifyEmail(token: string): Promise<boolean> {
  const response = await fetch("/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  const result = await readApiResponse(response);
  if (response.status === 400) return false;
  if (!response.ok) throw responseError(response, result);
  if (!isRecord(result?.data) || result.data.verified !== true) {
    throw new Error("The server did not confirm email verification.");
  }
  return true;
}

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
    throw new Error(result.message || "Unable to change your username.");
  }
  return result.data.user;
}
