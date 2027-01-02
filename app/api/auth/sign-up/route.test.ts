import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { signUpEmail, update } = vi.hoisted(() => ({ signUpEmail: vi.fn(), update: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { signUpEmail } } }));
vi.mock("@/lib/db", () => ({ prisma: { user: { update } } }));
const valid = { email: "learner@example.com", password: "local-test-password", name: "Learner" };
function request(body: unknown, origin = "http://localhost") {
  return new NextRequest("http://localhost/api/auth/sign-up", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(body),
  });
}
beforeEach(() => {
  vi.clearAllMocks();
  signUpEmail.mockResolvedValue({ user: { id: "new-user" } });
  update.mockResolvedValue({ id: "new-user" });
});
describe("account registration", () => {
  it("rejects a foreign browser origin before creating an account", async () => {
    expect((await POST(request(valid, "https://unrelated.example.com"))).status).toBe(403);
    expect(signUpEmail).not.toHaveBeenCalled();
  });
  it.each([{ ...valid, role: "ADMIN" }, { ...valid, isApproved: true }, { ...valid, password: "short" }, { ...valid, name: " " }])(
    "rejects invalid identity or privilege fields", async (body) => {
      expect((await POST(request(body))).status).toBe(400);
      expect(signUpEmail).not.toHaveBeenCalled();
    });
  it("keeps instructor approval server-owned and forwards verification callback and headers", async () => {
    const req = request({ ...valid, role: "INSTRUCTOR" });
    expect((await POST(req)).status).toBe(200);
    expect(signUpEmail).toHaveBeenCalledWith({ headers: req.headers, body: { ...valid, callbackURL: "/verify?verified=1" } });
    expect(update).toHaveBeenCalledWith({ where: { id: "new-user" }, data: { role: "INSTRUCTOR", isApproved: false } });
  });
  it("auto-approves student accounts", async () => {
    expect((await POST(request(valid))).status).toBe(200);
    expect(update).toHaveBeenCalledWith({ where: { id: "new-user" }, data: { role: "STUDENT", isApproved: true } });
  });
  it("does not expose provider errors", async () => {
    signUpEmail.mockRejectedValue(new Error("private provider details"));
    const response = await POST(request(valid));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("private provider details");
  });
});
