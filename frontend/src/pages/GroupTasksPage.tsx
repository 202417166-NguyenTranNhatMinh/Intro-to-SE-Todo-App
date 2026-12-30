import { TeamTaskFilters } from "../features/groups/components/TeamTaskFilters";
import { DeadlineFields } from "../features/tasks/components/DeadlineFields";
import { PencilIcon, TrashIcon } from "../components/icons/SubtaskActionIcons";
import { ClockIcon, CornerDownRightIcon } from "../components/icons/TaskMetaIcons";
import { GroupTaskCard } from "../features/groups/GroupTaskCard";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { useSharedTasks } from "../features/tasks/TasksContext";
import { createPortal } from "react-dom";
import { GroupRequestError, createGroupTask, deleteGroupTask, fetchGroupMembers, fetchGroups, fetchGroupTask, fetchGroupTasks, createGroupSubtask, deleteGroupSubtask, updateGroupSubtask, updateGroupTask, updateGroupTaskStatus, fetchGroupComments, createGroupComment } from "../features/groups/api";
import type { GroupComment, GroupMember, GroupSummary, GroupTask, GroupTaskInput } from "../features/groups/api";
import { AiTaskSuggestionModal } from "../features/groups/components/AiTaskSuggestionModal";
import { getTodayDateString } from "../features/tasks/api";
import { CheckIcon } from "../components/icons/PersonalPageIcons";
import { TeamChatIcon } from "../components/icons/TeamChatIcon";
import { ArrowLeftIcon } from "../components/icons/ArrowLeftIcon";
import "./PersonalPage.css";
import "./TeamWorkspacePage.css";

function deadlineFields(deadline: string | null) {
  if (!deadline) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(deadline));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

