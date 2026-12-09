export type TeamRole = "host" | "worker";
export type TeamAccent = "blue" | "purple" | "cyan";

export interface TeamSummary {
  id: string;
  name: string;
  role: TeamRole;
  description: string;
  memberCount: number;
  openTaskCount: number;
  joinedOn: string;
  avatarInitials: string[];
  iconText: string;
  accent: TeamAccent;
}

export const MY_TEAMS: TeamSummary[] = [
  {
    id: "marketing-growth",
    name: "Marketing & Growth",
    role: "host",
    description:
      "Coordinate growth campaigns, optimize conversion funnels, and track performance across marketing channels.",
    memberCount: 12,
    openTaskCount: 8,
    joinedOn: "05/12/2026",
    avatarInitials: ["TT", "MK", "AN"],
    iconText: "MG",
    accent: "blue",
  },
  {
    id: "website-redesign",
    name: "Website Redesign",
    role: "worker",
    description:
      "Refresh the homepage, improve the mobile experience, and optimize page load speed.",
    memberCount: 7,
    openTaskCount: 14,
    joinedOn: "18/12/2026",
    avatarInitials: ["TT", "MK"],
    iconText: "WR",
    accent: "purple",
  },
  {
    id: "product-engineering",
    name: "Product Engineering",
    role: "worker",
    description:
      "Develop core features, maintain system architecture, and keep weekly releases reliable.",
    memberCount: 18,
    openTaskCount: 21,
    joinedOn: "12/11/2026",
    avatarInitials: ["AN", "JL", "DK"],
    iconText: "PE",
    accent: "blue",
  },
  {
    id: "design-system-core",
    name: "Design System Core",
    role: "host",
    description:
      "Standardize UI components, color tokens, typography, and design guidelines across the product.",
    memberCount: 5,
    openTaskCount: 4,
    joinedOn: "20/12/2026",
    avatarInitials: ["TT", "SC"],
    iconText: "DS",
    accent: "blue",
  },
  {
    id: "customer-success",
    name: "Customer Success",
    role: "worker",
    description:
      "Help enterprise customers onboard, gather feedback, and improve customer satisfaction.",
    memberCount: 9,
    openTaskCount: 6,
    joinedOn: "28/10/2026",
    avatarInitials: ["MK", "DR", "JL"],
    iconText: "CS",
    accent: "blue",
  },
  {
    id: "q4-launch-squad",
    name: "Q4 Launch Squad",
    role: "worker",
    description:
      "Coordinate the cross-functional launch plan for PulseFlow 2.0 in Q4.",
    memberCount: 15,
    openTaskCount: 11,
    joinedOn: "22/12/2026",
    avatarInitials: ["TT", "AN", "DK"],
    iconText: "Q4",
    accent: "purple",
  },
];
