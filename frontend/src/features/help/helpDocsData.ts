export type HelpTopicId =
  | "all"
  | "getting-started"
  | "personal"
  | "calendar"
  | "teams"
  | "account";

export type HelpIconKey =
  | "tasks"
  | "calendar"
  | "team"
  | "group-tasks"
  | "profile"
  | "settings";

export interface HelpTopicTab {
  id: HelpTopicId;
  label: string;
}

export interface QuickStartStep {
  step: string;
  title: string;
  description: string;
}

export interface HelpGuideStep {
  lead: string;
  detail: string;
}

export interface CalendarStatusBadge {
  tone: "ontrack" | "overdue";
  label: string;
  meaning: string;
}

export interface PermissionMatrixRow {
  capability: string;
  host: boolean;
  member: boolean;
}

export interface HelpGuideCard {
  id: string;
  topics: Exclude<HelpTopicId, "all">[];
  icon: HelpIconKey;
  title: string;
  summary: string;
  steps: HelpGuideStep[];
  calendarBadges?: CalendarStatusBadge[];
  permissionRows?: PermissionMatrixRow[];
  ctaLabel: string;
  ctaTo: string;
  keywords: string;
}

export interface HelpFaqItem {
  id: string;
  topics: Exclude<HelpTopicId, "all">[];
  question: string;
  answer: string;
}

export const HELP_TOPICS: HelpTopicTab[] = [
  { id: "all", label: "All Topics" },
  { id: "getting-started", label: "Getting Started" },
  { id: "personal", label: "Personal Tasks" },
  { id: "calendar", label: "Calendar" },
  { id: "teams", label: "Teams & Group Tasks" },
  { id: "account", label: "Account & Settings" },
];

export const QUICK_START_STEPS: QuickStartStep[] = [
  {
    step: "1",
    title: "Sign in & set @username",
    description:
      "Click Continue with Google and claim a unique 3–30 character handle so teammates can invite you to shared groups.",
  },
  {
    step: "2",
    title: "Plan Tasks & Calendar",
    description:
      "Add tasks with Quick Add or + Add Task, sort by Importance or Time, and track scheduled deadlines across Day, Week, and Month.",
  },
  {
    step: "3",
    title: "Work in Teams & chat",
    description:
      "Create a team as Host to assign group tasks and discuss work live, or check Group Tasks for work assigned directly to you.",
  },
];

export const HELP_GUIDES: HelpGuideCard[] = [
  {
    id: "guide-getting-started",
    topics: ["getting-started", "account"],
    icon: "profile",
    title: "Sign In, Username & Profile",
    summary:
      "Get started with your Google account and set up the @username teammates use to find you.",
    steps: [
      {
        lead: "Google Sign-In:",
        detail:
          "Click Continue with Google on the welcome sign-in screen to open your workspace securely.",
      },
      {
        lead: "Required @username:",
        detail:
          "First-time accounts pick a unique lowercase @username (3–30 letters, digits, or underscores) before using tasks and teams.",
      },
      {
        lead: "Update anytime:",
        detail:
          "Open Profile from the left menu and click Change Username whenever you want a new handle.",
      },
    ],
    ctaLabel: "Open Profile",
    ctaTo: "/profile",
    keywords: "sign in google account username handle profile rename getting started",
  },
  {
    id: "guide-personal-tasks",
    topics: ["personal"],
    icon: "tasks",
    title: "My Tasks & Subtasks",
    summary:
      "Capture personal to-dos fast, split bigger work into subtasks, and keep priorities clear.",
    steps: [
      {
        lead: "Quick Add vs + Add Task:",
        detail:
          "Use Quick Add to save a task due by end of today (11:59 PM UTC+7), or click + Add Task (or + New Task in the sidebar) to set importance, deadline, notes, and subtasks.",
      },
      {
        lead: "Importance & Time views:",
        detail:
          "Switch between View: Importance (surfaces Important & Overdue items first) and View: Time (earliest deadline first). Your view stays saved for your account.",
      },
      {
        lead: "Statuses & Overdue alerts:",
        detail:
          "Move tasks between Todo, In progress, and Done. Open tasks past their deadline flag as Overdue automatically, while Done tasks move to Completed.",
      },
    ],
    ctaLabel: "Open My Tasks",
    ctaTo: "/personal",
    keywords: "my tasks personal quick add new task modal subtask importance time overdue status done",
  },
  {
    id: "guide-calendar",
    topics: ["calendar"],
    icon: "calendar",
    title: "Personal Calendar",
    summary:
      "See your personal deadlines and assigned team deadlines side by side on one timeline.",
    steps: [
      {
        lead: "Day, Week & Month:",
        detail:
          "Switch tabs to view hourly timelines or your full month, or click + New Task in the sidebar to schedule a personal task. Tasks without a deadline stay in My Tasks.",
      },
      {
        lead: "Day at a glance & Details:",
        detail:
          "Pick any date on the mini calendar to inspect Due, Done, and Overdue counts, or click any task item to view Task details.",
      },
    ],
    calendarBadges: [
      {
        tone: "ontrack",
        label: "On track / Done",
        meaning: "Blue items indicate scheduled tasks ahead of deadline or completed.",
      },
      {
        tone: "overdue",
        label: "Overdue",
        meaning: "Red items highlight unfinished tasks whose deadline has passed.",
      },
    ],
    ctaLabel: "Open Calendar",
    ctaTo: "/calendar",
    keywords: "calendar schedule day week month mini deadline color blue red overdue overview",
  },
  {
    id: "guide-teams",
    topics: ["teams"],
    icon: "team",
    title: "Teams, Invitations & Host Roles",
    summary:
      "Build groups, invite teammates by @username, manage permissions, and collaborate live.",
    steps: [
      {
        lead: "Managed & Joined Teams:",
        detail:
          "Click Team in the sidebar to open My Teams. Teams you start via Create team appear under Managed Teams (Host); teams you join appear under Joined Teams (Member).",
      },
      {
        lead: "Invitations & Live Updates:",
        detail:
          "Hosts click Invite member with a teammate's @username (email links stay valid for 6 days). Changes to Team Tasks and Team chat sync live automatically.",
      },
    ],
    permissionRows: [
      { capability: "Create, edit, assign & delete tasks", host: true, member: false },
      { capability: "Invite members by @username", host: true, member: false },
      { capability: "Update task status & subtasks", host: true, member: true },
      { capability: "Discuss in Team chat", host: true, member: true },
    ],
    ctaLabel: "Open My Teams",
    ctaTo: "/team/tasks",
    keywords: "team my teams team tasks host member invite email permission matrix live chat comment",
  },
  {
    id: "guide-group-tasks",
    topics: ["teams"],
    icon: "group-tasks",
    title: "Group Tasks Overview",
    summary:
      "Track every group task assigned directly to you across all teams in one focused list.",
    steps: [
      {
        lead: "All assigned team work:",
        detail:
          "Open Group Tasks in the sidebar to view tasks assigned to you across every team, ordered by earliest deadline.",
      },
      {
        lead: "Filter by date range:",
        detail:
          "Select Start date and End date then click Search to focus on specific days or upcoming deadlines.",
      },
      {
        lead: "Jump into the team:",
        detail:
          "Expand subtasks inline or click Open in team on any card to update progress or reply in Team chat.",
      },
    ],
    ctaLabel: "Open Group Tasks",
    ctaTo: "/group-tasks",
    keywords: "group tasks assigned cross team filter start end date search open in team subtasks",
  },
  {
    id: "guide-settings",
    topics: ["account"],
    icon: "settings",
    title: "Appearance & Settings",
    summary:
      "Switch between Light and Dark themes and keep your workspace comfortable day or night.",
    steps: [
      {
        lead: "Light & Dark themes:",
        detail:
          "Open Settings in the left menu and choose Light or Dark under Appearance with live previews.",
      },
      {
        lead: "Saved per account:",
        detail:
          "Your selected theme is remembered separately for your signed-in account and stays synced across open tabs.",
      },
      {
        lead: "Signing out safely:",
        detail:
          "Click Sign out in the left menu on shared devices to end your session without losing your saved tasks or theme.",
      },
    ],
    ctaLabel: "Open Settings",
    ctaTo: "/settings",
    keywords: "settings appearance theme light dark mode sync tabs sign out account",
  },
];

