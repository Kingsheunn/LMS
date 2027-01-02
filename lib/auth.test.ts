import { describe, expect, it, vi } from "vitest";

vi.mock("better-auth", () => ({
  betterAuth: vi.fn((config) => ({ config })),
}));

vi.mock("better-auth/adapters/prisma", () => ({
  prismaAdapter: vi.fn(() => "prisma-adapter"),
}));

vi.mock("./db", () => ({
  prisma: {},
}));

vi.mock("./auth-email", () => ({ sendAuthEmail: vi.fn() }));

describe("auth configuration", () => {
  it("keeps role and instructor approval server-owned", async () => {
    const { authConfig } = await import("./auth");

    expect(authConfig.user.additionalFields.role.input).toBe(false);
    expect(authConfig.user.additionalFields.isApproved.input).toBe(false);
  });

  it("uses real delivery for verification and reset without locking out existing users", async () => {
    const { authConfig } = await import("./auth");
    const { sendAuthEmail } = await import("./auth-email");
    const email = { user: { email: "user@example.com" }, url: "https://lms.example.com/token" };
    await authConfig.emailVerification.sendVerificationEmail(email);
    await authConfig.emailAndPassword.sendResetPassword(email);
    expect(sendAuthEmail).toHaveBeenCalledWith(email.user.email, email.url, "verification");
    expect(sendAuthEmail).toHaveBeenCalledWith(email.user.email, email.url, "reset");
    expect(authConfig.emailAndPassword.revokeSessionsOnPasswordReset).toBe(true);
    expect(authConfig.emailAndPassword).not.toHaveProperty("requireEmailVerification", true);
  });
});
