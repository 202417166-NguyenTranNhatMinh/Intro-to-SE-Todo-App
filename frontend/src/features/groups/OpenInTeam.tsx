import { Link } from "react-router-dom";
import "./OpenInTeam.css";

export function OpenInTeam({ groupId }: { groupId: string }) {
  return <Link className="open-in-team" to={`/team/groups/${encodeURIComponent(groupId)}/tasks`}>Open in team →</Link>;
}
