import { getUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { assertApprovedInstructorCourseOwner } from "@/lib/lms-access";
import { NextResponse } from "next/server";

const maxFileSize = 4 * 1024 * 1024;
const maxBodySize = maxFileSize + 64 * 1024;

export async function POST(req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const origin = req.headers.get("Origin");
    if (origin && origin !== new URL(req.url).origin) {
      return new NextResponse("Invalid origin", { status: 403 });
    }
    const user = await getUser();
    if (!user) return new NextResponse("Sign in required", { status: 401 });
    if (user.role !== "ADMIN" && (user.role !== "INSTRUCTOR" || !user.isApproved)) {
      return new NextResponse("Approved instructor access required", { status: 403 });
    }
    const { courseId } = await params;
    if (!await assertApprovedInstructorCourseOwner(courseId, user)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const cloud = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const preset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloud || !/^[\w-]+$/.test(cloud) || !preset) {
      return new NextResponse("Image uploads are not configured", { status: 503 });
    }
    if (Number(req.headers.get("Content-Length")) > maxBodySize) {
      return new NextResponse("Image must be 4 MB or smaller", { status: 413 });
    }
    if (!req.headers.get("Content-Type")?.startsWith("multipart/form-data") || !req.body) {
      return new NextResponse("Select an image file", { status: 400 });
    }
    const reader = req.body.getReader();
    const chunks: BlobPart[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodySize) {
        await reader.cancel();
        return new NextResponse("Image must be 4 MB or smaller", { status: 413 });
      }
      chunks.push(value.slice().buffer);
    }
    const form = await new Response(new Blob(chunks), { headers: req.headers }).formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > maxFileSize) {
      return new NextResponse("Select an image of 4 MB or smaller", { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const validImage =
      (file.type === "image/jpeg" && bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ||
      (file.type === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (file.type === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
    if (!validImage) return new NextResponse("Select a JPEG, PNG or WebP image", { status: 400 });
    const upload = new FormData();
    upload.set("file", file);
    upload.set("upload_preset", preset);
    upload.set("folder", "institute/course-thumbnails");
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
      method: "POST", body: upload, signal: AbortSignal.timeout(20_000),
    });
    const uploaded = await response.json().catch(() => null);
    if (!response.ok || typeof uploaded?.secure_url !== "string" ||
        !uploaded.secure_url.startsWith(`https://res.cloudinary.com/${cloud}/`)) {
      return new NextResponse("Image upload failed. Please try again", { status: 502 });
    }
    await prisma.course.update({ where: { id: courseId }, data: { thumbnail: uploaded.secure_url } });
    return NextResponse.json({ thumbnail: uploaded.secure_url });
  } catch {
    return new NextResponse("Could not upload image. Please try again", { status: 500 });
  }
}
