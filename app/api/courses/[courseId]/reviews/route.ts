import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(4000).optional().nullable(),
}).strict();

// Get reviews for a course
export async function GET(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const { courseId } = await params;

    const course = await prisma.course.findUnique({ where: { id: courseId }, select: { published: true } });
    if (!course?.published) return new NextResponse("Not Found", { status: 404 });

    const reviews = await prisma.review.findMany({
      where: {
        courseId,
      },
      include: {
        user: {
          select: {
            name: true,
            image: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Calculate average rating
    const averageRating =
      reviews.length > 0
        ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        : 0;

    return NextResponse.json({
      reviews,
      averageRating,
      totalReviews: reviews.length,
    });
  } catch (error) {
    console.log("[REVIEWS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

// Create or update a review
export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { courseId } = await params;
    const parsed = reviewSchema.safeParse(await req.json());
    if (!parsed.success) return new NextResponse("Invalid review", { status: 400 });
    const { rating, comment } = parsed.data;

    // Check if user is enrolled
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId,
        },
      },
    });

    if (!enrollment) {
      return new NextResponse("Must be enrolled to review", { status: 403 });
    }

    // Upsert review
    const review = await prisma.review.upsert({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId,
        },
      },
      update: {
        rating,
        comment,
      },
      create: {
        userId: session.user.id,
        courseId,
        rating,
        comment,
      },
    });

    return NextResponse.json(review);
  } catch (error) {
    console.log("[REVIEWS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
