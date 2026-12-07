import { createGroupSchema } from "../contracts/group";
import { insertGroupWithHost } from "../repo/groupRepo";
import { validate } from "../utils/validate";

export async function createGroupForUser(userId: string, body: unknown) {
  const input = validate(createGroupSchema, body);
  return insertGroupWithHost(userId, input);
}
