import { test, expect } from "@playwright/test";

test("[AC-028-1][AC-028-4] registration shows check email without a resend action", async ({ page }) => {
  await page.route("**/api/auth/register", (route) => route.fulfill({
    status: 201,
    json: { status: 201, message: "Verification email sent", data: { registered: true, authenticated: false } },
  }));
  await page.goto("/register");
  await page.getByLabel("Full name", { exact: true }).fill("Test User");
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("Password", { exact: true }).fill("Strong!123");
  await page.getByLabel("Confirm password", { exact: true }).fill("Strong!123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText("test@example.com", { exact: true })).toBeVisible();
  await expect(page.getByText(/resend/i)).toHaveCount(0);
});

test("[AC-035-1] valid verification link activates once and offers login", async ({ page }) => {
  const token = "a".repeat(64);
  let requests = 0;
  await page.route("**/api/auth/verify-email", async (route) => {
    requests++;
    expect(route.request().postDataJSON()).toEqual({ token });
    await route.fulfill({ status: 200, json: { status: 200, message: "Email verified", data: { verified: true } } });
  });
  await page.goto(`/verify-email#token=${token}`);
  await expect(page.getByRole("heading", { name: "Email verified!" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Continue to login" })).toHaveAttribute("href", "/login");
  expect(requests).toBe(1);
});

test("[AC-035-2] expired link only offers a fresh registration", async ({ page }) => {
  await page.route("**/api/auth/verify-email", (route) => route.fulfill({
    status: 400,
    json: { status: 400, message: "Invalid or expired verification link.", data: null },
  }));
  await page.goto(`/verify-email#token=${"b".repeat(64)}`);
  await expect(page.getByRole("heading", { name: "Link expired or invalid" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Register again" })).toHaveAttribute("href", "/register");
  await expect(page.getByText(/resend/i)).toHaveCount(0);
});
