# Proposed Authentication API Contracts

These are frontend integration proposals only. The backend currently exposes
Google OAuth, `GET /api/auth/me`, and `POST /api/auth/logout`; the three
password endpoints below are not implemented or confirmed yet. Coordinate
status codes and payloads with the backend team before relying on them.

## Shared response format

Successful JSON responses use the existing application envelope:

```json
{
  "status": 200,
  "message": "Success",
  "data": {}
}
```

Errors should retain the current backend shape:

```json
{
  "status": 400,
  "message": "A safe, user-facing explanation",
  "data": null
}
```

Do not return stack traces, credential values, password hashes, or reset
tokens in API responses. The frontend displays the `message` for a failed
request and does not infer success from an HTTP 2xx alone.

## `POST /api/auth/login` — proposed

- **Authentication:** Public.
- **Request body:**

  ```json
  {
    "email": "person@example.com",
    "password": "user-entered-password"
  }
  ```

- **Success:** `200 OK`, with `data.user` containing `id`, `email`,
  `displayName`, `avatarUrl`, and `username`.
- **Session:** Set the existing `session` cookie as HttpOnly, Secure in
  production, SameSite=Lax, Path `/`. Keep the existing seven-day expiry unless
  the backend team agrees a different policy. Do not return the session token
  in JSON.
- **Errors:** `400` for invalid request shape, `401` with a generic message for
  invalid credentials, and `429` when rate limited. Use the shared error
  envelope. Avoid revealing whether the email is registered.
- **Frontend behavior:** Send `credentials: "include"` and redirect only after
  a successful response with a valid `data.user`.

The UI does not currently offer a Remember Me checkbox because the existing
cookie policy is fixed at seven days and no alternate persistence policy is
confirmed.

## `POST /api/auth/forgot-password` — proposed

- **Authentication:** Public.
- **Request body:**

  ```json
  {
    "email": "person@example.com"
  }
  ```

- **Success:** `202 Accepted`, with `data.accepted` equal to `true`.
- **Session:** No session cookie should be created or changed.
- **Errors:** `400` for invalid request shape and `429` when rate limited, using
  the shared error envelope. For a syntactically valid request, the response
  should not reveal whether the account exists.
- **Frontend behavior:** Show confirmation only when the response is `202` and
  explicitly contains `data.accepted: true`.

## `POST /api/auth/reset-password` — proposed

- **Authentication:** Public; possession of a valid, unexpired, single-use
  reset token is required.
- **Request body:**

  ```json
  {
    "token": "token-from-the-reset-link",
    "password": "new-user-entered-password"
  }
  ```

- **Success:** `200 OK`, with `data.reset` equal to `true`.
- **Session:** Do not create a session as a side effect. Require the user to
  sign in after a reset, and invalidate applicable reset tokens and old
  sessions according to the agreed backend policy.
- **Errors:** `400` for invalid password/request shape, `401` or `410` for an
  invalid, expired, or used token, and `429` when rate limited. Use the shared
  error envelope; never echo the token.
- **Frontend behavior:** Send the token only in the POST body, never store or
  log it, and show success only when the response is `200` with
  `data.reset: true`. Remove the token from the visible URL after successful
  reset.

The frontend validates password length from 8 through 128 characters and
requires confirmation to match. Confirm that this policy matches the backend
before enabling the endpoint in production.

## `POST /api/auth/register` - proposed

- **Authentication:** Public.
- **Request body:**

  ```json
  {
    "fullName": "John Smith",
    "email": "person@example.com",
    "password": "user-entered-password"
  }
  ```

- **Success:** `201 Created`, with `data.registered: true`. If registration
  creates a session, return `data.authenticated: true` and `data.user`. If it
  does not create a session, return `data.authenticated: false` and redirect the
  frontend to normal login.
- **Session:** Set the existing HttpOnly session cookie only when the backend
  intentionally adopts an authenticated-registration flow. Do not return or
  expose the JWT.
- **Errors:** `400` for invalid fields, `409` for an existing email, and `429`
  when rate limited. Use the shared error envelope and safe, user-facing
  messages.
- **Frontend behavior:** Show success only for `201` with
  `data.registered: true`. Preserve form values after recoverable errors.
  Navigate to `/personal` only when `data.authenticated: true`; otherwise show
  a confirmed success state and direct the user to `/login`.

The frontend requires a full name of at least two characters, a valid email,
and a password of 8–128 characters. The backend must confirm and enforce its
final password policy.

## Existing endpoints retained

- `GET /api/auth/google` starts the existing OAuth redirect.
- `GET /api/auth/google/callback` completes OAuth and sets the HttpOnly
  session cookie.
- `GET /api/auth/me` retrieves the current user with
  `credentials: "include"`.
- `POST /api/auth/logout` clears the cookie with `credentials: "include"`.

