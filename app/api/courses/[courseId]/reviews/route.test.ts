import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, findUnique, upsert, findMany, findCourse } = vi.hoisted(() => ({
  getSession: vi.fn(), findUnique: vi.fn(), upsert: vi.fn(), findMany: vi.fn(), findCourse: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => ({}) }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("@/lib/db", () => ({ prisma: {
  enrollment: { findUnique }, review: { upsert, findMany }, course: { findUnique: findCourse },
} }));
const params = { params: Promise.resolve({ courseId: "course-1" }) };
const request = (body: unknown) => new Request("http://localhost", { method: "POST", body: JSON.stringify(body) });

describe("learner reviews", () => {
  beforeEach(() => { vi.clearAllMocks(); getSession.mockResolvedValue({ user: { id: "learner-1" } }); });
  it("does not expose reviews of unpublished courses", async () => {
    findCourse.mockResolvedValueOnce({ published: false });
    const { GET } = await import("./route");
    expect((await GET(new Request("http://localhost"), params)).status).toBe(404);
    expect(findMany).not.toHaveBeenCalled();
  });
  it("rejects invalid ratings before writing", async () => {
    const { POST } = await import("./route");
    expect((await POST(request({ rating: 2.5 }), params)).status).toBe(400);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("requires enrollment before accepting a review", async () => {
    findUnique.mockResolvedValueOnce(null);
    const { POST } = await import("./route");
    expect((await POST(request({ rating: 5, comment: "Helpful" }), params)).status).toBe(403);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("stores the authenticated learner's review and returns it", async () => {
    findUnique.mockResolvedValueOnce({ id: "enrollment-1" });
    upsert.mockResolvedValueOnce({ id: "review-1", rating: 5, comment: "Helpful" });
    const { POST } = await import("./route");
    const response = await POST(request({ rating: 5, comment: "Helpful" }), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "review-1", rating: 5, comment: "Helpful" });
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_courseId: { userId: "learner-1", courseId: "course-1" } },
    }));
  });
});
