import {
  chooseUsernameRequestSchema,
  usernameAvailabilityQuerySchema,
} from "../contracts/auth";
import {
  findUserById,
  isUsernameAvailable,
  setUsernameOnce,
} from "../repo/userRepo";
import { AppError } from "../utils/AppError";
import { validate } from "../utils/validate";

export async function checkUsername(query: unknown) {
  const { username } = validate(usernameAvailabilityQuerySchema, query);
  return { username, available: await isUsernameAvailable(username) };
}

export async function chooseUsername(userId: string, body: unknown) {
  const { username } = validate(chooseUsernameRequestSchema, body);
  try {
    const user = await setUsernameOnce(userId, username);
    if (!user) {
      if (!(await findUserById(userId)))
        throw AppError.unauthorized("User no longer exists");
      throw AppError.conflict(
        "Username has already been selected and cannot be changed",
      );
    }
    return { user };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505" &&
      "constraint" in error &&
      error.constraint === "users_username_unique"
    ) {
      throw AppError.conflict("Username is already taken");
    }
    throw error;
  }
}
