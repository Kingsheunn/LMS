import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth-utils";
import { VideoPlayer } from "@/components/player/video-player";
import { LessonSidebar } from "@/components/player/lesson-sidebar";
import { MarkCompleteButton } from "@/components/player/mark-complete-button";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canReadLesson, getCourseCompletionDate, isHttpResource } from "@/lib/learner-course";
import { LessonComments } from "@/components/course/learner-feedback";
import { buildLessonNavigation, buildModulesWithProgress } from "@/lib/lesson-navigation";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const user = await getUser();
  const { courseId, lessonId } = await params;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      modules: {
        include: {
          lessons: {
            include: { attachments: true },
            orderBy: {
              order: "asc",
            },
          },
        },
        orderBy: {
          order: "asc",
        },
      },
    },
  });

  if (!course) notFound();
  const lessons = course.modules.flatMap((module) => module.lessons);
  const currentLesson = lessons.find((lesson) => lesson.id === lessonId);
  if (!currentLesson) notFound();
  const enrollment = user ? await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  }) : null;
  const canReadAll = !!enrollment || user?.role === "ADMIN" || user?.id === course.instructorId;
  if (!canReadLesson({ course, user, isFree: currentLesson.isFree, isEnrolled: !!enrollment })) {
    redirect(`/course/${courseId}`);
  }

  const userProgress = user && enrollment ? await prisma.progress.findMany({
    where: {
      userId: user.id,
      lessonId: {
        in: lessons.map((lesson) => lesson.id),
      },
    },
    select: {
      lessonId: true,
      completedAt: true,
    },
  }) : [];
  const completedLessonIds = new Set(userProgress.map((progress) => progress.lessonId));
  const modulesWithProgress = buildModulesWithProgress(course.modules, completedLessonIds);
  const navigation = buildLessonNavigation(canReadAll ? course.modules : course.modules.map((module) => ({ ...module, lessons: module.lessons.filter((lesson) => lesson.isFree) })), lessonId);
  const isCurrentLessonCompleted = completedLessonIds.has(lessonId);
  const completedAt = getCourseCompletionDate(lessons.map((lesson) => lesson.id), userProgress);
  const comments = user && canReadAll ? await prisma.comment.findMany({
    where: { lessonId, parentId: null },
    include: { user: { select: { name: true } }, replies: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  }) : [];
  const freeLessonIds = new Set(lessons.filter((lesson) => lesson.isFree).map((lesson) => lesson.id));
  const visibleModules = modulesWithProgress.map((module) => ({
    ...module,
    lessons: module.lessons.map((lesson) => ({
      ...lesson,
      isLocked: !canReadAll && !freeLessonIds.has(lesson.id),
    })),
  }));
  const resources = [
    ...(currentLesson.pdfUrl ? [{ id: "pdf", name: "Open lesson PDF", url: currentLesson.pdfUrl }] : []),
    ...currentLesson.attachments,
  ].filter((resource) => isHttpResource(resource.url));


  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="h-16 border-b border-border/50 flex items-center px-4 justify-between bg-card/50 backdrop-blur-sm z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/course/${courseId}`} aria-label="Back to course">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div className="flex flex-col">
            <h1 className="font-bold text-sm md:text-base line-clamp-1">{course.title}</h1>
            <span className="text-xs text-muted-foreground line-clamp-1">{currentLesson.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {enrollment ? (
            <MarkCompleteButton courseId={courseId} lessonId={lessonId} isCompleted={isCurrentLessonCompleted} />
          ) : <Link href={`/course/${courseId}`} className="text-sm underline">Enroll to save progress</Link>}
          {enrollment && completedAt && <Link href={`/course/${courseId}/certificate`} className="text-sm underline">View certificate</Link>}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-muted/10">
          <div className="max-w-4xl mx-auto space-y-8">
            <VideoPlayer title={currentLesson.title} videoUrl={currentLesson.videoUrl} />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">{currentLesson.title}</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={!navigation.previousLesson} asChild={!!navigation.previousLesson}>
                    {navigation.previousLesson ? (
                      <Link href={`/learn/${courseId}/${navigation.previousLesson.id}`}>
                        <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                      </Link>
                    ) : (
                      <span>
                        <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                      </span>
                    )}
                  </Button>
                  <Button size="sm" disabled={!navigation.nextLesson} asChild={!!navigation.nextLesson}>
                    {navigation.nextLesson ? (
                      <Link href={`/learn/${courseId}/${navigation.nextLesson.id}`}>
                        Next <ChevronRight className="ml-2 h-4 w-4" />
                      </Link>
                    ) : (
                      <span>
                        Next <ChevronRight className="ml-2 h-4 w-4" />
                      </span>
                    )}
                  </Button>
                </div>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {currentLesson.content || "No content available for this lesson."}
              </p>
              {resources.length > 0 && (
                <section className="space-y-2" aria-labelledby="resources-heading">
                  <h2 id="resources-heading" className="text-lg font-semibold">Lesson resources</h2>
                  <ul className="space-y-2 text-sm">
                    {resources.map((resource) => <li key={resource.id}><a href={resource.url} target="_blank" rel="noopener noreferrer" className="underline">{resource.name}</a></li>)}
                  </ul>
                </section>
              )}
              {user && canReadAll && <LessonComments lessonId={lessonId} comments={comments} />}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 hidden lg:block h-full">
          <LessonSidebar 
            courseId={courseId} 
            modules={visibleModules}
            currentLessonId={lessonId} 
          />
        </div>
      </div>
    </div>
  );
}
