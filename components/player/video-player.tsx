export function VideoPlayer({ title, videoUrl }: { title: string; videoUrl?: string | null }) {
  return videoUrl ? (
    <div className="aspect-video overflow-hidden rounded-xl bg-black">
      <video className="h-full w-full" controls src={videoUrl} aria-label={title}>
        <track kind="captions" />
      </video>
    </div>
  ) : (
    <p className="rounded-xl border border-border p-6 text-muted-foreground">This lesson has no video. Read the notes and resources below.</p>
  );
}
