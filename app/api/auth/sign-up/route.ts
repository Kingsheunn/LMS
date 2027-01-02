import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import {NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const signUpSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    name: z.string().trim().min(1).max(200),
    role: z.enum(["STUDENT", "INSTRUCTOR"]).optional(),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("Origin");
    if (origin && origin !== new URL(req.url).origin) {
      return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
    }
    const parsed = signUpSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid sign-up payload" },
        { status: 400 }
      );
    }
    const { email, password, name, role } = parsed.data;

    // Create user with better-auth
    const result = await auth.api.signUpEmail({
      headers: req.headers,
      body: {
        email,
        password,
        name,
        callbackURL: "/verify?verified=1",
      },
    });

    if (!result || !result.user) {
      return NextResponse.json(
        { error: "Failed to create account" },
        { status: 500 }
      );
    }

    // Update role and isApproved
    const userRole = role || "STUDENT";
    const isApproved = userRole === "STUDENT"; // Auto-approve students

    await prisma.user.update({
      where: { id: result.user.id },
      data: {
        role: userRole,
        isApproved,
      },
    });

    return NextResponse.json({ success: true, user: result.user });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error && error.message === "User already exists"
          ? "An account already exists. Sign in or reset your password."
          : "Could not create account. Try again or sign in if you already registered." },
      { status: 500 }
    );
  }
}
