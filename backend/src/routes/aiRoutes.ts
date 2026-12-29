import { Router } from "express";

import { requireAuth } from "../middlewares/requireAuth";
import { requireUsername } from "../middlewares/requireUsername";

import {
  createAiTextDraft,
  createAiFileDraft,
  confirmAiDraft,
} from "../controllers/aiController";

import {
  requireAiUploadHost,
  uploadAiDocument,
} from "../middlewares/aiFileUpload";
const router = Router();

// 1. AUTHENTICATION

router.use(requireAuth, requireUsername);

// 2. CREATE AI DRAFT FROM TEXT

router.post(
  "/:groupId/ai/draft/text",
  createAiTextDraft,
);
// 3. CREATE AI DRAFT FROM FILE

router.post(
  "/:groupId/ai/draft/file",
  requireAiUploadHost,
  uploadAiDocument,
  createAiFileDraft,
);
// 4. CONFIRM AI DRAFT

router.post(
  "/:groupId/ai/confirm",
  confirmAiDraft,
);

export default router;