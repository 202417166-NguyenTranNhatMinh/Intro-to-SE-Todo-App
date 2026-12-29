import { confirmAiDraftSchema } from "../contracts/ai";

import {
  insertConfirmedAiDraft,
  type AiConfirmResult,
} from "../repo/aiConfirmRepo";

import { requireGroupAccess } from "./groupTaskService";
import { validate } from "../utils/validate";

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

  return insertConfirmedAiDraft(
    userId,
    groupId,
    draft,
  );
}