function GroupTaskChat({ task, user, onBack, liveVersion }: { task: GroupTask; user?: AuthUser; onBack: () => void; liveVersion: number }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<GroupComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const hasLoadedComments = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    if (!hasLoadedComments.current) setLoading(true);
    setError("");
    void fetchGroupComments(task.groupId, task.id, controller.signal)
      .then((comments) => {
        if (!controller.signal.aborted) {
          setMessages(comments);
          hasLoadedComments.current = true;
          setLoaded(true);
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load comments.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [task.groupId, task.id, reload, liveVersion]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || !loaded) return;
    setSending(true);
    setError("");
    try {
      const comment = await createGroupComment(task.groupId, task.id, content);
      setMessages((current) => current.some((item) => item.id === comment.id) ? current : [...current, comment]);
      setReload((value) => value + 1);
      setDraft("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send comment.");
    } finally {
      setSending(false);
    }
  }

  return <section className="team-chat-page">
    <div className="team-chat-page__intro">
      <p className="team-chat-page__breadcrumb"><button type="button" className="team-chat-back" onClick={onBack}><ArrowLeftIcon /> Team Tasks</button></p>
    </div>
    <div className="team-chat-grid"><section className="team-chat-conversation">
      <header className="team-chat-conversation__header"><div><h1>{task.title}</h1><p>Task discussion</p></div></header>
      <div className="team-chat-messages" role="log" aria-label={`Messages for ${task.title}`}>
        {loading ? <p className="team-chat-empty" role="status">Loading comments...</p> : messages.length === 0 && !error ? <p className="team-chat-empty">No messages yet. Start the conversation.</p> : messages.map((message) => (
          <article className={`team-chat-message ${message.author.id === user?.id ? "team-chat-message--mine" : ""}`} key={message.id}>
            <span className="team-avatar">{(message.author.username || message.author.displayName || "U").charAt(0).toUpperCase()}</span>
            <div><header><strong>{message.author.username ? `@${message.author.username}` : message.author.displayName}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}</time></header><p>{message.content}</p></div>
          </article>
        ))}
      </div>
      {error && <p className="team-chat-error" role="alert">{error} <button type="button" onClick={() => setReload((value) => value + 1)}>Reload comments</button></p>}
      <form className="team-chat-composer" onSubmit={(event) => void send(event)}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message about ${task.title}...`} aria-label="Message" /><button type="submit" disabled={!loaded || sending || !draft.trim()}>{sending ? "Sending..." : "Send"}</button></form>
    </section></div>
  </section>;
}

function GroupSubtasks({ groupId, task, onChange, onError }: { groupId: string; task: GroupTask; onChange: () => void; onError: (message: string) => void }) {
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [titleVersion, setTitleVersion] = useState(0);
  const [conflict, setConflict] = useState<GroupTask["subtasks"][number] | null>(null);
  const [deleted, setDeleted] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const deleting = useRef(false);

  useEffect(() => {
    if (!deleteId) return;
    function dismiss(event: Event) {
      if (!deleting.current && !confirmation.current?.contains(event.target as Node)) {
        setDeleteId(null);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting.current) setDeleteId(null);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [deleteId]);

  useEffect(() => {
    if (deleteId && !deleting.current && !task.subtasks.some(item => item.id === deleteId)) {
      setDeleteId(null);
      setDeleted(true);
    }
  }, [deleteId, task.subtasks]);

  async function confirmDelete(id: string) {
    if (busy || deleting.current) return;
    deleting.current = true;
    setBusy(true);
    try {
      await deleteGroupSubtask(groupId, task.id, id);
    } catch (error) {
      if (error instanceof GroupRequestError && error.status === 404) setDeleted(true);
      else onError(error instanceof Error ? error.message : "Could not delete subtask.");
    } finally {
      deleting.current = false;
      setDeleteId(null);
      setBusy(false);
      onChange();
    }
  }

  function showDeleted() {
    setEditingId(null);
    setConflict(null);
    setDeleted(true);
  }

  useEffect(() => {
    if (editingId && !task.subtasks.some(item => item.id === editingId)) showDeleted();
  }, [editingId, task.subtasks]);

  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(false), 4300);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  async function saveTitle(version: number) {
    if (!editingId || busy || !editedTitle.trim()) return;
    setBusy(true);
    try {
      await updateGroupSubtask(groupId, task.id, editingId, { title: editedTitle.trim(), titleVersion: version });
      setEditingId(null);
      setConflict(null);
      onChange();
    } catch (error) {
      if (error instanceof GroupRequestError && error.status === 404) {
        showDeleted();
        onChange();
      } else if (error instanceof GroupRequestError && error.status === 409) {
        try {
          const latest = await fetchGroupTask(groupId, task.id);
          const current = latest.subtasks.find(item => item.id === editingId);
          if (current) setConflict(current);
          else showDeleted();
          onChange();
        } catch {
          onError("Could not load the latest title. Please try again.");
        }
      } else {
        onError(error instanceof Error ? error.message : "Could not save the title.");
      }
    } finally {
      setBusy(false);
    }
  }
  const [busy, setBusy] = useState(false);
  async function perform(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    try { await action(); after?.(); onChange(); }
    catch (error) { onError(error instanceof Error ? error.message : "Could not update subtask."); }
    finally { setBusy(false); }
  }
  return <div className="pf-subtask-list">
    {deleted && createPortal(
      <div className="subtask-deleted-toast" role="status">This subtask was deleted by another team member.</div>,
      document.body,
    )}
    {task.subtasks.map((subtask) => deleteId === subtask.id ? (
      <div key={subtask.id} ref={confirmation} className="group-subtask-row subtask-delete-confirm" role="group" aria-label={`Delete “${subtask.title}”?`}>
        <span title={subtask.title}>Delete “{subtask.title}”?</span>
        <button type="button" autoFocus disabled={busy} onClick={() => setDeleteId(null)}>Cancel</button>
        <button type="button" disabled={busy} onClick={() => void confirmDelete(subtask.id)}>Delete</button>
      </div>
    ) : <div className="group-subtask-row" key={subtask.id}>
      <label className="pf-subtask-item">
        <input type="checkbox" checked={subtask.status === "DONE"} disabled={busy} aria-label={`Complete ${subtask.title}`}
        onChange={() => void perform(() => updateGroupSubtask(groupId, task.id, subtask.id, { status: subtask.status === "DONE" ? "TODO" : "DONE" }))} />
        {editingId !== subtask.id && <span className={subtask.status === "DONE" ? "pf-subtask-item--done" : undefined}>{subtask.title}</span>}
      </label>
      {editingId === subtask.id ? <><div className="subtask-title-editor">
        <input aria-label="Subtask title" disabled={busy} value={editedTitle} onChange={(event) => setEditedTitle(event.target.value)} />
        {conflict && <div role="alert" className="subtask-title-conflict">
          The title changed while you were editing. Review the latest title before saving.
          <div>Latest title: <strong>{conflict.title}</strong></div>
          <button type="button" disabled={busy} onClick={() => {
            setEditedTitle(conflict.title);
            setTitleVersion(conflict.titleVersion);
            setConflict(null);
          }}>Use latest title</button>
          <button type="button" disabled={busy || !editedTitle.trim()} onClick={() => void saveTitle(conflict.titleVersion)}>Save mine</button>
        </div>}
        </div>
        {!conflict && <button type="button" disabled={busy || !editedTitle.trim()} onClick={() => void saveTitle(titleVersion)}>Confirm</button>}
        <button type="button" disabled={busy} onClick={() => setEditingId(null)}>Cancel</button></> : <>
        <button className="subtask-edit" type="button" disabled={busy} aria-label={`Edit ${subtask.title}`} title="Edit subtask" onClick={() => { setEditingId(subtask.id); setEditedTitle(subtask.title); setTitleVersion(subtask.titleVersion); setConflict(null); }}><PencilIcon /></button>
        <button type="button" disabled={busy} aria-label={`Delete ${subtask.title}`} title="Delete subtask" onClick={() => setDeleteId(subtask.id)}><TrashIcon /></button></>}
    </div>)}
    <form className="group-subtask-composer" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) void perform(() => createGroupSubtask(groupId, task.id, draft.trim()), () => setDraft("")); }}>
      <span aria-hidden="true">+</span>
      <input aria-label="New subtask" placeholder="Add a subtask..." value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button type="submit" disabled={busy || !draft.trim()}>Add</button>
    </form>
  </div>;
}

function GroupTaskDialog({ task, members, onClose, onSave }: { task: GroupTask | null; members: GroupMember[]; onClose: () => void; onSave: (input: GroupTaskInput) => Promise<void> }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const fields = deadlineFields(task?.deadline ?? null);
  const [date, setDate] = useState(fields.date);
  const [time, setTime] = useState(fields.time);
  const [assignee, setAssignee] = useState(task?.assignee?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true); setError("");
    try {
      await onSave({ title: title.trim(), description: description.trim() || null,
        deadline: date ? `${date}T${time || "23:59"}:00+07:00` : null, assigneeId: assignee || null });
      onClose();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save task."); }
    finally { setSaving(false); }
  }
  return <div className="pf-modal-backdrop"><form className="pf-modal task-editor" role="dialog" aria-modal="true" aria-labelledby="group-task-dialog-title" onSubmit={(event) => void submit(event)}>
    <header className="pf-modal__header"><h2 id="group-task-dialog-title" className="pf-modal__title">{task ? "Edit Task" : "Add New Task"}</h2><button type="button" className="pf-modal__close" onClick={onClose} disabled={saving} aria-label="Close">×</button></header>
    <div className="group-task-form">
      <label>Task Title <input className="pf-form-input" value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus /></label>
      <label>Description <textarea className="pf-form-input" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <DeadlineFields date={date} time={time} onDate={setDate} onTime={setTime} />
      {date && Number(date.split("-")[0]) < 1000 && <p className="group-task-date-warning" role="status">The selected year is {date.split("-")[0]}. Check the year before saving.</p>}
      <label>Assignee <select className="pf-form-input" value={assignee} onChange={(event) => setAssignee(event.target.value)}><option value="">None</option>{members.map((member) => <option key={member.id} value={member.id}>@{member.username}</option>)}</select></label>
      {error && <p role="alert">{error}</p>}
    </div>
    <footer className="group-task-form__footer"><button type="button" className="pf-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="pf-btn-primary" disabled={saving || !title.trim()}>{saving ? "Saving..." : "Save Changes"}</button></footer>
  </form></div>;
}

export function GroupTasksPage({ user, onSignOut }: { user?: AuthUser; onSignOut: () => void }) {
  const { teamId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const chatTaskId = searchParams.get("task");
  const { stats } = useSharedTasks();
  const [group, setGroup] = useState<GroupSummary | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [tasks, setTasks] = useState<GroupTask[]>([]);
  const [loadedTeamId, setLoadedTeamId] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [version, setVersion] = useState(0);
  const [chatVersion, setChatVersion] = useState(0);
  const [commentVersion, setCommentVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"create" | GroupTask | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [chatTask, setChatTask] = useState<GroupTask | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [clockTick, setClockTick] = useState(() => Date.now());
  const refreshedDeadline = useRef<string | null>(null);
  const loadedQuery = useRef("");
  const chatTaskIdRef = useRef(chatTaskId);
  chatTaskIdRef.current = chatTaskId;

  useEffect(() => {
    if (!chatTaskId) {
      setChatTask(null);
      setChatError("");
      return;
    }
    const controller = new AbortController();
    setChatLoading(true);
    setChatError("");
    void fetchGroupTask(teamId, chatTaskId, controller.signal).then((task) => {
      if (!controller.signal.aborted) setChatTask(task);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) { setChatTask(null); setChatError(reason instanceof Error ? reason.message : "Could not load task."); }
    }).finally(() => {
      if (!controller.signal.aborted) setChatLoading(false);
    });
    return () => controller.abort();
  }, [teamId, chatTaskId, chatVersion]);

  function openChat(taskId: string) {
    const next = new URLSearchParams(searchParams);
    next.set("task", taskId);
    setSearchParams(next);
  }

  function closeChat() {
    const next = new URLSearchParams(searchParams);
    next.delete("task");
    setSearchParams(next);
  }

  useEffect(() => {
    let active = true;
    setError("");
    void fetchGroups().then((groups) => {
      if (!active) return;
      const found = groups.find((item) => item.id === teamId);
      if (!found) { setError("Team not found or access denied."); return; }
      setGroup(found);
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load team."); });
    return () => { active = false; };
  }, [teamId, version]);

  useEffect(() => {
    let active = true;
    void fetchGroupMembers(teamId).then((list) => {
      if (active) setMembers(list);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load team members.");
    });
    return () => { active = false; };
  }, [teamId]);

  useEffect(() => {
    const controller = new AbortController();
    const query = JSON.stringify([teamId, page, status, assignee]);
    setLoading(loadedQuery.current !== query);
    setError("");
    void fetchGroupTasks(teamId, page, status, assignee, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      const maxPage = Math.max(1, Math.ceil(result.pagination.total / 20));
      if (page > maxPage) {
        setPage(maxPage);
        return;
      }
      loadedQuery.current = query;
      setTasks(result.items); setTotal(result.pagination.total); setLoadedTeamId(teamId); setLoading(false);
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : "Could not load tasks."); setLoading(false);
    });
    return () => controller.abort();
  }, [teamId, page, status, assignee, version]);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    if (!teamId) return;
    const stream = new EventSource(`/api/groups/${teamId}/events`);
    let timer: number | undefined;
    let pendingTask = false;
    let pendingChat = false;
    let pendingComments = false;
    const schedule = () => {
      if (timer !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (pendingTask) refresh();
        if (pendingChat) setChatVersion((value) => value + 1);
        if (pendingComments) setCommentVersion((value) => value + 1);
        pendingTask = pendingChat = pendingComments = false;
      }, 100);
    };
    // Also refresh on the initial open: events may occur while the first GET is in flight.
    stream.onopen = () => { pendingTask = true; pendingChat = true; pendingComments = true; schedule(); };
    const handleTask = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { groupId: string; taskId: string };
        if (data.groupId !== teamId) return;
        pendingTask = true;
        if (data.taskId === chatTaskIdRef.current) pendingChat = true;
        schedule();
      } catch { /* Ignore malformed events. */ }
    };
    const handleComment = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { groupId: string; taskId: string };
        if (data.groupId === teamId && data.taskId === chatTaskIdRef.current) { pendingComments = true; schedule(); }
      } catch { /* Ignore malformed events. */ }
    };
    stream.addEventListener("task.changed", handleTask as EventListener);
    stream.addEventListener("comment.created", handleComment as EventListener);
    return () => { stream.close(); if (timer !== undefined) window.clearTimeout(timer); };
  }, [teamId, refresh]);

  useEffect(() => {
    if (!group || group.id !== teamId || loadedTeamId !== teamId) return;

    const now = Date.now();
    const midnight = new Date(`${getTodayDateString()}T00:00:00+07:00`).getTime() + 86_400_000;
    const deadlines = tasks
      .flatMap((task) => task.deadline ? [new Date(task.deadline).getTime()] : [])
      .filter((deadline) => deadline >= now);
    const nextGroupDeadline = group.stats.nextOverdueDeadline
      ? new Date(group.stats.nextOverdueDeadline).getTime()
      : Infinity;
    const deadlineKey = `${teamId}:${group.stats.nextOverdueDeadline}`;
    const shouldRefreshPastDeadline = nextGroupDeadline <= now && refreshedDeadline.current !== deadlineKey;
    const nextStatsUpdate = shouldRefreshPastDeadline
      ? now
      : nextGroupDeadline >= now ? nextGroupDeadline : Infinity;
    const nextUpdate = Math.min(midnight, ...deadlines, nextStatsUpdate);
    const delay = Math.max(1, Math.min(nextUpdate - now + 1, 2_147_483_647));
    const timer = window.setTimeout(() => {
      if (nextGroupDeadline <= Date.now()) refreshedDeadline.current = deadlineKey;
      setClockTick(Date.now());
      refresh();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [group, teamId, loadedTeamId, tasks, clockTick, refresh]);

  async function run(action: () => Promise<unknown>) {
    try { setError(""); await action(); refresh(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update task."); }
  }
  const currentGroup = group?.id === teamId ? group : null;
  const hasTaskData = loadedTeamId === teamId;
  const host = currentGroup?.role === "HOST";
  const currentTime = Date.now();
  const past = (task: GroupTask) => task.deadline !== null && new Date(task.deadline).getTime() < currentTime;
  const groups = [{ label: "Overdue", items: tasks.filter(past) }, { label: "Upcoming", items: tasks.filter((task) => !past(task)) }];
  const pages = Math.max(1, Math.ceil(total / 20));
  return <>
    <AppShell user={user} onSignOut={onSignOut} taskCountBadge={stats.total} showPrimaryAction={host} primaryActionLabel="New Task" onPrimaryAction={() => setDialog("create")}>
      <main className="pf-content team-content">
        {chatTaskId ? (chatTask?.id === chatTaskId && chatTask.groupId === teamId
          ? <GroupTaskChat key={chatTaskId} task={chatTask} user={user} onBack={closeChat} liveVersion={commentVersion} />
          : <section className="team-chat-page"><p className="team-chat-page__breadcrumb"><button type="button" className="team-chat-back" onClick={closeChat}><ArrowLeftIcon /> Team Tasks</button></p>{chatError ? <p role="alert">{chatError}</p> : chatLoading && <p role="status">Loading task...</p>}</section>) : <>
        <div className="team-heading"><div className="team-heading__copy"><p><Link to="/team/tasks" className="team-heading__back"><ArrowLeftIcon /> My Teams</Link> / <span className="team-heading__group-name">{currentGroup?.name ?? "Team"}</span></p><h1>Team Tasks</h1><p className="team-heading__description">{currentGroup?.description}</p></div></div>
        {currentGroup && <section className="pf-stats-grid team-stats-grid" aria-label="Team task statistics">
          <article className="pf-stat-card"><div className="pf-stat-card__top"><span className="pf-stat-card__label">Due Today Completed</span><span className="pf-stat-card__icon">✓</span></div><div className="pf-stat-card__value-row"><span className="pf-stat-card__value">{currentGroup.stats.doneToday}</span><span className="pf-stat-card__sub">/ {currentGroup.stats.dueToday} done</span></div></article>
          <article className="pf-stat-card"><div className="pf-stat-card__top"><span className="pf-stat-card__label">Total Tasks</span><span className="pf-stat-card__icon">☰</span></div><div className="pf-stat-card__value-row"><span className="pf-stat-card__value">{currentGroup.stats.total}</span></div><p className="pf-stat-card__footnote">{currentGroup.stats.done} completed overall</p></article>
          <article className="pf-stat-card"><div className="pf-stat-card__top"><span className="pf-stat-card__label">Open Tasks</span><span className="pf-stat-card__icon">↗</span></div><div className="pf-stat-card__value-row"><span className="pf-stat-card__value">{currentGroup.openTaskCount}</span></div><p className="pf-stat-card__footnote">{currentGroup.stats.inProgress} currently in progress</p></article>
          <article className="pf-stat-card"><div className="pf-stat-card__top"><span className="pf-stat-card__label">Overdue Attention</span><span className="pf-stat-card__icon team-stats-grid__warning">!</span></div><div className="pf-stat-card__value-row"><span className="pf-stat-card__value">{currentGroup.stats.overdue}</span></div><p className="pf-stat-card__footnote">Prioritize overdue tasks first</p></article>
        </section>}
        <div className="team-list-toolbar"><div className="team-tabs"><button type="button" className="active">Tasks</button></div>
          <TeamTaskFilters members={members} assignee={assignee} status={status}
            onMember={value => { setAssignee(value); setPage(1); }}
            onStatus={value => { setStatus(value); setPage(1); }} />
        </div>
        {error && <p role="alert">{error}</p>}
        {loading && hasTaskData && <p className="group-task-updating" role="status">Updating tasks...</p>}
        {!hasTaskData ? (loading && <p className="group-task-empty">Loading tasks...</p>) : <fieldset className="group-task-results" disabled={loading} aria-busy={loading}>
        {!tasks.length ? <p className="group-task-empty">No tasks found.</p> : groups.map((section) => section.items.length > 0 && <section key={section.label} className="group-task-section"><h2>{section.label} <span>{section.items.length}</span></h2>
          {section.items.map(task => <GroupTaskCard key={task.id} title={task.title} description={task.description}
            completed={task.status === "DONE"} expanded={Boolean(expanded[task.id])}
            onExpand={() => setExpanded(old => ({ ...old, [task.id]: !old[task.id] }))}
            indicator={<button type="button" className={`pf-task-checkbox ${task.status === "DONE" ? "pf-task-checkbox--checked" : ""}`} aria-label={`Toggle ${task.title}`} onClick={() => void run(() => updateGroupTaskStatus(teamId, task.id, task.status === "DONE" ? "TODO" : "DONE"))}>{task.status === "DONE" && <CheckIcon />}</button>}
            meta={<><select className={`pf-status-select pf-status-select--${task.status === "DONE" ? "completed" : task.status === "IN_PROGRESS" ? "in_progress" : "todo"}`} value={task.status} onChange={(event) => void run(() => updateGroupTaskStatus(teamId, task.id, event.target.value as GroupTask["status"]))}><option value="TODO">Todo</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option></select>
                <span className="pf-meta-item group-task-assignee" title={task.assignee ? `@${task.assignee.username}` : "Unassigned"}>{task.assignee ? `@${task.assignee.username}` : "Unassigned"}</span>
                <span className={`pf-meta-item ${task.status !== "DONE" && past(task) ? "pf-meta-item--overdue" : ""}`}><ClockIcon /> {task.deadline ? `${deadlineFields(task.deadline).date}, ${deadlineFields(task.deadline).time}` : "No deadline"}</span>
                {task.subtasks.length > 0 && <span className="pf-meta-item"><CornerDownRightIcon /> {task.subtasks.filter((item) => item.status === "DONE").length}/{task.subtasks.length} subtasks</span>}</>}
            actions={host && <div className="pf-task-actions"><button type="button" className="pf-task-edit-btn" onClick={() => setDialog(task)}>Edit</button><button type="button" className="pf-task-delete-btn" onClick={() => { if (window.confirm(`Delete "${task.title}"?`)) void run(() => deleteGroupTask(teamId, task.id)); }}>Delete</button></div>}>
            <button type="button" className="team-task-chat-link" onClick={() => openChat(task.id)} aria-label={`Open team chat for ${task.title}`}><TeamChatIcon /><span>Team chat</span></button>
              {expanded[task.id] && <GroupSubtasks groupId={teamId} task={task} onChange={refresh} onError={setError} />}
          </GroupTaskCard>)}
        </section>)}
        </fieldset>}
        <nav className="group-task-pagination" aria-label="Task pages"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {pages} · {total} tasks</span><button type="button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>Next</button></nav>
        </>}
      </main>
    </AppShell>
    {host && !chatTaskId && (
      <button
        type="button"
        className="pf-ai-fab"
        onClick={() => setAiModalOpen(true)}
        aria-label="Open AI Task Suggestion"
        title="AI Task Suggestion"
      >
        <svg
          className="pf-ai-fab__icon"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2L14.2 8.2C14.7 9.6 15.8 10.7 17.2 11.2L22 13L17.2 14.8C15.8 15.3 14.7 16.4 14.2 17.8L12 22L9.8 17.8C9.3 16.4 8.2 15.3 6.8 14.8L2 13L6.8 11.2C8.2 10.7 9.3 9.6 9.8 8.2L12 2Z"
            fill="currentColor"
          />
          <path
            d="M19 3L19.7 5.3L22 6L19.7 6.7L19 9L18.3 6.7L16 6L18.3 5.3L19 3Z"
            fill="currentColor"
            opacity="0.85"
          />
        </svg>
        <span className="pf-ai-fab__tooltip">AI Task Suggestion</span>
      </button>
    )}
    {dialog && <GroupTaskDialog task={dialog === "create" ? null : dialog} members={members} onClose={() => setDialog(null)} onSave={async (input) => { if (dialog === "create") await createGroupTask(teamId, input); else await updateGroupTask(teamId, dialog.id, input); refresh(); }} />}
    {aiModalOpen && host && (
      <AiTaskSuggestionModal key={teamId}
        groupId={teamId}
        members={members}
        onClose={() => setAiModalOpen(false)}
        onConfirmed={refresh}
      />
    )}
  </>;
}