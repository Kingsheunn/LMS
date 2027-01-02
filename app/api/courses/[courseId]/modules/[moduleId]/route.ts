import { getUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { assertApprovedInstructorCourseOwner } from "@/lib/lms-access";
import { NextResponse } from "next/server";
import { z } from "zod";

type Context = { params: Promise<{ courseId: string; moduleId: string }> };
const titleSchema = z.object({ title: z.string().trim().min(1).max(200) }).strict();

export async function PATCH(req: Request, { params }: Context) {
  try {
    const user = await getUser();
    if (!user) return new NextResponse("Sign in required", { status: 401 });
    if (user.role !== "ADMIN" && (user.role !== "INSTRUCTOR" || !user.isApproved)) {
      return new NextResponse("Approved instructor access required", { status: 403 });
    }
    const { courseId, moduleId } = await params;
    if (!await assertApprovedInstructorCourseOwner(courseId, user)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const parsed = titleSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return new NextResponse("Enter a module title of 1–200 characters", { status: 400 });
    const updated = await prisma.module.updateMany({
      where: { id: moduleId, courseId }, data: parsed.data,
    });
    if (!updated.count) return new NextResponse("Not found", { status: 404 });
    return NextResponse.json({ id: moduleId, title: parsed.data.title });
  } catch {
    return new NextResponse("Could not rename module", { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const user = await getUser();
    if (!user) return new NextResponse("Sign in required", { status: 401 });
    if (user.role !== "ADMIN" && (user.role !== "INSTRUCTOR" || !user.isApproved)) {
      return new NextResponse("Approved instructor access required", { status: 403 });
    }
    const { courseId, moduleId } = await params;
    if (!await assertApprovedInstructorCourseOwner(courseId, user)) {
      return new NextResponse("Not found", { status: 404 });
    }
    const deleted = await prisma.$transaction(async (tx) => {
      const deletedModule = await tx.module.deleteMany({ where: { id: moduleId, courseId } });
      if (!deletedModule.count) return false;
      await tx.course.update({ where: { id: courseId }, data: { published: false } });
      return true;
    });
    if (!deleted) return new NextResponse("Not found", { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return new NextResponse("Could not delete module", { status: 500 });
  }
}
