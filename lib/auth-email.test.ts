import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendAuthEmail } from "./auth-email";

const { createTransport, sendMail } = vi.hoisted(() => ({ createTransport: vi.fn(), sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SMTP_USER", "sender@example.com"); vi.stubEnv("SMTP_PASS", "local-test-app-password");
  vi.stubEnv("EMAIL_FROM", "INSTITUTE <sender@example.com>"); vi.stubEnv("SMTP_PORT", "465");
  createTransport.mockReturnValue({ sendMail }); sendMail.mockResolvedValue({});
});
afterEach(() => vi.unstubAllEnvs());
describe("account email delivery", () => {
  it("fails before connecting when credentials are missing", async () => {
    vi.stubEnv("SMTP_PASS", "");
    await expect(sendAuthEmail("user@example.com", "https://lms.example.com/link", "reset")).rejects.toThrow("Email delivery is not configured");
    expect(createTransport).not.toHaveBeenCalled();
  });
  it("sends the verification link over authenticated TLS without file or URL access", async () => {
    await sendAuthEmail("user@example.com", "https://lms.example.com/verify?token=example", "verification");
    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ port: 465, secure: true, requireTLS: true,
      auth: { user: "sender@example.com", pass: "local-test-app-password" }, disableFileAccess: true, disableUrlAccess: true }));
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "user@example.com", subject: "Verify your INSTITUTE email",
      text: expect.stringContaining("https://lms.example.com/verify?token=example") }));
  });
  it("requires STARTTLS on the submission port and rejects arbitrary ports", async () => {
    vi.stubEnv("SMTP_PORT", "587"); await sendAuthEmail("user@example.com", "https://lms.example.com/reset", "reset");
    expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ secure: false, requireTLS: true }));
    vi.stubEnv("SMTP_PORT", "25");
    await expect(sendAuthEmail("user@example.com", "https://lms.example.com/reset", "reset")).rejects.toThrow("Email delivery is not configured");
  });
  it("does not expose provider errors or retry an ambiguous delivery", async () => {
    sendMail.mockRejectedValue(new Error("private provider details"));
    await expect(sendAuthEmail("user@example.com", "https://lms.example.com/reset", "reset")).rejects.toThrow("Unable to send account email");
    expect(sendMail).toHaveBeenCalledTimes(1);
  });
});
