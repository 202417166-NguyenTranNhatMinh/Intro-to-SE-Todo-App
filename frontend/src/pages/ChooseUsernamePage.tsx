import { FormEvent, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  checkUsernameAvailability,
  chooseUsername,
} from "../features/auth/api";
import { getPendingInvitation } from "../features/invitations/pending";
import { useAuth } from "../features/auth/hooks/useAuth";
import "./ChooseUsernamePage.css";

export function ChooseUsernamePage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [availability, setAvailability] = useState<
    "idle" | "checking" | "available" | "taken" | "error"
  >("idle");
  const [checkedUsername, setCheckedUsername] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const normalized = username.trim().toLowerCase();
  const valid = /^[a-z0-9_]{3,30}$/.test(normalized);

  useEffect(() => {
    if (!valid || auth.status !== "authenticated" || auth.user.username) {
      setAvailability("idle");
      return;
    }
    const controller = new AbortController();
    setAvailability("checking");
    setCheckedUsername("");
    setMessage("");
    const timer = window.setTimeout(() => {
      void checkUsernameAvailability(normalized, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) {
            setCheckedUsername(result.username);
            setAvailability(result.available ? "available" : "taken");
          }
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setAvailability("error");
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not check username.",
          );
        });
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    normalized,
    valid,
    auth.status,
    auth.status === "authenticated" ? auth.user.username : null,
  ]);

  if (auth.status === "loading")
    return <main className="login-page">Loading your account...</main>;
  if (auth.status === "unauthenticated")
    return <Navigate to="/login" replace />;
  if (auth.status === "error")
    return (
      <main className="login-page">
        <div role="alert">
          {auth.message}{" "}
          <button onClick={() => void auth.refresh()}>Try again</button>
        </div>
      </main>
    );
  if (auth.user.username)
    return <Navigate to={getPendingInvitation() ?? "/personal"} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !valid ||
      availability !== "available" ||
      checkedUsername !== normalized ||
      saving
    )
      return;
    setSaving(true);
    setMessage("");
    try {
      await chooseUsername(normalized);
      navigate(getPendingInvitation() ?? "/personal", { replace: true });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save username.",
      );
      setAvailability("error");
    } finally {
      setSaving(false);
    }
  }

  const suggestionBase =
    auth.user.displayName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 20) || "pulseflow";
  const suggestions = [
    suggestionBase,
    `${suggestionBase}_work`,
    `${suggestionBase}_pf`,
  ].filter(
    (value, index, all) => value.length >= 3 && all.indexOf(value) === index,
  );
  const isCurrentResult = checkedUsername === normalized;
  const statusText = !username.trim()
    ? ""
    : !valid
      ? "Invalid username format."
      : availability === "checking"
        ? "Checking availability…"
        : availability === "available" && isCurrentResult
          ? "Username available"
          : availability === "taken" && isCurrentResult
            ? "Username already taken"
            : availability === "error"
              ? message
              : "";

  return (
    <main className="username-page">
      <section className="username-card" aria-labelledby="username-title">
        <div className="username-card__icon" aria-hidden="true">
          @
        </div>
        <header className="username-card__header">
          <h1 id="username-title">Choose a username</h1>
          <p>
            Your username helps teammates find you and invite you to
            teams on PulseFlow.
          </p>
        </header>

        <form onSubmit={(event) => void handleSubmit(event)}>
          <label className="username-field__label" htmlFor="username-input">
            Username
          </label>
          <div
            className={`username-field${availability === "taken" && isCurrentResult ? " username-field--error" : ""}`}
          >
            <span className="username-field__prefix" aria-hidden="true">
              @
            </span>
            <input
              id="username-input"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              aria-describedby="username-status username-hint"
              aria-invalid={
                Boolean(username.trim()) &&
                (!valid || (availability === "taken" && isCurrentResult))
              }
              placeholder="ten_cua_ban"
              required
            />
            {availability === "available" && isCurrentResult && (
              <span className="username-field__check" aria-hidden="true">
                ✓
              </span>
            )}
          </div>

          <p
            id="username-status"
            className={`username-status${availability === "available" && isCurrentResult ? " username-status--success" : ""}${(!valid && username.trim()) || (availability === "taken" && isCurrentResult) || availability === "error" ? " username-status--error" : ""}`}
            aria-live="polite"
          >
            {statusText}
          </p>
          <p id="username-hint" className="username-hint">
            Use 3–30 letters, numbers, or underscores. You can change
            your username later in Profile.
          </p>

          {suggestions.length > 0 && (
            <div className="username-suggestions" aria-label="Username suggestions">
              <span>Suggestions:</span>
              <div className="username-suggestions__items">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setUsername(suggestion)}
                  >
                    @{suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="username-actions">
            <button
              className="username-actions__secondary"
              type="button"
              onClick={() => void auth.signOut()}
              disabled={saving}
            >
              Sign out
            </button>
            <button
              className="username-actions__primary"
              type="submit"
              disabled={
                !valid ||
                availability !== "available" ||
                !isCurrentResult ||
                saving
              }
            >
              {saving ? "Saving…" : "Save username"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
