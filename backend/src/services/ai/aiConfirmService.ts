import { notifyAssignees, publishGroupEvent } from "../groups/groupEventService";
import { confirmAiDraftSchema } from "../../contracts/ai";

import {
  insertConfirmedAiDraft,
  type AiConfirmResult,
} from "../../repo/aiConfirmRepo";

import { requireGroupAccess } from "../groups/groupTaskService";
import { validate } from "../../utils/validate";

// 1. CONFIRM AI DRAFT

export async function confirmAiDraftForUser(
  userId: string,
  groupId: string,
  input: unknown,
): Promise<AiConfirmResult> {
  await requireGroupAccess(
    userId,
    groupId,
    true,
  );

  const draft = validate(
    confirmAiDraftSchema,
    input,
  );

  const result = await insertConfirmedAiDraft(
    userId,
    groupId,
    draft,
  );

  // The repository resolves only after COMMIT.
  for (const taskId of result.taskIds) {
    publishGroupEvent({ type: "task.changed", groupId, taskId });
  }
  notifyAssignees(...draft.tasks.map(task => task.assigneeId));
  return result;
}
