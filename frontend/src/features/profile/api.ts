import { logout } from "../auth/api";
import type { AuthUser } from "../auth/types";

export type UpdateProfilePayload = {
  displayName: string;
  avatarUrl: string | null;
};

export type ProfileResult = {
  user: AuthUser;
  mode: "backend" | "fallback";
};

type ApiEnvelope<T> = {
  status?: number;
  message?: string;
  data?: T;
};

const OVERRIDE_STORAGE_KEY = "pulseflow_profile_fallback_overrides";

function unwrapUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null;

  const root = raw as ApiEnvelope<{ user?: Partial<AuthUser> } & Partial<AuthUser>> & {
    user?: Partial<AuthUser>;
  };

  const candidate = (root.data?.user ?? root.user ?? root.data ?? root) as Partial<AuthUser>;

  if (candidate && typeof candidate.id === "string" && typeof candidate.email === "string") {
    return {
      id: candidate.id,
      email: candidate.email,
      displayName: candidate.displayName ?? candidate.email,
      avatarUrl: candidate.avatarUrl ?? null,
      username: candidate.username ?? null,
      createdAt: candidate.createdAt ?? null,
    };
  }

  return null;
}

function readOverrides(): Record<string, UpdateProfilePayload> {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UpdateProfilePayload>) : {};
  } catch {
    return {};
  }
}

function writeOverride(userId: string, patch: UpdateProfilePayload): void {
  try {
    const current = readOverrides();
    current[userId] = patch;
    localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(current));
  } catch {
  }
}

function removeOverride(userId: string): void {
  try {
    const current = readOverrides();
    if (userId in current) {
      delete current[userId];
      localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(current));
    }
  } catch {
  }
}

export async function fetchMyProfile(): Promise<ProfileResult | null> {
  const response = await fetch("/api/auth/me", {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Không thể tải thông tin tài khoản (HTTP ${response.status}).`);
  }

  const raw = await response.json();
  const user = unwrapUser(raw);

  if (!user) {
    throw new Error("Dữ liệu người dùng trả về từ máy chủ không hợp lệ.");
  }

  const savedPatch = readOverrides()[user.id];
  if (savedPatch) {
    return {
      user: {
        ...user,
        displayName: savedPatch.displayName,
        avatarUrl: savedPatch.avatarUrl,
      },
      mode: "fallback",
    };
  }

  return { user, mode: "backend" };
}


export async function updateMyProfile(
  currentUser: AuthUser,
  payload: UpdateProfilePayload
): Promise<ProfileResult> {
  const response = await fetch("/api/users/me", {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (response.ok) {
    const raw = await response.json();
    const updatedUser = unwrapUser(raw) ?? {
      ...currentUser,
      displayName: payload.displayName,
      avatarUrl: payload.avatarUrl,
    };
    removeOverride(currentUser.id);
    return { user: updatedUser, mode: "backend" };
  }

  if (response.status === 404 || response.status === 405 || response.status === 501) {
    writeOverride(currentUser.id, payload);
    return {
      user: {
        ...currentUser,
        displayName: payload.displayName,
        avatarUrl: payload.avatarUrl,
      },
      mode: "fallback",
    };
  }

  if (response.status === 401) {
    throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  let message = `Không thể cập nhật hồ sơ (HTTP ${response.status}).`;
  try {
    const errBody = (await response.json()) as { message?: string };
    if (errBody.message) {
      message = errBody.message;
    }
  } catch {

    }
  throw new Error(message);
}

export async function signOutAccount(): Promise<void> {
  await logout();
}