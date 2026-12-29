import { Response } from "express";
import jwt from "jsonwebtoken";
import { groupIdParamsSchema } from "../contracts/groupTask";
import { AuthenticatedRequest } from "../middlewares/requireAuth";
import { subscribeToAssignedTasks, subscribeToGroup } from "../services/groups/groupEventService";
import { requireGroupAccess } from "../services/groups/groupTaskService";
import { validate } from "../utils/validate";

export async function streamGroupEvents(req: AuthenticatedRequest, res: Response) {
  const { groupId } = validate(groupIdParamsSchema, req.params);
  await requireGroupAccess(req.userId!, groupId);
  openStream(req, res, () => subscribeToGroup(groupId, res));
}

export function streamAssignedTasks(req: AuthenticatedRequest, res: Response) {
  openStream(req, res, () => subscribeToAssignedTasks(req.userId!, res));
}

function openStream(req: AuthenticatedRequest, res: Response, subscribe: () => () => void) {
  // The token was verified by requireAuth. Do not keep streams alive beyond its expiry.
  const claims = jwt.decode(req.cookies.session);
  const expiresAt = typeof claims === "object" && claims?.exp ? claims.exp * 1000 : Date.now();
  if (expiresAt <= Date.now()) { res.status(401).end(); return; }
  res.status(200).set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  const unsubscribe = subscribe();
  res.write(": connected\n\n");
  const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 25000);
  const expiry = setTimeout(() => res.end(), Math.min(expiresAt - Date.now(), 2147483647));
  res.on("close", () => { clearInterval(heartbeat); clearTimeout(expiry); unsubscribe(); });
}
