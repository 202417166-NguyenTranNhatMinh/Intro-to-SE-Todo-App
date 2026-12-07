const storageKey = "pulseflow_pending_invitation";
const validPath = /^\/invitations\/[a-f0-9]{64}\?action=(accept|reject)$/;

export function savePendingInvitation(path: string): void {
  if (validPath.test(path)) sessionStorage.setItem(storageKey, path);
}
export function getPendingInvitation(): string | null {
  const path = sessionStorage.getItem(storageKey);
  return path && validPath.test(path) ? path : null;
}
export function clearPendingInvitation(): void {
  sessionStorage.removeItem(storageKey);
}
