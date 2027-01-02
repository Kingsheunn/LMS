import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const owner = vi.fn();
const updateMany = vi.fn();
const deleteMany = vi.fn();
const updateCourse = vi.fn();
const transaction = vi.fn();

vi.mock("@/lib/auth-utils", () => ({ getUser }));
vi.mock("@/lib/lms-access", () => ({ assertApprovedInstructorCourseOwner: owner }));
vi.mock("@/lib/db", () => ({
  prisma: { module: { updateMany }, $transaction: transaction },
}));

const params = { params: Promise.resolve({ courseId: "course-1", moduleId: "module-1" }) };

describe("module editing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ id: "instructor-1", role: "INSTRUCTOR", isApproved: true });
    owner.mockResolvedValue({ id: "course-1" });
    updateMany.mockResolvedValue({ count: 1 });
    deleteMany.mockResolvedValue({ count: 1 });
    transaction.mockImplementation((callback) => callback({
      module: { deleteMany }, course: { update: updateCourse },
    }));
  });

  it("renames only the owned course's module and trims its title", async () => {
    const { PATCH } = await import("./route");
    const response = await PATCH(new Request("http://localhost", {
      method: "PATCH", body: JSON.stringify({ title: "  Updated module  " }),
    }), params);
    expect(response.status).toBe(200);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "module-1", courseId: "course-1" }, data: { title: "Updated module" },
    });
  });

  it("rejects an empty title without changing the module", async () => {
    const { PATCH } = await import("./route");
    const response = await PATCH(new Request("http://localhost", {
      method: "PATCH", body: JSON.stringify({ title: "  " }),
    }), params);
    expect(response.status).toBe(400);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("denies anonymous module changes", async () => {
    getUser.mockResolvedValue(null);
    const { PATCH } = await import("./route");
    const response = await PATCH(new Request("http://localhost", {
      method: "PATCH", body: JSON.stringify({ title: "Updated module" }),
    }), params);
    expect(response.status).toBe(401);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("cannot rename a module outside the authorized course", async () => {
    updateMany.mockResolvedValue({ count: 0 });
    const { PATCH } = await import("./route");
    const response = await PATCH(new Request("http://localhost", {
      method: "PATCH", body: JSON.stringify({ title: "Updated module" }),
    }), params);
    expect(response.status).toBe(404);
  });

  it("denies another instructor's course", async () => {
    owner.mockResolvedValue(null);
    const { DELETE } = await import("./route");
    const response = await DELETE(new Request("http://localhost", { method: "DELETE" }), params);
    expect(response.status).toBe(404);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("denies pending instructors before any mutation", async () => {
    getUser.mockResolvedValue({ id: "instructor-1", role: "INSTRUCTOR", isApproved: false });
    const { DELETE } = await import("./route");
    const response = await DELETE(new Request("http://localhost", { method: "DELETE" }), params);
    expect(response.status).toBe(403);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("deletes the module and unpublishes its course in one transaction", async () => {
    const { DELETE } = await import("./route");
    const response = await DELETE(new Request("http://localhost", { method: "DELETE" }), params);
    expect(response.status).toBe(200);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: "module-1", courseId: "course-1" } });
    expect(updateCourse).toHaveBeenCalledWith({ where: { id: "course-1" }, data: { published: false } });
  });

  it("does not unpublish a course when the requested module does not belong to it", async () => {
    deleteMany.mockResolvedValue({ count: 0 });
    const { DELETE } = await import("./route");
    const response = await DELETE(new Request("http://localhost", { method: "DELETE" }), params);
    expect(response.status).toBe(404);
    expect(updateCourse).not.toHaveBeenCalled();
  });
});
