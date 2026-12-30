import { consumeGroupDraft } from "../services/ai/aiDraftLimit";
import { confirmAiDraftForUser } from "../services/ai/aiConfirmService";
import { extractDocumentToMarkdown } from "../services/ai/documentService";
import { AppError } from "../utils/AppError";
import { Response } from "express";

import { AuthenticatedRequest } from "../middlewares/requireAuth";

import { groupIdParamsSchema } from "../contracts/groupTask";

import {
  createAiDraftTextSchema,
  aiDraftResponseSchema,
} from "../contracts/ai";

import { requireGroupAccess } from "../services/groups/groupTaskService";
import { generateAiDraft } from "../services/ai/aiDraftService";

import { validate } from "../utils/validate";
import { sendSuccess } from "../utils/response";

// 1. CREATE AI DRAFT FROM TEXT

export async function createAiTextDraft(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId } = validate(
    groupIdParamsSchema,
    req.params,
  );

  await requireGroupAccess(
    req.userId!,
    groupId,
    true,
  );

  const { text } = validate(
    createAiDraftTextSchema,
    req.body,
  );

  const draft = await generateLimitedDraft(text, req.userId!, groupId, res);

  return sendSuccess(
    res,
    draft,
    "AI task draft generated",
    200,
    aiDraftResponseSchema,
  );
}

// 2. CREATE AI DRAFT FROM FILE

export async function createAiFileDraft(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId } = validate(
    groupIdParamsSchema,
    req.params,
  );

  await requireGroupAccess(
    req.userId!,
    groupId,
    true,
  );

  if (!req.file) {
    throw AppError.badRequest(
      "One PDF or DOCX file is required.",
    );
  }

  const text = await extractDocumentToMarkdown(
    req.file,
  );

  const draft = await generateLimitedDraft(text, req.userId!, groupId, res);

  return sendSuccess(
    res,
    draft,
    "AI task draft generated",
    200,
    aiDraftResponseSchema,
  );
}

// 3. CONFIRM AI DRAFT

export async function confirmAiDraft(
  req: AuthenticatedRequest,
  res: Response,
) {
  const { groupId } = validate(
    groupIdParamsSchema,
    req.params,
  );

  const result = await confirmAiDraftForUser(
    req.userId!,
    groupId,
    req.body,
  );

  return sendSuccess(
    res,
    result,
    "AI tasks created successfully",
    201,
  );
}

async function generateLimitedDraft(text: string, userId: string, groupId: string, res: Response) {
  return generateAiDraft(text, async () => {
    try {
      await consumeGroupDraft(userId, groupId);
    } catch (error) {
      if (error instanceof AppError && error.status === 429) {
        if ((error.data as { limit?: string }).limit === "daily") {
          res.setHeader("X-AI-Limit", "daily");
        }
        res.setHeader("Retry-After", String((error.data as { retryAfter: number }).retryAfter));
      }
      throw error;
    }
  });
}
