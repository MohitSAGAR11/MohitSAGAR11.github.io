interface Timed {
  readonly at: number;
}

export function chapterIndexAt(chapters: readonly Timed[], time: number): number {
  return Math.max(0, chapters.findLastIndex((chapter) => time >= chapter.at));
}

// How far through a chapter playback is, from 0 to 1.
export function chapterProgress(chapters: readonly Timed[], index: number, time: number, total: number): number {
  const start = chapters[index].at;
  const end = chapters[index + 1]?.at ?? total;
  return Math.min(1, Math.max(0, (time - start) / (end - start)));
}

export function formatClock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
