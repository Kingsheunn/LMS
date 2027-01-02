import { describe, expect, it } from "vitest";
import { canReadLesson, getCourseCompletionDate, isHttpResource } from "./learner-course";

const course = { published: true, instructorId: "teacher" };

describe("lesson reading access", () => {
  it("allows public previews but rejects unpaid lessons", () => {
    expect(canReadLesson({ course, isFree: true, isEnrolled: false })).toBe(true);
    expect(canReadLesson({ course, isFree: false, isEnrolled: false })).toBe(false);
  });

  it("keeps draft previews private and allows the owner", () => {
    const draft = { ...course, published: false };
    expect(canReadLesson({ course: draft, isFree: true, isEnrolled: true })).toBe(false);
    expect(canReadLesson({ course: draft, isFree: false, isEnrolled: false, user: { id: "teacher", role: "INSTRUCTOR" } })).toBe(true);
  });

  it("allows enrolled students and administrators", () => {
    expect(canReadLesson({ course, isFree: false, isEnrolled: true })).toBe(true);
    expect(canReadLesson({ course, isFree: false, isEnrolled: false, user: { id: "admin", role: "ADMIN" } })).toBe(true);
  });
});

describe("course completion certificates", () => {
  const first = new Date("2026-06-01T10:00:00Z");
  const last = new Date("2026-06-03T10:00:00Z");

  it("requires every current lesson and rejects empty courses", () => {
    expect(getCourseCompletionDate([], [])).toBeNull();
    expect(getCourseCompletionDate(["one", "two"], [{ lessonId: "one", completedAt: first }])).toBeNull();
  });

  it("uses the last completion date and ignores unrelated progress", () => {
    expect(getCourseCompletionDate(["one", "two"], [
      { lessonId: "one", completedAt: first },
      { lessonId: "two", completedAt: last },
      { lessonId: "other", completedAt: new Date("2026-12-01T00:00:00Z") },
    ])).toEqual(last);
  });

  it("does not count duplicate progress as missing lesson completion", () => {
    expect(getCourseCompletionDate(["one", "two"], [
      { lessonId: "one", completedAt: first },
      { lessonId: "one", completedAt: last },
    ])).toBeNull();
  });
});

it("only renders HTTP resource links", () => {
  expect(isHttpResource("https://example.com/slides.pdf")).toBe(true);
  expect(isHttpResource("javascript:alert(1)")).toBe(false);
  expect(isHttpResource("data:text/html,unsafe")).toBe(false);
  expect(isHttpResource("not a URL")).toBe(false);
});
