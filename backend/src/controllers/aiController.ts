import { confirmAiDraftForUser } from "../services/aiConfirmService";
import { extractDocumentToMarkdown } from "../services/documentService";
import { AppError } from "../utils/AppError";
import { Response } from "express";

import { AuthenticatedRequest } from "../middlewares/requireAuth";

import { groupIdParamsSchema } from "../contracts/groupTask";

import {
  createAiDraftTextSchema,
  aiDraftResponseSchema,
} from "../contracts/ai";

import { requireGroupAccess } from "../services/groupTaskService";
import { generateAiDraft } from "../services/aiDraftService";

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

  const draft = await generateAiDraft(text);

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

  const draft = await generateAiDraft(text);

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
