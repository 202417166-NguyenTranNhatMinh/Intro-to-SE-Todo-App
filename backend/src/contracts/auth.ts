import { z } from "zod";
export const authUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  username: z.string().nullable(),
  personalView: z.enum(["IMPORTANCE", "TIME"]),
});
export const sessionClaimsSchema = z
  .object({ sub: z.uuid().optional(), userId: z.uuid().optional() })
  .refine((value) => value.sub || value.userId, "Missing user ID");
export const currentUserResponseSchema = z.object({ user: authUserSchema });
export type AuthUser = z.infer<typeof authUserSchema>;
export type CurrentUserResponse = z.infer<typeof currentUserResponseSchema>;

// Usernames are stored in canonical lowercase to make uniqueness case-insensitive.
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,30}$/,
    "Username must contain 3–30 letters, numbers or underscores",
  );
export const usernameAvailabilityQuerySchema = z
  .object({ username: usernameSchema })
  .strict();
export const chooseUsernameRequestSchema = z
  .object({ username: usernameSchema })
  .strict();
export const changeUsernameRequestSchema = chooseUsernameRequestSchema;
export const usernameAvailabilityResponseSchema = z.object({
  username: usernameSchema,
  available: z.boolean(),
});
export const chooseUsernameResponseSchema = z.object({ user: authUserSchema });

export const emailRequest = z.object({ email: z.string().trim().toLowerCase().max(254).email() }).strict();
const loginPassword = z.string().min(1).max(128);
const password = loginPassword.min(6)
  .regex(/\p{Lu}/u, "Include at least one uppercase letter.")
  .regex(/[\p{P}\p{S}]/u, "Include at least one special character.");
export const loginRequest = emailRequest.extend({ password: loginPassword });
export const registerRequest = emailRequest.extend({ password, fullName: z.string().trim().min(1).max(100) });

export const resetRequest = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password }).strict();
export const verifyEmailRequest = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).strict();
