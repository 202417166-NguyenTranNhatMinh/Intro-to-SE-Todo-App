import { useState } from "react";
import type { GroupMember } from "../api";

export function MemberAvatar({ member, className }: { member: GroupMember; className?: string }) {
  const [failed, setFailed] = useState("");
  const name = member.displayName?.trim() || member.username?.trim() || "?";
  const url = member.avatarUrl;
  return <span className={className} aria-hidden="true">
    {url && failed !== url
      ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setFailed(url)} />
      : name.charAt(0).toUpperCase()}
  </span>;
}
