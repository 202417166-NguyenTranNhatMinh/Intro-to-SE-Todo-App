import { useState } from "react";

type SharedFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
  placeholder?: string;
  descriptionId?: string;
};

type AuthTextFieldProps = SharedFieldProps & {
  type: "email" | "text";
  inputMode?: "email" | "text";
};

function getDescriptionIds(
  id: string,
  error?: string,
  descriptionId?: string,
) {
  return [
    error ? `${id}-error` : undefined,
    descriptionId,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ") || undefined;
}

function FieldFeedback({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p className="auth-field__error" id={`${id}-error`} aria-live="polite">
      {error}
    </p>
  ) : null;
}

export function AuthTextField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  type,
  inputMode,
}: AuthTextFieldProps) {
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input
        className="auth-input"
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={getDescriptionIds(id, error)}
        required
      />
      <FieldFeedback id={id} error={error} />
    </div>
  );
}

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  descriptionId,
}: SharedFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input
          className="auth-input"
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={getDescriptionIds(id, error, descriptionId)}
          required
        />
        <button
          className="auth-password__toggle"
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      <FieldFeedback id={id} error={error} />
    </div>
  );
}
