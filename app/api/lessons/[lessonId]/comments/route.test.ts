import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
const create = vi.fn();
const findFirst = vi.fn();
const findAccessibleLessonById = vi.fn();

vi.mock("next/headers", () => ({
  headers: vi.fn(() => Promise.resolve({})),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(() => Promise.resolve({ user: { id: "student-1" } })),
    },
  },
}));

vi.mock("@/lib/lms-access", () => ({
  findAccessibleLessonById,
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    comment: { findMany, create, findFirst },
  },
}));

describe("lesson comments route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not list comments for inaccessible lessons", async () => {
    findAccessibleLessonById.mockResolvedValueOnce(null);

    const { GET } = await import("./route");

    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ lessonId: "lesson-1" }),
    });

    expect(response.status).toBe(404);
    expect(findMany).not.toHaveBeenCalled();
    expect(findAccessibleLessonById).toHaveBeenCalledWith(expect.objectContaining({ allowPreview: false }));
  });

  it("does not create comments for inaccessible lessons", async () => {
    findAccessibleLessonById.mockResolvedValueOnce(null);

    const { POST } = await import("./route");

    const response = await POST(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ content: "Great lesson" }),
      }),
      { params: Promise.resolve({ lessonId: "lesson-1" }) }
    );

    expect(response.status).toBe(404);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects replies to another lesson before writing", async () => {
    findAccessibleLessonById.mockResolvedValueOnce({ id: "lesson-1" });
    findFirst.mockResolvedValueOnce(null);
    const { POST } = await import("./route");
    const response = await POST(new Request("http://localhost", {
      method: "POST", body: JSON.stringify({ content: "Reply", parentId: "other-lesson-comment" }),
    }), { params: Promise.resolve({ lessonId: "lesson-1" }) });
    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
    expect(findFirst).toHaveBeenCalledWith({ where: { id: "other-lesson-comment", lessonId: "lesson-1", parentId: null }, select: { id: true } });
  });

  it("persists a valid comment for an accessible enrolled lesson", async () => {
    findAccessibleLessonById.mockResolvedValueOnce({ id: "lesson-1" });
    create.mockResolvedValueOnce({ id: "comment-1", content: "Helpful lesson" });
    const { POST } = await import("./route");
    const response = await POST(new Request("http://localhost", {
      method: "POST", body: JSON.stringify({ content: "Helpful lesson" }),
    }), { params: Promise.resolve({ lessonId: "lesson-1" }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "comment-1", content: "Helpful lesson" });
  });
});
