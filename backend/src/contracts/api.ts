import { z } from "zod";
export const validationFieldErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});
export const apiResponseSchema = <T extends z.ZodType>(data: T) =>
  z.object({
    status: z.number().int(),
    message: z.string(),
    data: data.nullable(),
  });
export type ApiResponse<T = unknown> = {
  status: number;
  message: string;
  data: T | null;
};
export type ValidationFieldError = z.infer<typeof validationFieldErrorSchema>;
