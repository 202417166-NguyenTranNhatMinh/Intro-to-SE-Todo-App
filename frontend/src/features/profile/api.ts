import { logout } from "../auth/api";
import type { AuthUser } from "../auth/types";

export type ProfileResult = {
  user: AuthUser;
  mode: "backend";
};

type ApiEnvelope<T> = {
  status?: number;
  message?: string;
  data?: T;
};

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

  return { user, mode: "backend" };
}

export async function signOutAccount(): Promise<void> {
  await logout();
}
