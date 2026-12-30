import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import { pool } from "./config/db";
import { env } from "./config/env";

import authRoutes from "./routes/authRoutes";
import taskRoutes from "./routes/taskRoutes";
import userRoutes from "./routes/userRoutes";
import groupRoutes from "./routes/groupRoutes";
import groupTaskRoutes from "./routes/groupTaskRoutes";
import invitationRoutes from "./routes/invitationRoutes";
import aiRoutes from "./routes/aiRoutes";

import { AppError } from "./utils/AppError";
import { healthResponseSchema } from "./contracts/health";
import { sendSuccess } from "./utils/response";

const app = express();

// 1. MIDDLEWARES

app.use(
  cors({
    origin: env.frontendUrl,
    exposedHeaders: ["Retry-After", "X-AI-Limit"],
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

// 2. HEALTH CHECK

app.get(
  "/api/health",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await pool.query("SELECT NOW()");
      sendSuccess(
        res,
        {
          status: "ok" as const,
          dbTime: (result.rows[0].now as Date).toISOString(),
        },
        "Success",
        200,
        healthResponseSchema,
      );
    } catch (error) {
      next(error);
    }
  },
);

// 3. API ROUTES

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);

app.use("/api/groups", groupRoutes);
app.use("/api/groups", groupTaskRoutes);
app.use("/api/groups", aiRoutes);

app.use("/api/invitations", invitationRoutes);

// 4. NOT FOUND

app.use((_req, _res, next) => next(AppError.notFound("Endpoint not found")));

// 5. ERROR HANDLER

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  const malformedJson = err instanceof SyntaxError && "body" in err;
  const error =
    err instanceof AppError
      ? err
      : malformedJson
        ? AppError.badRequest("Invalid JSON body")
        : new AppError(500, "Internal server error");

  if (error.status >= 500) console.error(err);

  res
    .status(error.status)
    .json({ status: error.status, message: error.message, data: error.data });
});

export default app;
