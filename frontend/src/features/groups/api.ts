type ApiResponse<T> = {
  status: number;
  message: string;
  data: T | null;
};

interface GroupInvitation {
  id: string;
  status: "PENDING";
  expiresAt: string;
}

export async function inviteGroupMember(
  groupId: string,
  username: string,
): Promise<GroupInvitation> {
  const response = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/invitations`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    },
  );

  let result: ApiResponse<GroupInvitation> | null = null;
  try {
    result = (await response.json()) as ApiResponse<GroupInvitation>;
  } catch {
    throw new Error("Could not read the invitation response.");
  }

  if (!response.ok || !result?.data) {
    throw new Error(
      result?.message || `Could not send the invitation (HTTP ${response.status}).`,
    );
  }

  return result.data;
}
