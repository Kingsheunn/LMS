import { beforeEach, describe, expect, it, vi } from "vitest";
const { getSession, findCourse, findUnique, create, remove } = vi.hoisted(() => ({
  getSession: vi.fn(), findCourse: vi.fn(), findUnique: vi.fn(), create: vi.fn(), remove: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => ({}) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("@/lib/db", () => ({ prisma: {
  course: { findUnique: findCourse }, wishlist: { findUnique, create, delete: remove },
} }));
const params = { params: Promise.resolve({ courseId: "course-1" }) };
describe("learner wishlist", () => {
  beforeEach(() => { vi.clearAllMocks(); getSession.mockResolvedValue({ user: { id: "learner-1" } }); });
  it("requires sign-in before saving courses", async () => {
    getSession.mockResolvedValueOnce(null);
    const { POST } = await import("./route");
    expect((await POST(new Request("http://localhost", { method: "POST" }), params)).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it("does not save unpublished courses", async () => {
    findCourse.mockResolvedValueOnce({ published: false });
    const { POST } = await import("./route");
    expect((await POST(new Request("http://localhost", { method: "POST" }), params)).status).toBe(404);
    expect(create).not.toHaveBeenCalled();
  });
  it("adds a published course for the authenticated learner", async () => {
    findCourse.mockResolvedValueOnce({ published: true }); findUnique.mockResolvedValueOnce(null);
    const { POST } = await import("./route");
    const response = await POST(new Request("http://localhost", { method: "POST" }), params);
    expect(await response.json()).toEqual({ inWishlist: true });
    expect(create).toHaveBeenCalledWith({ data: { userId: "learner-1", courseId: "course-1" } });
  });
  it("removes only the authenticated learner's existing saved entry", async () => {
    findCourse.mockResolvedValueOnce({ published: true }); findUnique.mockResolvedValueOnce({ id: "saved-1" });
    const { POST } = await import("./route");
    const response = await POST(new Request("http://localhost", { method: "POST" }), params);
    expect(await response.json()).toEqual({ inWishlist: false });
    expect(findUnique).toHaveBeenCalledWith({ where: { userId_courseId: { userId: "learner-1", courseId: "course-1" } } });
    expect(remove).toHaveBeenCalledWith({ where: { id: "saved-1" } });
  });
});
