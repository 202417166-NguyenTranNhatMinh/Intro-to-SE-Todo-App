import {
  aiDraftResponseSchema,
  aiDraftTaskSchema,
  type AiDraftResponse,
} from "../../contracts/ai";

import { generateRawAiDraft } from "./llmService";
import { normalizeRawAiDraft } from "./aiOutputValidationService";
import { resolveAiDeadline } from "./deadlineService";

// 1. GENERATE AI DRAFT

export async function generateAiDraft(
  sourceText: string,
  beforeRequest?: () => void | Promise<void>,
): Promise<AiDraftResponse> {
  const rawDraft = await generateRawAiDraft(sourceText, beforeRequest);

  const validatedDraft = normalizeRawAiDraft(rawDraft);

  const tasks: AiDraftResponse["tasks"] = [];

  // 2. NORMALIZE TASKS

  for (const task of validatedDraft.tasks) {
    const deadline = resolveAiDeadline(
      task.deadlineText,
      validatedDraft.meetingDate,
    );

    const candidate = {
      title: task.title,
      description: task.description,
      deadline,
      subtasks: task.subtasks,
    };

    const result = aiDraftTaskSchema.safeParse(candidate);

    if (!result.success) {
      continue;
    }

    tasks.push(result.data);
  }

  // 3. VALIDATE RESPONSE

  return aiDraftResponseSchema.parse({
    tasks,
  });
}
