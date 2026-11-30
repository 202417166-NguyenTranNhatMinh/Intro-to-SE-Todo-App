import { z } from "zod";
export const authUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  personalView: z.enum(["IMPORTANCE", "TIME"]),
});
export const sessionClaimsSchema = z
  .object({ sub: z.uuid().optional(), userId: z.uuid().optional() })
  .refine((value) => value.sub || value.userId, "Missing user ID");
export const currentUserResponseSchema = z.object({ user: authUserSchema });
export type AuthUser = z.infer<typeof authUserSchema>;
export type CurrentUserResponse = z.infer<typeof currentUserResponseSchema>;
