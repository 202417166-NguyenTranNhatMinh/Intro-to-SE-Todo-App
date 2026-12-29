import {
  chooseUsernameRequestSchema,
  changeUsernameRequestSchema,
  usernameAvailabilityQuerySchema,
} from "../../contracts/auth";
import {
  findUserById,
  isUsernameAvailable,
  setUsernameOnce,
  updateUsername,
} from "../../repo/userRepo";
import { AppError } from "../../utils/AppError";
import { validate } from "../../utils/validate";

export async function checkUsername(query: unknown) {
  const { username } = validate(usernameAvailabilityQuerySchema, query);
  return { username, available: await isUsernameAvailable(username) };
}

export async function changeUsername(userId: string, body: unknown) {
  const { username } = validate(changeUsernameRequestSchema, body);
  try {
    const user = await updateUsername(userId, username);
    if (!user) {
      const current = await findUserById(userId);
      if (!current) throw AppError.unauthorized("User no longer exists");
      if (!current.username) throw AppError.forbidden("Choose a username first");
      throw AppError.conflict("New username must be different from current username");
    }
    return { user };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error &&
        error.code === "23505" && "constraint" in error && error.constraint === "users_username_unique") {
      throw AppError.conflict("Username is already taken");
    }
    throw error;
  }
}

export async function chooseUsername(userId: string, body: unknown) {
  const { username } = validate(chooseUsernameRequestSchema, body);
  try {
    const user = await setUsernameOnce(userId, username);
    if (!user) {
      if (!(await findUserById(userId)))
        throw AppError.unauthorized("User no longer exists");
      throw AppError.conflict(
        "Username has already been selected; use the change username endpoint",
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