export const HELP_FAQS: HelpFaqItem[] = [
  {
    id: "faq-calendar-missing",
    topics: ["calendar"],
    question: "Why don't some of my tasks appear on Calendar?",
    answer:
      "Only tasks that have a deadline date appear on Calendar (including personal tasks and group tasks assigned to you). Unscheduled tasks stay in My Tasks so your timeline focuses strictly on dated work.",
  },
  {
    id: "faq-change-username",
    topics: ["getting-started", "account"],
    question: "Can I change my @username later without losing my data?",
    answer:
      "Yes. Open Profile from the left menu and click Change Username to pick a new handle. All of your personal tasks, calendar deadlines, and team memberships remain intact.",
  },
  {
    id: "faq-host-vs-member",
    topics: ["teams"],
    question: "Why can't I see + New Task, Edit, or Delete inside a team?",
    answer:
      "Only the team Host can create, edit, assign, or delete group tasks. As a Member, you can view the team's full task list, update any task's status, manage subtasks, and message in Team chat.",
  },
  {
    id: "faq-notifications-bell",
    topics: ["teams"],
    question: "How does the Notifications bell at the top right work?",
    answer:
      "Clicking the bell icon checks how many pending team invitations are waiting for your account and reminds you to open the invitation link sent to your email inbox.",
  },
  {
    id: "faq-expired-invitation",
    topics: ["teams", "getting-started"],
    question: "What should I do if an email invitation link expires?",
    answer:
      "Team invitation links stay valid for 6 days. If a link expires or fails to open, ask the team Host to send a fresh invitation from My Teams → Invite member using your @username.",
  },
  {
    id: "faq-team-sync-and-chat",
    topics: ["teams"],
    question: "Do I need to refresh the page to see Team chat or group task updates?",
    answer:
      "No. When you have Team Tasks or Team chat open, updates made by your teammates sync live automatically without reloading the page.",
  },
  {
    id: "faq-team-vs-group-tasks",
    topics: ["teams"],
    question: "What is the difference between Team and Group Tasks in the sidebar?",
    answer:
      "Team opens My Teams so you can create teams, invite members, and manage each team's full board and chat. Group Tasks gathers only the group tasks assigned specifically to you across all your teams.",
  },
  {
    id: "faq-timezone-overdue",
    topics: ["personal", "calendar"],
    question: "What timezone does PulseFlow use for deadlines and Overdue warnings?",
    answer:
      "All personal and team deadlines run on Vietnam time (UTC+7). Overdue badges and counters refresh automatically as soon as a deadline passes or when you return to the tab.",
  },
  {
    id: "faq-theme-storage",
    topics: ["account"],
    question: "Will my Light or Dark theme apply to other accounts on this computer?",
    answer:
      "No. Theme preferences are remembered separately for each signed-in account on the current browser, so signing in with another account preserves each person's own Light or Dark choice.",
  },
];
