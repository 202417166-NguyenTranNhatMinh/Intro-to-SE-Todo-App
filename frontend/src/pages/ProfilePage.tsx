import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AuthUser } from "../features/auth/types";
import {
  fetchMyProfile,
  signOutAccount,
  updateMyProfile,
} from "../features/profile/api";
import "../features/profile/profile.css";

type PageStatus = "loading" | "ready" | "unauthenticated" | "error";

function getInitials(displayName: string, email: string): string {
  const source = displayName.trim() || email.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatCreatedAt(value?: string | null): string {
  if (!value) {
    return "Chưa có dữ liệu từ máy chủ";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function validateAvatarUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "Link ảnh phải bắt đầu bằng http:// hoặc https://.";
    }
    return null;
  } catch {
    return "Đường dẫn ảnh không đúng định dạng URL hợp lệ.";
  }
}

export function ProfilePage() {
  const navigate = useNavigate();

  const [status, setStatus] = useState<PageStatus>("loading");
  const [loadError, setLoadError] = useState<string>("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isFallbackMode, setIsFallbackMode] = useState<boolean>(false);

  const [displayName, setDisplayName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [avatarLoadFailed, setAvatarLoadFailed] = useState<boolean>(false);

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const syncForm = useCallback((nextUser: AuthUser) => {
    setDisplayName(nextUser.displayName);
    setAvatarUrl(nextUser.avatarUrl ?? "");
    setAvatarLoadFailed(false);
  }, []);

  const loadProfile = useCallback(async () => {
    setStatus("loading");
    setLoadError("");
    setFeedback(null);

    try {
      const result = await fetchMyProfile();
      if (!result) {
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      setUser(result.user);
      setIsFallbackMode(result.mode === "fallback");
      syncForm(result.user);
      setStatus("ready");
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Không thể tải thông tin tài khoản từ máy chủ."
      );
      setStatus("error");
    }
  }, [syncForm]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const trimmedName = displayName.trim();
  const trimmedAvatar = avatarUrl.trim();

  const nameError =
    trimmedName.length === 0
      ? "Tên hiển thị không được để trống."
      : trimmedName.length > 100
        ? "Tên hiển thị tối đa 100 ký tự."
        : null;

  const avatarError = validateAvatarUrl(avatarUrl);

  const isDirty =
    user !== null &&
    (trimmedName !== user.displayName ||
      (trimmedAvatar || null) !== (user.avatarUrl ?? null));

  const canSubmit = isDirty && !nameError && !avatarError && !isSaving;
  const previewAvatarSrc = !avatarError && trimmedAvatar ? trimmedAvatar : null;

  const handleAvatarChange = (nextVal: string) => {
    setAvatarUrl(nextVal);
    setAvatarLoadFailed(false);
    setFeedback(null);
  };

  const handleReset = () => {
    if (!user) return;
    syncForm(user);
    setFeedback(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !canSubmit) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      const result = await updateMyProfile(user, {
        displayName: trimmedName,
        avatarUrl: trimmedAvatar || null,
      });

      setUser(result.user);
      setIsFallbackMode(result.mode === "fallback");
      syncForm(result.user);
      setFeedback({
        type: "success",
        message:
          result.mode === "backend"
            ? "Đã cập nhật hồ sơ thành công."
            : "Đã lưu tạm vào localStorage (Backend chưa bật API PATCH /api/users/me).",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi khi lưu hồ sơ.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setFeedback(null);

    try {
      await signOutAccount();
      navigate("/login", { replace: true });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Không thể đăng xuất lúc này.",
      });
      setIsSigningOut(false);
    }
  };

  if (status === "loading") {
    return (
      <main className="pf-profile-page">
        <div className="pf-profile-container">
          <div className="pf-profile-card">
            <div className="pf-profile-skeleton" style={{ width: "36%", height: 26, marginBottom: 14 }} />
            <div className="pf-profile-skeleton" style={{ width: "60%", marginBottom: 24 }} />
            <div className="pf-profile-skeleton" style={{ width: "100%", height: 44, marginBottom: 14 }} />
            <div className="pf-profile-skeleton" style={{ width: "100%", height: 44 }} />
          </div>
        </div>
      </main>
    );
  }

  if (status === "unauthenticated") {
    return (
      <main className="pf-profile-page">
        <section className="pf-profile-state-card">
          <h1>Bạn chưa đăng nhập</h1>
          <p>
            Vui lòng đăng nhập bằng tài khoản Google để xem và cập nhật hồ sơ cá nhân.
          </p>
          <div className="pf-profile-state-actions">
            <Link
              to="/login"
              className="pf-profile-btn pf-profile-btn--primary"
              style={{ textDecoration: "none" }}
            >
              Đi tới trang Đăng nhập
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (status === "error" || !user) {
    return (
      <main className="pf-profile-page">
        <section className="pf-profile-state-card">
          <h1>Không thể tải hồ sơ</h1>
          <p>{loadError || "Không thể kết nối tới máy chủ lúc này."}</p>
          <div className="pf-profile-state-actions">
            <button
              type="button"
              className="pf-profile-btn pf-profile-btn--primary"
              onClick={() => void loadProfile()}
            >
              Thử lại
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="pf-profile-page">
      <div className="pf-profile-container">
        <nav className="pf-profile-topbar" aria-label="Điều hướng hồ sơ">
          <Link to="/personal" className="pf-profile-brand">
            <span className="pf-profile-brand-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 12h4l3-7 4 14 3-7h4"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>PulseFlow</span>
          </Link>

          <Link to="/personal" className="pf-profile-back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Quay lại danh sách việc</span>
          </Link>
        </nav>

        <header className="pf-profile-header">
          <div>
            <p className="pf-profile-eyebrow">Account • My Profile</p>
            <h1>My Profile</h1>
            <p className="pf-profile-subtitle">
              Quản lý tên hiển thị, link ảnh đại diện và phiên đăng nhập của bạn.
            </p>
          </div>

          {isFallbackMode && (
            <span
              className="pf-profile-mode-pill"
              title="Đang lưu cục bộ trên trình duyệt khi Backend chưa triển khai PATCH /api/users/me"
            >
              <span className="pf-profile-mode-dot" aria-hidden="true" />
              Local Fallback
            </span>
          )}
        </header>

        {feedback && (
          <div
            role="status"
            className={`pf-profile-alert ${
              feedback.type === "success"
                ? "pf-profile-alert--success"
                : "pf-profile-alert--error"
            }`}
          >
            <span>{feedback.message}</span>
          </div>
        )}

        <section className="pf-profile-card pf-profile-summary" aria-label="Tổng quan tài khoản">
          <div className="pf-profile-avatar-wrap">
            {previewAvatarSrc && !avatarLoadFailed ? (
              <img
                src={previewAvatarSrc}
                alt={`Ảnh đại diện của ${trimmedName || user.displayName}`}
                className="pf-profile-avatar"
                onError={() => setAvatarLoadFailed(true)}
              />
            ) : (
              <div className="pf-profile-avatar pf-profile-avatar--fallback" aria-hidden="true">
                {getInitials(trimmedName || user.displayName, user.email)}
              </div>
            )}
            <span className="pf-profile-online-dot" aria-hidden="true" />
          </div>

          <div className="pf-profile-summary-info">
            <h2 className="pf-profile-summary-name">{trimmedName || user.displayName}</h2>
            <p className="pf-profile-summary-email">{user.email}</p>
            <div className="pf-profile-badges">
              <span className="pf-profile-badge">Google Sign-In</span>
              <span className="pf-profile-badge pf-profile-badge--muted">
                Tham gia: {formatCreatedAt(user.createdAt)}
              </span>
            </div>
          </div>
        </section>

        <section className="pf-profile-card" aria-labelledby="profile-form-heading">
          <h2 id="profile-form-heading" className="pf-profile-card-title">
            Thông tin tài khoản
          </h2>
          <p className="pf-profile-card-desc">
            Chỉnh sửa tên hiển thị và đường dẫn ảnh đại diện. Email và ngày tạo được giữ cố định.
          </p>

          <form className="pf-profile-form" onSubmit={handleSubmit} noValidate>
            <div className="pf-profile-grid">
              <div className="pf-profile-field pf-profile-field--full">
                <label htmlFor="profile-display-name" className="pf-profile-label">
                  <span>Tên hiển thị</span>
                  <span className="pf-profile-label-tag">Bắt buộc</span>
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  className={`pf-profile-input ${nameError ? "pf-profile-input--error" : ""}`}
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setFeedback(null);
                  }}
                  placeholder="Nhập tên hiển thị"
                  maxLength={100}
                  autoComplete="name"
                />
                {nameError ? (
                  <p className="pf-profile-error">{nameError}</p>
                ) : (
                  <p className="pf-profile-hint">
                    Tên này dùng để hiển thị trên cá nhân và danh sách thành viên nhóm.
                  </p>
                )}
              </div>

              <div className="pf-profile-field pf-profile-field--full">
                <label htmlFor="profile-avatar-url" className="pf-profile-label">
                  <span>Link ảnh đại diện (avatarUrl)</span>
                  <span className="pf-profile-label-tag">Tùy chọn</span>
                </label>
                <div className="pf-profile-input-row">
                  <input
                    id="profile-avatar-url"
                    type="url"
                    className={`pf-profile-input ${avatarError ? "pf-profile-input--error" : ""}`}
                    value={avatarUrl}
                    onChange={(e) => handleAvatarChange(e.target.value)}
                    placeholder="https://example.com/avatar.png"
                  />
                  {avatarUrl.trim().length > 0 && (
                    <button
                      type="button"
                      className="pf-profile-btn pf-profile-btn--secondary"
                      onClick={() => handleAvatarChange("")}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
                {avatarError ? (
                  <p className="pf-profile-error">{avatarError}</p>
                ) : avatarLoadFailed ? (
                  <p className="pf-profile-error">
                    Không tải được ảnh xem trước từ link này. Vui lòng kiểm tra lại URL.
                  </p>
                ) : (
                  <p className="pf-profile-hint">
                    Nhập link http/https để xem trước trực tiếp; để trống nếu dùng ảnh chữ cái mặc định.
                  </p>
                )}
              </div>

              <div className="pf-profile-field">
                <label htmlFor="profile-email" className="pf-profile-label">
                  <span>Email</span>
                  <span className="pf-profile-label-tag">Chỉ đọc</span>
                </label>
                <input
                  id="profile-email"
                  type="email"
                  className="pf-profile-input"
                  value={user.email}
                  readOnly
                  disabled
                />
              </div>

              <div className="pf-profile-field">
                <label htmlFor="profile-created-at" className="pf-profile-label">
                  <span>Ngày tạo tài khoản</span>
                  <span className="pf-profile-label-tag">Chỉ đọc</span>
                </label>
                <input
                  id="profile-created-at"
                  type="text"
                  className="pf-profile-input"
                  value={formatCreatedAt(user.createdAt)}
                  readOnly
                  disabled
                />
              </div>
            </div>

            <div className="pf-profile-actions">
              <button
                type="button"
                className="pf-profile-btn pf-profile-btn--secondary"
                onClick={handleReset}
                disabled={!isDirty || isSaving}
              >
                Hoàn tác
              </button>
              <button
                type="submit"
                className="pf-profile-btn pf-profile-btn--primary"
                disabled={!canSubmit}
              >
                {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </section>

        <section className="pf-profile-card pf-profile-session" aria-label="Phiên đăng nhập">
          <div className="pf-profile-session-info">
            <h2>Phiên đăng nhập</h2>
            <p>Đăng xuất khỏi phiên hiện tại và quay về màn hình đăng nhập.</p>
          </div>
          <button
            type="button"
            className="pf-profile-btn pf-profile-btn--danger"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>
        </section>
      </div>
    </main>
  );
}