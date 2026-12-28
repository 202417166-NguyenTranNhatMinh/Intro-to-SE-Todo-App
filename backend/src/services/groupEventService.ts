import { Response } from "express";

type GroupEvent = { type: "task.changed" | "comment.created"; groupId: string; taskId: string };
const connections = new Map<string, Set<Response>>();

export function subscribeToGroup(groupId: string, res: Response) {
  const clients = connections.get(groupId) ?? new Set<Response>();
  clients.add(res);
  connections.set(groupId, clients);
  return () => {
    clients.delete(res);
    if (clients.size === 0) connections.delete(groupId);
  };
}

export function publishGroupEvent(event: GroupEvent) {
  const message = `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
  for (const client of connections.get(event.groupId) ?? []) {
    if (!client.destroyed && !client.writableEnded) {
      try { client.write(message); } catch { client.destroy(); }
    }
  }
}
