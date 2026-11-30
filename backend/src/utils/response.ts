import { Response } from "express";
import { z } from "zod";
import { ApiResponse, apiResponseSchema } from "../contracts/api";
export function sendSuccess<T>(
  res: Response,
  data: T,
  message = "Success",
  status = 200,
  schema?: z.ZodType<T>,
): Response<ApiResponse<T>> {
  const body = { status, message, data };
  if (schema) apiResponseSchema(schema).parse(body);
  return res.status(status).json(body);
}
