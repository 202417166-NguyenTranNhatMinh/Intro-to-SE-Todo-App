import { expect, test } from "vitest";
import { createFetchMock } from "./helpers/mockFetch";
import {
  changeUsername,
  checkUsernameAvailability,
  getCurrentUser,
} from "../../src/features/auth/api";
import {
  validateEmail,
  validateNewPassword,
  validatePassword,
} from "../../src/features/auth/validation";

const USER_ID = "11111111-1111-4111-8111-111111111111";

const { requests, jsonResponse, stubFetch, parsedBody } = createFetchMock();

test("[AC-004-1][AC-004-2][Unit] username availability query and change request preserve their API contracts", async () => {
  // Given
  stubFetch((request) =>
    request.url.includes("username-availability")
      ? jsonResponse({ username: "new_handle", available: true })
      : jsonResponse({
          user: {
            id: USER_ID,
            email: "user@example.test",
            displayName: "Test User",
            avatarUrl: null,
            username: "new_handle",
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        }),
  );

  // When
  const availability = await checkUsernameAvailability("new_handle");
  const changed = await changeUsername("new_handle");

  // Then
  expect(availability).toEqual({ username: "new_handle", available: true });
  expect(changed.username).toBe("new_handle");
  expect(requests[0].url).toBe(
    "/api/users/username-availability?username=new_handle",
  );
  expect(requests[0].credentials).toBe("include");
  expect(requests[1].url).toBe("/api/users/me/username/change");
  expect(requests[1].method).toBe("PATCH");
  expect(parsedBody(requests[1])).toEqual({ username: "new_handle" });
});

test("[FE-SMOKE][Unit] current-user API treats 401 as signed out and surfaces server failures", async () => {
  // Given
  stubFetch(() => jsonResponse(null, 401, "Unauthenticated"));

  // When
  const user = await getCurrentUser();

  // Then
  expect(user).toBeNull();

  // Given
  stubFetch(() => jsonResponse(null, 500, "Account service unavailable"));

  // When
  const failure = getCurrentUser();

  // Then
  await expect(failure).rejects.toThrow("Could not load your account (HTTP 500).");
});

test("[AC-028-3][FE-SMOKE][Unit] account validation helpers reject malformed email and weak passwords", () => {
  // Given
  const malformedEmail = "not-an-email";
  const weakPassword = "short";
  const missingRequirements = "long-enough-but-lowercase";

  // When
  const emailError = validateEmail(malformedEmail);
  const lengthError = validatePassword(weakPassword);
  const policyError = validateNewPassword(missingRequirements);

  // Then
  expect(emailError).toBe("Enter a valid email address.");
  expect(lengthError).toBe("Use at least 6 characters.");
  expect(policyError).toBe("Include at least one uppercase letter.");
});

