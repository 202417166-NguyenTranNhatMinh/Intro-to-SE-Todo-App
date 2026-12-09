import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { changeUsername, checkUsernameAvailability } from "../auth/api";
import type { AuthUser } from "../auth/types";

interface Props {
  currentUsername: string;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export function ChangeUsernameDialog({ currentUsername, onClose, onSuccess }: Props) {
  const [input, setInput] = useState("");
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken" | "error">("idle");
  const [checked, setChecked] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const username = input.trim().toLowerCase();
  const valid = /^[a-z0-9_]{3,30}$/.test(username);
  const same = username !== "" && username === currentUsername;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  useEffect(() => {
    if (!valid || same) {
      setAvailability("idle");
      setChecked("");
      return;
    }
    const controller = new AbortController();
    setAvailability("checking");
    setChecked("");
    setMessage("");
    const timer = window.setTimeout(() => {
      void checkUsernameAvailability(username, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setChecked(result.username);
          setAvailability(result.available ? "available" : "taken");
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setAvailability("error");
          setMessage(error instanceof Error ? error.message : "Không thể kiểm tra username.");
        });
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [username, valid, same]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || same || availability !== "available" || checked !== username || saving) return;
    setSaving(true);
    setMessage("");
    try {
      onSuccess(await changeUsername(username));
    } catch (error) {
      setAvailability("error");
      setMessage(error instanceof Error ? error.message : "Không thể đổi username.");
    } finally {
      setSaving(false);
    }
  }

  const feedback = !username ? "" : same ? "Username mới trùng với username hiện tại."
    : !valid ? "Sử dụng 3–30 chữ cái, chữ số hoặc dấu gạch dưới."
      : availability === "checking" ? "Đang kiểm tra username…"
        : availability === "available" && checked === username ? "Username khả dụng."
          : availability === "taken" && checked === username ? "Username đã được sử dụng."
            : availability === "error" ? message : "";
  const canSubmit = valid && !same && availability === "available" && checked === username && !saving;

  return (
    <div className="profile-dialog-backdrop" onClick={() => { if (!saving) onClose(); }}>
      <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title" onClick={(event) => event.stopPropagation()}>
        <header className="profile-dialog__header">
          <div><h2 id="profile-dialog-title">Change username</h2><p>Chọn username mới để đồng đội tìm thấy bạn.</p></div>
          <button type="button" className="profile-dialog__close" aria-label="Close" disabled={saving} onClick={onClose}>×</button>
        </header>
        <form onSubmit={(event) => void submit(event)}>
          <div className="profile-dialog__body">
            <label htmlFor="new-profile-username">New username</label>
            <div className="profile-dialog__input"><span aria-hidden="true">@</span>
              <input id="new-profile-username" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false}
                maxLength={30} value={input} onChange={(event) => setInput(event.target.value)}
                disabled={saving} aria-describedby="profile-username-feedback profile-username-hint"
                aria-invalid={Boolean(username && (same || !valid || availability === "taken"))} placeholder="username_moi" />
            </div>
            <p id="profile-username-feedback" className={`profile-dialog__feedback ${availability === "available" && checked === username && !same ? "profile-dialog__feedback--success" : ""}`} aria-live="polite">{feedback}</p>
            <p id="profile-username-hint" className="profile-dialog__hint">3–30 ký tự, gồm chữ cái, chữ số hoặc dấu gạch dưới. Username được lưu bằng chữ thường.</p>
          </div>
          <footer className="profile-dialog__footer">
            <button type="button" className="profile-dialog__cancel" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="profile-username-submit" disabled={!canSubmit}>{saving ? "Đang lưu…" : "Save username"}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
