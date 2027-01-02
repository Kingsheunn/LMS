import { canViewCourseDetail } from "./course-visibility";

export function canReadLesson({ course, user, isFree, isEnrolled }: {
  course: { published: boolean; instructorId: string };
  user?: { id: string; role: string } | null;
  isFree: boolean;
  isEnrolled: boolean;
}) {
  return canViewCourseDetail({ course, user }) &&
    (isFree || isEnrolled || user?.role === "ADMIN" || user?.id === course.instructorId);
}

export function getCourseCompletionDate(
  lessonIds: string[],
  progress: { lessonId: string; completedAt: Date }[],
) {
  const completed = new Map(progress.map((item) => [item.lessonId, item.completedAt]));
  if (!lessonIds.length || lessonIds.some((id) => !completed.has(id))) return null;
  return new Date(Math.max(...lessonIds.map((id) => completed.get(id)!.getTime())));
}

export function isHttpResource(url: string) {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}
