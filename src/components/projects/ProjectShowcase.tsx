"use client";

import { useId, useRef, useState } from "react";
import type { Project } from "@/content/projects";
import { chapterIndexAt, chapterProgress, formatClock } from "@/lib/chapters";
import { Architecture } from "./Architecture";
import { useProjectPlayer } from "./useProjectPlayer";

type Props = {
  project: Project;
  index: number;
};

type View = "demo" | "architecture";

const CONTROL = "min-h-11 px-2 font-mono text-xs text-muted transition-colors duration-200 hover:text-bone";

// One project: the clip stays pinned on wide screens while its chapters scroll
// past. A chapter jumps the clip to that moment.
export function ProjectShowcase({ project, index }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const player = useProjectPlayer(videoRef);
  const [view, setView] = useState<View>("demo");
  const transcriptId = useId();
  const isDemo = view === "demo";
  const activeChapter = chapterIndexAt(project.chapters, player.time);

  const show = (next: View) => {
    setView(next);
    if (next === "architecture") player.pause();
    else player.resume();
  };

  const playChapter = (at: number) => {
    setView("demo");
    player.seek(at);
  };

  return (
    <li id={project.slug} className="scroll-mt-20 border-t border-line py-10 sm:py-12">
      <article aria-labelledby={`${project.slug}-title`} className="grid gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
        <div className="self-start lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
            <div className="relative">
              <video
                ref={videoRef}
                src={`/videos/${project.slug}.mp4`}
                poster={`/videos/${project.slug}.jpg`}
                muted
                loop
                playsInline
                preload="none"
                aria-label={`${project.title} demo`}
                aria-describedby={transcriptId}
                {...player.videoEvents}
                className={`block aspect-video w-full scroll-mt-20 bg-black ${isDemo ? "" : "max-lg:hidden lg:invisible"}`}
              />
              {!isDemo && <Architecture title={project.title} stages={project.architecture} />}
            </div>

            <div className="flex flex-wrap items-center justify-between border-t border-line px-2">
              <div role="group" aria-label={`${project.title}: what to show`} className="flex">
                {(["demo", "architecture"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={view === option}
                    onClick={() => show(option)}
                    className={`${CONTROL} capitalize ${view === option ? "text-amber! underline underline-offset-[6px]" : ""}`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {isDemo && (
                <div className="flex">
                  <button type="button" onClick={player.isPlaying ? player.pause : player.play} className={CONTROL}>
                    {player.isPlaying ? "Pause" : "Play"}
                    <span className="sr-only"> the {project.title} demo</span>
                  </button>
                  <button type="button" onClick={player.toggleSound} className={CONTROL}>
                    {player.isMuted ? "Sound on" : "Sound off"}
                  </button>
                  <button type="button" onClick={player.enterFullscreen} className={CONTROL}>
                    Full screen
                  </button>
                </div>
              )}
            </div>
          </div>
          <p id={transcriptId} className="sr-only">
            {project.transcript}
          </p>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-sm text-amber">_{String(index + 1).padStart(2, "0")}</p>
          <h3 id={`${project.slug}-title`} className="display mt-3 text-[clamp(2.6rem,5vw,4.25rem)] text-bone">
            {project.title}
          </h3>
          <p className="mt-4 text-muted">{project.summary}</p>

          <ol aria-label={`${project.title} video chapters`} className="mt-6">
            {project.chapters.map((chapter, chapterIndex) => {
              const isActive = isDemo && chapterIndex === activeChapter && (player.isPlaying || player.time > 0);
              return (
                <li key={chapter.at} className="relative border-t border-line">
                  <span
                    aria-hidden="true"
                    className="absolute -top-px left-0 h-px w-full origin-left bg-amber transition-transform duration-300 ease-linear motion-reduce:transition-none"
                    style={{ transform: `scaleX(${isActive ? chapterProgress(project.chapters, chapterIndex, player.time, project.seconds) : 0})` }}
                  />
                  <button
                    type="button"
                    onClick={() => playChapter(chapter.at)}
                    aria-current={isActive ? "true" : undefined}
                    className="group grid w-full grid-cols-[3rem_1fr] py-3 text-left"
                  >
                    <span className={`pt-0.5 font-mono text-xs ${isActive ? "text-amber" : "text-muted"}`}>{formatClock(chapter.at)}</span>
                    <span>
                      <span className={`block transition-colors duration-200 group-hover:text-amber ${isActive ? "text-amber" : "text-bone"}`}>
                        {chapter.title}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">{chapter.note}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <p className="border-t border-line pt-4 font-mono text-xs leading-relaxed text-muted">{project.tags.join(" / ")}</p>
          <div className="mt-4 flex gap-6 font-mono text-xs uppercase tracking-[0.1em]">
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className="text-bone underline decoration-dim underline-offset-[6px] hover:decoration-amber">
              Code <span aria-hidden="true">↗</span>
              <span className="sr-only"> for {project.title}</span>
            </a>
            {project.live && (
              <a href={project.live} target="_blank" rel="noopener noreferrer" className="text-amber underline decoration-amber/40 underline-offset-[6px] hover:decoration-amber">
                Live <span aria-hidden="true">↗</span>
                <span className="sr-only"> demo of {project.title}</span>
              </a>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}
