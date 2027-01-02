import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUser, findUnique, findMany } = vi.hoisted(() => ({
  requireUser: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(),
}));

vi.mock("@/lib/auth-utils", () => ({ requireUser }));
vi.mock("@/lib/db", () => ({ prisma: { enrollment: { findUnique }, progress: { findMany } } }));
vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NOT_FOUND"); },
  redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); },
}));

describe("completion certificate access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue({ id: "learner-1", name: "Learner", email: "learner@example.com" });
  });

  it("requires authentication before reading enrollment records", async () => {
    requireUser.mockRejectedValueOnce(new Error("SIGN_IN_REQUIRED"));
    const { default: CertificatePage } = await import("./page");
    await expect(CertificatePage({ params: Promise.resolve({ id: "course-1" }) })).rejects.toThrow("SIGN_IN_REQUIRED");
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("requires an enrollment owned by the authenticated learner", async () => {
    findUnique.mockResolvedValueOnce(null);
    const { default: CertificatePage } = await import("./page");
    await expect(CertificatePage({ params: Promise.resolve({ id: "course-1" }) })).rejects.toThrow("NOT_FOUND");
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_courseId: { userId: "learner-1", courseId: "course-1" } },
    }));
    expect(findMany).not.toHaveBeenCalled();
  });

  it("denies certificates while any current course lesson remains incomplete", async () => {
    findUnique.mockResolvedValueOnce({ id: "enrollment-1", course: { title: "Course", modules: [{ lessons: [{ id: "one" }, { id: "two" }] }] } });
    findMany.mockResolvedValueOnce([{ lessonId: "one", completedAt: new Date() }]);
    const { default: CertificatePage } = await import("./page");
    await expect(CertificatePage({ params: Promise.resolve({ id: "course-1" }) })).rejects.toThrow("REDIRECT:/course/course-1");
    expect(findMany).toHaveBeenCalledWith({
      where: { userId: "learner-1", lessonId: { in: ["one", "two"] } },
      select: { lessonId: true, completedAt: true },
    });
  });
});
