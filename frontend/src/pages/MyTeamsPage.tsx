import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import type { AuthUser } from "../features/auth/types";
import { inviteGroupMember, fetchGroups, createGroup, fetchInvitationCount } from "../features/groups/api";
import { CirclePlusIcon } from "../components/icons/CirclePlusIcon";
import { type TeamRole, type TeamSummary } from "../features/teams/data";
import { useSharedTasks } from "../features/tasks/TasksContext";
import "./MyTeamsPage.css";

const roleLabels: Record<TeamRole, string> = {
  host: "Host",
  worker: "Member",
};

function openTeam(navigate: ReturnType<typeof useNavigate>, team: TeamSummary) {
  navigate(`/team/groups/${team.id}/tasks`);
}

export function MyTeamsPage({
  onSignOut,
  user,
}: {
  onSignOut: () => void;
  user?: AuthUser;
}) {
  const navigate = useNavigate();
  const { stats } = useSharedTasks();
  const [search, setSearch] = useState("");
  const [teamMode, setTeamMode] = useState<TeamRole>("host");
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadTeams() {
    const groups = await fetchGroups();
    setTeams(groups.map((group) => ({
      id: group.id, name: group.name, role: group.role === "HOST" ? "host" : "worker",
      description: group.description, memberCount: group.memberCount, openTaskCount: group.openTaskCount,
      joinedOn: new Date(group.joinedAt).toLocaleDateString("en-GB"),
      avatarInitials: group.members.map((member) => (member.displayName || member.username || "U").trim().charAt(0).toUpperCase()),
      iconText: group.name.trim().charAt(0).toUpperCase(), accent: "blue",
    })));
  }
  useEffect(() => {
    void loadTeams()
      .catch((error) => setLoadError(error instanceof Error ? error.message : "Could not load teams."))
      .finally(() => setLoadingTeams(false));
    void fetchInvitationCount().then((result) => setPendingCount(result.count)).catch(() => setLoadError("Could not load invitations."));
  }, []);
  async function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupName.trim() || creating) return;
    setCreating(true); setLoadError("");
    try { await createGroup(groupName.trim(), groupDescription); await loadTeams(); setShowCreate(false); setGroupName(""); setGroupDescription(""); }
    catch (error) { setLoadError(error instanceof Error ? error.message : "Could not create group."); }
    finally { setCreating(false); }
  }
  const [showInviteBanner, setShowInviteBanner] = useState(true);
  const [showTeamPicker, setShowTeamPicker] = useState(false);
  const [inviteTeam, setInviteTeam] = useState<TeamSummary | null>(null);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  const hostTeamCount = teams.filter((team) => team.role === "host").length;
  const workerTeamCount = teams.filter((team) => team.role === "worker").length;
  const filteredTeams = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return teams.filter((team) => {
      const matchesSearch =
        !query ||
        `${team.name} ${team.description}`.toLocaleLowerCase().includes(query);
      return matchesSearch && team.role === teamMode;
    });
  }, [search, teamMode, teams]);

  function openInviteDialog(team: TeamSummary) {
    setInviteTeam(team);
    setInviteUsername("");
    setInviteError("");
    setInviteSuccess("");
  }

  function closeInviteDialog() {
    setInviteTeam(null);
    setInviteError("");
    setInviteSuccess("");
  }

  async function submitInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteTeam) return;

    const username = inviteUsername.trim();
    if (!username) {
      setInviteError("Enter a username to invite.");
      return;
    }
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        inviteTeam.id,
      )
    ) {
      setInviteError(
        "This sample team is not connected to a saved group and cannot send invitations yet.",
      );
      return;
    }

    setIsSendingInvite(true);
    setInviteError("");
    setInviteSuccess("");
    try {
      const invitation = await inviteGroupMember(inviteTeam.id, username);
      const expiry = new Date(invitation.expiresAt).toLocaleString("en-US");
      setInviteSuccess(`Invitation sent. It expires on ${expiry}.`);
      setInviteUsername("");
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : "Could not send the invitation.",
      );
    } finally {
      setIsSendingInvite(false);
    }
  }

  return (
    <AppShell
      primaryActionLabel="New Task"
      showPrimaryAction={teamMode === "host"}
      onPrimaryAction={() => setShowTeamPicker(true)}
      taskCountBadge={stats.total}
      user={user}
      onSignOut={onSignOut}
    >
      <main className="pf-content my-teams-content">
        {showInviteBanner && pendingCount > 0 && (
          <section className="my-teams-invite" aria-label="Group invitation">
            <span className="my-teams-invite__icon" aria-hidden="true">✉</span>
            <p>
              You have <strong>{pendingCount} pending {pendingCount === 1 ? "invitation" : "invitations"}</strong> to join a new team.
            </p>
            <button
              type="button"
              className="my-teams-invite__close"
              aria-label="Dismiss invitation notice"
              onClick={() => setShowInviteBanner(false)}
            >
              ×
            </button>
          </section>
        )}

        <header className="my-teams-header">
          <div>
            <h1>
              My Teams <span>{filteredTeams.length} teams</span>
            </h1>
            <p>Manage the teams you host and view teams you have joined.</p>
          </div>
          <div className="my-teams-filters">
            <label className="my-teams-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teams..."
                aria-label="Search teams"
              />
            </label>
          </div>
        </header>

        <div className="my-teams-mode-tabs" role="tablist" aria-label="Team categories">
          <button
            type="button"
            role="tab"
            aria-selected={teamMode === "host"}
            className={teamMode === "host" ? "active" : ""}
            onClick={() => {
              setTeamMode("host");
              setShowTeamPicker(false);
            }}
          >
            Managed Teams <span>{hostTeamCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={teamMode === "worker"}
            className={teamMode === "worker" ? "active" : ""}
            onClick={() => {
              setTeamMode("worker");
              setShowTeamPicker(false);
            }}
          >
            Joined Teams <span>{workerTeamCount}</span>
          </button>
        </div>

        {loadError && <p role="alert">{loadError}</p>}
        {teamMode === "host" && <button type="button" className="my-teams-create-btn" onClick={() => setShowCreate(true)}><CirclePlusIcon /> Create team</button>}

        {loadingTeams ? <p role="status">Loading teams...</p> : filteredTeams.length > 0 ? (
          <section className="my-teams-grid" aria-label="Team list">
            {filteredTeams.map((team) => (
              <article className="my-team-card" key={team.id}>
                <header className="my-team-card__header">
                  <span
                    className={`my-team-card__icon my-team-card__icon--${team.accent}`}
                    aria-hidden="true"
                  >
                    {team.iconText}
                  </span>
                  <div className="my-team-card__title">
                    <h2>{team.name}</h2>
                    <span
                      className={`my-team-card__role my-team-card__role--${team.role}`}
                    >
                      {roleLabels[team.role]}
                    </span>
                  </div>
                </header>
                <p className="my-team-card__description">{team.description}</p>
                <div className="my-team-card__stats">
                  <div className="my-team-card__members">
                    <span className="my-team-card__avatars" aria-hidden="true">
                      {team.avatarInitials.map((initials, index) => (
                        <span key={`${team.id}-${initials}-${index}`}>{initials}</span>
                      ))}
                    </span>
                    <span>{team.memberCount} members</span>
                  </div>
                  <span className="my-team-card__tasks">
                    <span aria-hidden="true">✓</span>
                    {team.openTaskCount} open tasks
                  </span>
                </div>
                <footer className="my-team-card__footer">
                  <span>Joined: {team.joinedOn}</span>
                  {team.role === "host" && (
                    <button
                      type="button"
                      onClick={() => openInviteDialog(team)}
                    >
                      Invite member
                    </button>
                  )}
                  <button type="button" onClick={() => openTeam(navigate, team)}>
                    Open team
                  </button>
                </footer>
              </article>
            ))}
          </section>
        ) : (
          <div className="my-teams-empty" role="status">
            No teams match your search.
          </div>
        )}
      </main>

      {showCreate && <div className="my-teams-picker-backdrop" onMouseDown={() => { if (!creating) setShowCreate(false); }}>
        <form className="my-teams-picker my-teams-invite-dialog" role="dialog" aria-modal="true" aria-labelledby="create-team-title" onSubmit={(event) => void submitGroup(event)} onMouseDown={(event) => event.stopPropagation()}>
          <header><div><p>Managed Teams</p><h2 id="create-team-title">Create team</h2></div><button type="button" aria-label="Close" onClick={() => setShowCreate(false)}>×</button></header>
          <label>Team name<input autoFocus required maxLength={200} value={groupName} onChange={(event) => setGroupName(event.target.value)} /></label>
          <label>Description<textarea maxLength={2000} value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} /></label>
          {loadError && <p role="alert" className="my-teams-invite-dialog__error">{loadError}</p>}
          <footer><button type="button" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" disabled={creating || !groupName.trim()}>{creating ? "Creating..." : "Create team"}</button></footer>
        </form>
      </div>}

      {inviteTeam && (
        <div
          className="my-teams-picker-backdrop"
          role="presentation"
          onMouseDown={closeInviteDialog}
        >
          <form
            className="my-teams-picker my-teams-invite-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-member-title"
            onSubmit={submitInvitation}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <p>{inviteTeam.name}</p>
                <h2 id="invite-member-title">Invite a member</h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={closeInviteDialog}
              >
                ×
              </button>
            </header>
            <label>
              Username
              <input
                autoFocus
                value={inviteUsername}
                onChange={(event) => setInviteUsername(event.target.value)}
                autoComplete="off"
                placeholder="Enter their username"
                disabled={isSendingInvite}
              />
            </label>
            <p className="my-teams-invite-dialog__hint">
              The invitation will expire after 6 days.
            </p>
            {inviteError && (
              <p className="my-teams-invite-dialog__error" role="alert">
                {inviteError}
              </p>
            )}
            {inviteSuccess && (
              <p className="my-teams-invite-dialog__success" role="status">
                {inviteSuccess}
              </p>
            )}
            <footer>
              <button type="button" onClick={closeInviteDialog}>
                Cancel
              </button>
              <button type="submit" disabled={isSendingInvite}>
                {isSendingInvite ? "Sending..." : "Send invitation"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {showTeamPicker && (
        <div
          className="my-teams-picker-backdrop"
          role="presentation"
          onMouseDown={() => setShowTeamPicker(false)}
        >
          <section
            className="my-teams-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-picker-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <p>New Task</p>
                <h2 id="team-picker-title">Choose a team</h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowTeamPicker(false)}
              >
                ×
              </button>
            </header>
            <p>Choose a team to open its task workspace.</p>
            <div className="my-teams-picker__list">
              {teams.filter((team) => team.role === "host").map((team) => (
                <button
                  type="button"
                  key={team.id}
                  onClick={() => openTeam(navigate, team)}
                >
                  {team.name}<span>›</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
