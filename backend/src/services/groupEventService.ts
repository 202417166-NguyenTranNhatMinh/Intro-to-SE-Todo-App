import { Response } from "express";

type GroupEvent = { type: "task.changed" | "comment.created"; groupId: string; taskId: string };
const personalConnections = new Map<string, Set<Response>>();
const connections = new Map<string, Set<Response>>();

export function subscribeToGroup(groupId: string, res: Response) {
  return subscribe(connections, groupId, res);
}

export function subscribeToAssignedTasks(userId: string, res: Response) {
  return subscribe(personalConnections, userId, res);
}

function subscribe(connections: Map<string, Set<Response>>, groupId: string, res: Response) {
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
  broadcast(connections.get(event.groupId), message);
}

export function notifyAssignees(...ids: (string | null | undefined)[]) {
  for (const id of new Set(ids)) {
    if (id) broadcast(personalConnections.get(id), "event: assigned-tasks.changed\ndata: {}\n\n");
  }
}

function broadcast(clients: Set<Response> | undefined, message: string) {
  for (const client of clients ?? []) {
    if (!client.destroyed && !client.writableEnded) {
      try { client.write(message); } catch { client.destroy(); }
    }
  }
}
