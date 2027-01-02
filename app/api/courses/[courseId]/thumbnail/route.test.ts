import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const owner = vi.fn();
const update = vi.fn();
const upload = vi.fn();
vi.mock("@/lib/auth-utils", () => ({ getUser }));
vi.mock("@/lib/lms-access", () => ({ assertApprovedInstructorCourseOwner: owner }));
vi.mock("@/lib/db", () => ({ prisma: { course: { update } } }));

const params = { params: Promise.resolve({ courseId: "course-1" }) };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7V8AAAAASUVORK5CYII=", "base64");
function request(file = new File([png], "thumbnail.png", { type: "image/png" })) {
  const form = new FormData();
  form.set("file", file);
  return new Request("https://lms.example/api/courses/course-1/thumbnail", {
    method: "POST", headers: { Origin: "https://lms.example" }, body: form,
  });
}

describe("course thumbnail upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", upload);
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo");
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET", "test-preset");
    getUser.mockResolvedValue({ id: "instructor-1", role: "INSTRUCTOR", isApproved: true });
    owner.mockResolvedValue({ id: "course-1" });
    upload.mockResolvedValue(Response.json({ secure_url: "https://res.cloudinary.com/demo/image/upload/thumbnail.png" }));
    update.mockResolvedValue({ id: "course-1" });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("denies anonymous uploads before reading or sending files", async () => {
    getUser.mockResolvedValue(null);
    const { POST } = await import("./route");
    expect((await POST(request(), params)).status).toBe(401);
    expect(upload).not.toHaveBeenCalled();
  });

  it("denies uploads to another instructor's course", async () => {
    owner.mockResolvedValue(null);
    const { POST } = await import("./route");
    expect((await POST(request(), params)).status).toBe(404);
    expect(upload).not.toHaveBeenCalled();
  });

  it("rejects cross-origin uploads", async () => {
    const req = request();
    req.headers.set("Origin", "https://untrusted.example");
    const { POST } = await import("./route");
    expect((await POST(req, params)).status).toBe(403);
    expect(upload).not.toHaveBeenCalled();
  });

  it("rejects oversized requests before parsing multipart data", async () => {
    const req = request();
    req.headers.set("Content-Length", String(6 * 1024 * 1024));
    const { POST } = await import("./route");
    expect((await POST(req, params)).status).toBe(413);
    expect(upload).not.toHaveBeenCalled();
  });

  it("bounds streamed request bodies even without Content-Length", async () => {
    const req = new Request("https://lms.example/api/courses/course-1/thumbnail", {
      method: "POST", headers: { "Content-Type": "multipart/form-data; boundary=test" },
      body: new Uint8Array(5 * 1024 * 1024),
    });
    const { POST } = await import("./route");
    expect((await POST(req, params)).status).toBe(413);
    expect(upload).not.toHaveBeenCalled();
  });

  it("rejects content disguised as an image", async () => {
    const { POST } = await import("./route");
    const response = await POST(request(new File(["not an image"], "fake.png", { type: "image/png" })), params);
    expect(response.status).toBe(400);
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads a valid image to the configured provider and saves the thumbnail", async () => {
    const { POST } = await import("./route");
    const response = await POST(request(), params);
    expect(response.status).toBe(200);
    expect(upload).toHaveBeenCalledWith("https://api.cloudinary.com/v1_1/demo/image/upload", expect.objectContaining({ method: "POST", body: expect.any(FormData) }));
    expect(update).toHaveBeenCalledWith({ where: { id: "course-1" }, data: { thumbnail: "https://res.cloudinary.com/demo/image/upload/thumbnail.png" } });
  });

  it("does not change the course after an upload failure", async () => {
    upload.mockResolvedValue(new Response("Failed", { status: 500 }));
    const { POST } = await import("./route");
    expect((await POST(request(), params)).status).toBe(502);
    expect(update).not.toHaveBeenCalled();
  });
});
