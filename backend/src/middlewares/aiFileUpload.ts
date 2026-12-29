import multer from "multer";
import path from "node:path";

import {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  AuthenticatedRequest,
} from "./requireAuth";

import {
  groupIdParamsSchema,
} from "../contracts/groupTask";

import {
  requireGroupAccess,
} from "../services/groups/groupTaskService";

import { AppError } from "../utils/AppError";
import { validate } from "../utils/validate";

// 1. CONFIGURATION

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".docx",
]);

// 2. FILE VALIDATION

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    files: 1,
    fileSize: MAX_UPLOAD_BYTES,
  },

  fileFilter: (_req, file, callback) => {
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return callback(
        AppError.badRequest(
          "Only PDF and DOCX files are supported.",
        ),
      );
    }

    callback(null, true);
  },
});

// 3. HOST AUTHORIZATION

export async function requireAiUploadHost(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { groupId } = validate(
      groupIdParamsSchema,
      req.params,
    );

    await requireGroupAccess(
      req.userId!,
      groupId,
      true,
    );

    next();
  } catch (error) {
    next(error);
  }
}

// 4. FILE UPLOAD MIDDLEWARE

export function uploadAiDocument(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  upload.single("file")(
    req,
    res,
    (error: unknown) => {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return next(
            new AppError(
              413,
              "Uploaded file is too large.",
            ),
          );
        }

        return next(
          AppError.badRequest(
            "Invalid file upload: " + error.code,
          ),
        );
      }

      if (error) {
        return next(error);
      }

      if (!req.file) {
        return next(
          AppError.badRequest(
            "One PDF or DOCX file is required.",
          ),
        );
      }

      next();
    },
  );
}
