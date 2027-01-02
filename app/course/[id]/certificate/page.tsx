import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-utils";
import { prisma } from "@/lib/db";
import { getCourseCompletionDate } from "@/lib/learner-course";
import { PrintCertificate } from "@/components/course/print-certificate";

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: id } },
    include: { course: { include: { modules: { include: { lessons: { select: { id: true } } } } } } },
  });
  if (!enrollment) notFound();
  const lessonIds = enrollment.course.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id));
  const progress = await prisma.progress.findMany({
    where: { userId: user.id, lessonId: { in: lessonIds } },
    select: { lessonId: true, completedAt: true },
  });
  const completedAt = getCourseCompletionDate(lessonIds, progress);
  if (!completedAt) redirect(`/course/${id}`);

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-12 text-center">
      <style>{`@media print { nav, header, footer, [data-sonner-toaster] { display: none !important; } body { background: white !important; color: black !important; } }`}</style>
      <div className="flex items-center justify-center gap-4 print:hidden">
        <Link href={`/course/${id}`} className="underline">Back to course</Link>
        <PrintCertificate />
      </div>
      <section className="space-y-8 border border-border p-8 md:p-12">
        <p className="text-xl font-semibold">INSTITUTE</p>
        <h1 className="text-3xl font-semibold md:text-4xl">Certificate of completion</h1>
        <p className="text-muted-foreground">Awarded to</p>
        <p className="break-words text-3xl font-medium">{user.name || user.email}</p>
        <p className="text-muted-foreground">for completing every lesson in</p>
        <h2 className="break-words text-2xl font-semibold">{enrollment.course.title}</h2>
        <p>{completedAt.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</p>
        <p className="break-all text-xs text-muted-foreground">Certificate ID: {enrollment.id}</p>
      </section>
    </main>
  );
}
