"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Author = { name: string | null };
type Comment = { id: string; content: string; user: Author; replies: { id: string; content: string; user: Author }[] };
type Review = { id: string; rating: number; comment: string | null; userId: string; user: Author };

export function LessonComments({ lessonId, comments }: { lessonId: string; comments: Comment[] }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    try {
      const response = await fetch(`/api/lessons/${lessonId}/comments`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: new FormData(form).get("content") }),
      });
      if (!response.ok) throw new Error("Could not post your comment.");
      form.reset();
      router.refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not post your comment."); }
    finally { setSaving(false); }
  }
  return (
    <section className="space-y-5 border-t border-border pt-6" aria-labelledby="discussion-heading">
      <h2 id="discussion-heading" className="text-xl font-semibold">Discussion</h2>
      <form onSubmit={submit} className="space-y-3">
        <Label htmlFor="lesson-comment">Add a comment</Label>
        <Textarea id="lesson-comment" name="content" required maxLength={4000} disabled={saving} />
        <Button disabled={saving}>{saving ? "Posting…" : "Post comment"}</Button>
      </form>
      {!comments.length && <p className="text-sm text-muted-foreground">No comments yet.</p>}
      {comments.map((comment) => (
        <article key={comment.id} className="space-y-2 border-t border-border py-3">
          <p className="font-medium">{comment.user.name || "Learner"}</p>
          <p className="whitespace-pre-wrap break-words text-sm">{comment.content}</p>
          {comment.replies.map((reply) => (
            <div key={reply.id} className="ml-4 space-y-1 py-2">
              <p className="text-sm font-medium">{reply.user.name || "Learner"}</p>
              <p className="whitespace-pre-wrap break-words text-sm">{reply.content}</p>
            </div>
          ))}
        </article>
      ))}
    </section>
  );
}

export function CourseReviews({ courseId, userId, canReview, reviews }: {
  courseId: string; userId?: string; canReview: boolean; reviews: Review[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const ownReview = reviews.find((review) => review.userId === userId);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await fetch(`/api/courses/${courseId}/reviews`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: Number(form.get("rating")), comment: form.get("comment") }),
      });
      if (!response.ok) throw new Error("Could not save your review.");
      toast.success("Review saved.");
      router.refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save your review."); }
    finally { setSaving(false); }
  }
  return (
    <section className="space-y-5" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="text-xl font-semibold">Learner reviews</h2>
      {canReview && (
        <form onSubmit={submit} className="space-y-3">
          <Label htmlFor="review-rating">Your rating</Label>
          <select id="review-rating" name="rating" defaultValue={ownReview?.rating ?? 5} disabled={saving} className="block rounded-md border border-input bg-background px-3 py-2">
            {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
          </select>
          <Label htmlFor="review-comment">Your review</Label>
          <Textarea id="review-comment" name="comment" maxLength={4000} defaultValue={ownReview?.comment ?? ""} disabled={saving} />
          <Button disabled={saving}>{saving ? "Saving…" : ownReview ? "Update review" : "Save review"}</Button>
        </form>
      )}
      {!reviews.length && <p className="text-sm text-muted-foreground">No reviews yet. Enrolled learners can leave a review.</p>}
      {reviews.map((review) => (
        <article key={review.id} className="space-y-1 border-t border-border py-4">
          <p className="font-medium">{review.user.name || "Learner"} <span className="text-sm text-muted-foreground">{review.rating} / 5</span></p>
          {review.comment && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{review.comment}</p>}
        </article>
      ))}
    </section>
  );
}
