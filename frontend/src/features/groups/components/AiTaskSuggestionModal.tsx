import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import {
  DraftLimitError,
  confirmAiDraft,
  createAiFileDraft,
  createAiTextDraft,
} from "../api";
import type { AiConfirmTaskInput, AiDraftTask, GroupMember } from "../api";
import "./AiTaskSuggestionModal.css";

interface EditableSubtask {
  key: string;
  title: string;
}

interface EditableAiTask {
  key: string;
  title: string;
  description: string;
  date: string;
  time: string;
  assigneeId: string;
  subtasks: EditableSubtask[];
}

interface AiTaskSuggestionModalProps {
  groupId: string;
  members: GroupMember[];
  onClose: () => void;
  onConfirmed: () => void;
}

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

function makeKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isoToLocalFields(deadline: string | null): { date: string; time: string } {
  if (!deadline) return { date: "", time: "" };
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(parsed);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

function mapDraftToEditable(drafts: AiDraftTask[]): EditableAiTask[] {
  return drafts.map((task) => {
    const { date, time } = isoToLocalFields(task.deadline);
    return {
      key: makeKey("task"),
      title: task.title,
      description: task.description ?? "",
      date,
      time,
      assigneeId: "",
      subtasks: task.subtasks.map((sub) => ({
        key: makeKey("sub"),
        title: sub.title,
      })),
    };
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!validExt) return "Only PDF (.pdf) and Word (.docx) files are supported.";
  if (file.size > MAX_UPLOAD_BYTES) return "File size must not exceed 20 MiB.";
  return null;
}

export function AiTaskSuggestionModal({
  groupId,
  members,
  onClose,
  onConfirmed,
}: AiTaskSuggestionModalProps) {
  const [step, setStep] = useState<"input" | "review">("input");
  const [mode, setMode] = useState<"file" | "text">("file");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [promptText, setPromptText] = useState("");

  const [draftTasks, setDraftTasks] = useState<EditableAiTask[]>([]);
  const [dailyLimit, setDailyLimit] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const [now, setNow] = useState(Date.now);
  const secondsLeft = Math.max(0, Math.ceil((retryUntil - now) / 1000));
  useEffect(() => {
    if (!secondsLeft) return;
    const timer = window.setTimeout(() => setNow(Date.now()), dailyLimit ? retryUntil - Date.now() : 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, retryUntil, dailyLimit]);
  const [generating, setGenerating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handlePickedFile(file: File | null) {
    setError("");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationError = validateFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setSelectedFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    handlePickedFile(file);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (generating) return;
    setIsDragging(false);
    handlePickedFile(event.dataTransfer.files?.[0] ?? null);
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (mode === "file" && !selectedFile) {
      setError("Please select a PDF or DOCX file first.");
      return;
    }
    if (mode === "text" && !promptText.trim()) {
      setError("Please enter project requirements or task notes.");
      return;
    }

    if (draftTasks.length && !window.confirm("Replace the current draft and its edits?")) return;
    if (secondsLeft || generating) return;
    setGenerating(true);
    try {
      const response =
        mode === "file"
          ? await createAiFileDraft(groupId, selectedFile!)
          : await createAiTextDraft(groupId, promptText.trim());

      if (!response.tasks || response.tasks.length === 0) {
        setError("AI did not suggest any tasks. Try providing a more detailed document or text.");
        return;
      }

      setDraftTasks(mapDraftToEditable(response.tasks));
      setStep("review");
    } catch (reason) {
      if (reason instanceof DraftLimitError) {
        const start = Date.now();
        setDailyLimit(reason.daily);
        setNow(start);
        setRetryUntil(start + reason.seconds * 1000);
        return;
      }
      setError(reason instanceof Error ? reason.message : "Could not generate AI task suggestions.");
    } finally {
      setGenerating(false);
    }
  }

  function updateTask(taskKey: string, patch: Partial<EditableAiTask>) {
    setDraftTasks((prev) =>
      prev.map((task) => (task.key === taskKey ? { ...task, ...patch } : task)),
    );
  }

  function addTask() {
    setDraftTasks((prev) => [
      ...prev,
      {
        key: makeKey("task"),
        title: "",
        description: "",
        date: "",
        time: "",
        assigneeId: "",
        subtasks: [],
      },
    ]);
  }

  function removeTask(taskKey: string) {
    setError("");
    setDraftTasks((prev) => prev.filter((task) => task.key !== taskKey));
  }

  function addSubtask(taskKey: string) {
    setDraftTasks((prev) =>
      prev.map((task) =>
        task.key === taskKey
          ? {
              ...task,
              subtasks: [...task.subtasks, { key: makeKey("sub"), title: "" }],
            }
          : task,
      ),
    );
  }

  function updateSubtask(taskKey: string, subKey: string, title: string) {
    setDraftTasks((prev) =>
      prev.map((task) =>
        task.key === taskKey
          ? {
              ...task,
              subtasks: task.subtasks.map((sub) =>
                sub.key === subKey ? { ...sub, title } : sub,
              ),
            }
          : task,
      ),
    );
  }

  function removeSubtask(taskKey: string, subKey: string) {
    setDraftTasks((prev) =>
      prev.map((task) =>
        task.key === taskKey
          ? { ...task, subtasks: task.subtasks.filter((sub) => sub.key !== subKey) }
          : task,
      ),
    );
  }

  async function handleConfirm() {
    setError("");
    if (draftTasks.length === 0) {
      setError("Add at least one task before confirming.");
      return;
    }

    const payload: AiConfirmTaskInput[] = [];
    for (const task of draftTasks) {
      const trimmedTitle = task.title.trim();
      if (!trimmedTitle) {
        setError("Every task must have a title.");
        return;
      }

      const cleanSubtasks = task.subtasks
        .map((sub) => ({ title: sub.title.trim() }))
        .filter((sub) => sub.title.length > 0);

      payload.push({
        title: trimmedTitle,
        description: task.description.trim() || null,
        deadline: task.date ? `${task.date}T${task.time || "23:59"}:00+07:00` : null,
        assigneeId: task.assigneeId || null,
        subtasks: cleanSubtasks,
      });
    }

    setConfirming(true);
    try {
      await confirmAiDraft(groupId, payload);
      onConfirmed();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save suggested tasks.");
    } finally {
      setConfirming(false);
    }
  }

  const busy = generating || confirming;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog aria-labelledby="ai-task-modal-title" className="pf-ai-dialog" ref={dialog} onCancel={event => {
      // React also propagates the file input’s cancel event to the dialog.
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <div
        className={`pf-modal pf-ai-modal ${step === "review" ? "pf-ai-modal--wide" : ""}`}

      >
        <header className="pf-modal__header">
          <div>
            <span className="pf-ai-modal__eyebrow">AI WORKSPACE ASSISTANT</span>
            <h2 id="ai-task-modal-title" className="pf-modal__title">
              {step === "input" ? "Suggest Tasks with AI" : "Review & Edit Suggested Tasks"}
            </h2>
          </div>
          <button
            type="button"
            className="pf-modal__close"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        {step === "input" ? (
          <form className="pf-ai-modal__body" onSubmit={(e) => void handleGenerate(e)}>
            <div className="pf-ai-tabs" role="tablist" aria-label="AI input mode">
              <button
                type="button"
                disabled={generating}
                role="tab"
                aria-selected={mode === "file"}
                className={`pf-ai-tab ${mode === "file" ? "is-active" : ""}`}
                onClick={() => {
                  setMode("file");
                  setError("");
                }}
              >
                Upload Document (.pdf, .docx)
              </button>
              <button
                type="button"
                disabled={generating}
                role="tab"
                aria-selected={mode === "text"}
                className={`pf-ai-tab ${mode === "text" ? "is-active" : ""}`}
                onClick={() => {
                  setMode("text");
                  setError("");
                }}
              >
                Paste Text
              </button>
            </div>

            {mode === "file" ? (
              <div
                className={`pf-ai-dropzone ${isDragging ? "is-dragging" : ""} ${selectedFile ? "has-file" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx"
                  hidden
                  onChange={handleFileChange}
                />
                {selectedFile ? (
                  <div className="pf-ai-file-info">
                    <div>
                      <strong>{selectedFile.name}</strong>
                      <span>{formatFileSize(selectedFile.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="pf-ai-text-btn"
                      onClick={() => setSelectedFile(null)}
                      disabled={generating}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="pf-ai-dropzone__prompt">
                    <p>Drag & drop your project brief here, or</p>
                    <button
                      type="button"
                      className="pf-btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose PDF / DOCX file
                    </button>
                    <small>Max file size: 20 MiB · Supported: .pdf, .docx</small>
                  </div>
                )}
              </div>
            ) : (
              <label className="pf-ai-field">
                <span>Project requirements or meeting notes</span>
                <textarea
                  className="pf-form-input pf-ai-textarea"
                  rows={6}
                  placeholder="Example: Build the authentication module with login, registration, forgot password, and JWT refresh tokens by next Friday..."
                  disabled={generating}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                />
              </label>
            )}

            {error && (
              <p className="pf-ai-error" role="alert">
                {error}
              </p>
            )}

            {secondsLeft > 0 && dailyLimit && (
              <p className="pf-ai-retry pf-ai-daily-limit" role="alert">
                This team has used all 3 AI requests for today. Try again at midnight (UTC+7).
              </p>
            )}
            {secondsLeft > 0 && !dailyLimit && (
              <p className="pf-ai-retry" role="timer">Try again in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}.</p>
            )}
            <footer className="group-task-form__footer">
              {draftTasks.length > 0 && <button type="button" className="pf-btn-secondary" disabled={generating}
                onClick={() => { setStep("review"); setError(""); }}>Resume draft</button>}
              <button type="button" className="pf-btn-secondary" onClick={onClose} disabled={generating}>
                Cancel
              </button>
              <button type="submit" className="pf-btn-primary" disabled={generating || secondsLeft > 0}>
                {generating ? "Analyzing with AI..." : "Generate Suggestions"}
              </button>
            </footer>
          </form>
        ) : (
          <div className="pf-ai-modal__body" aria-busy={confirming}>
            <div className="pf-ai-review-toolbar">
              <p>
                Review, edit, assign team members, or remove tasks before saving{" "}
                <strong>({draftTasks.length})</strong>.
              </p>
              <button type="button" className="pf-ai-add-btn" onClick={addTask} disabled={confirming}>
                + Add Task
              </button>
            </div>

            <div className="pf-ai-task-list" inert={confirming}>
              {draftTasks.length === 0 ? (
                <div className="pf-ai-empty" role="status">
                  <strong>Add at least one task to enable Confirm.</strong>
                  Select + Add Task or go back to generate suggestions again.
                </div>
              ) : (
                draftTasks.map((task, idx) => (
                  <article className="pf-ai-task-card" key={task.key}>
                    <div className="pf-ai-task-card__head">
                      <span className="pf-ai-task-index">Task #{idx + 1}</span>
                      <button
                        type="button"
                        className="pf-ai-delete-btn"
                        onClick={() => removeTask(task.key)}
                        disabled={confirming}
                      >
                        Remove
                      </button>
                    </div>

                    <div className="pf-ai-grid">
                      <label className="pf-ai-field pf-ai-field--full">
                        <span>Title *</span>
                        <input
                          className="pf-form-input"
                          value={task.title}
                          onChange={(e) => updateTask(task.key, { title: e.target.value })}
                          placeholder="Task title"
                        />
                      </label>

                      <label className="pf-ai-field pf-ai-field--full">
                        <span>Description</span>
                        <textarea
                          className="pf-form-input"
                          rows={2}
                          value={task.description}
                          onChange={(e) => updateTask(task.key, { description: e.target.value })}
                          placeholder="Optional task description"
                        />
                      </label>

                      <label className="pf-ai-field">
                        <span>Deadline Date</span>
                        <input
                          type="date"
                          className="pf-form-input"
                          value={task.date}
                          onChange={(e) =>
                            updateTask(task.key, {
                              date: e.target.value,
                              time: e.target.value ? task.time : "",
                            })
                          }
                        />
                      </label>

                      <label className="pf-ai-field">
                        <span>Deadline Time</span>
                        <input
                          type="time"
                          className="pf-form-input"
                          disabled={!task.date}
                          value={task.time}
                          onChange={(e) => updateTask(task.key, { time: e.target.value })}
                        />
                      </label>

                      <label className="pf-ai-field pf-ai-field--full">
                        <span>Assignee (Optional)</span>
                        <select
                          className="pf-form-input"
                          value={task.assigneeId}
                          onChange={(e) => updateTask(task.key, { assigneeId: e.target.value })}
                        >
                          <option value="">Unassigned</option>
                          {members.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.username ? `@${member.username}` : member.displayName}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="pf-ai-subtasks">
                      <div className="pf-ai-subtasks__head">
                        <span>Subtasks ({task.subtasks.length})</span>
                        <button
                          type="button"
                          className="pf-ai-text-btn"
                          onClick={() => addSubtask(task.key)}
                          disabled={confirming}
                        >
                          + Add subtask
                        </button>
                      </div>
                      {task.subtasks.map((sub) => (
                        <div className="pf-ai-subtask-row" key={sub.key}>
                          <input
                            className="pf-form-input"
                            value={sub.title}
                            onChange={(e) => updateSubtask(task.key, sub.key, e.target.value)}
                            placeholder="Subtask title"
                          />
                          <button
                            type="button"
                            className="pf-ai-delete-btn"
                            onClick={() => removeSubtask(task.key, sub.key)}
                            disabled={confirming}
                            aria-label="Remove subtask"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>

            {error && (
              <p className="pf-ai-error" role="alert">
                {error}
              </p>
            )}

            <footer className="group-task-form__footer">
              <button
                type="button"
                className="pf-btn-secondary"
                onClick={() => {
                  setStep("input");
                  setError("");
                }}
                disabled={confirming}
              >
                ← Back
              </button>
              <button
                type="button"
                className="pf-btn-primary"
                onClick={() => void handleConfirm()}
                disabled={confirming || draftTasks.length === 0}
              >
                {confirming ? "Saving..." : `Confirm & Create ${draftTasks.length} Task(s)`}
              </button>
            </footer>
          </div>
        )}
      </div>
    </dialog>
  );
}
