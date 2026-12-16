"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const PLAY_WHEN_VISIBLE = 0.6; // share of the frame on screen before it plays itself

type SafariVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

const wantsStillness = () => prefersReducedMotion() || (navigator as NavigatorWithConnection).connection?.saveData === true;

// Safari drops a seek, and refuses full screen, until the clip's metadata has loaded.
function whenLoaded(video: HTMLVideoElement, action: () => void): void {
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) action();
  else video.addEventListener("loadedmetadata", action, { once: true });
}

// Plays a clip muted while it is on screen and pauses it otherwise. Once the
// visitor pauses it, it stays paused until they press play.
export function useProjectPlayer(videoRef: RefObject<HTMLVideoElement | null>) {
  const mayAutoplay = useRef(true);
  const [time, setTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || entry.intersectionRatio < PLAY_WHEN_VISIBLE) {
          video.pause();
          video.muted = true; // so it never starts again with sound on its own
        } else if (mayAutoplay.current && !wantsStillness()) void video.play().catch(() => {}); // refused autoplay leaves the poster and the play button
      },
      { threshold: [0, PLAY_WHEN_VISIBLE] },
    );
    observer.observe(video);

    // The browser's own controls are only needed in full screen, where ours aren't shown.
    const handleFullscreen = () => {
      video.controls = document.fullscreenElement === video;
    };
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => {
      observer.disconnect();
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, [videoRef]);

  const play = () => {
    mayAutoplay.current = true;
    void videoRef.current?.play().catch(() => setIsPlaying(false));
  };

  return {
    time,
    isPlaying,
    isMuted,
    videoEvents: {
      onPlay: () => setIsPlaying(true),
      onPause: () => setIsPlaying(false),
      onTimeUpdate: (event: React.SyntheticEvent<HTMLVideoElement>) => setTime(event.currentTarget.currentTime),
      onVolumeChange: (event: React.SyntheticEvent<HTMLVideoElement>) => setIsMuted(event.currentTarget.muted),
    },
    play,
    // Back from the architecture view: carry on, unless the visitor prefers stillness.
    resume: () => {
      if (!wantsStillness()) play();
    },
    pause: () => {
      mayAutoplay.current = false;
      videoRef.current?.pause();
    },
    seek: (seconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      whenLoaded(video, () => {
        video.currentTime = seconds;
      });
      // On narrow screens the clip may have scrolled away above its chapters.
      video.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      play();
    },
    toggleSound: () => {
      const video = videoRef.current;
      if (!video) return;
      video.muted = !video.muted;
      if (!video.muted) play();
    },
    enterFullscreen: () => {
      const video = videoRef.current as SafariVideo | null;
      if (!video) return;
      play();
      if (video.requestFullscreen) {
        void video.requestFullscreen().catch(() => {});
        return;
      }
      whenLoaded(video, () => {
        try {
          video.webkitEnterFullscreen?.(); // iPhone
        } catch {
          // Refused, for example because the tap has expired; the clip still plays inline.
        }
      });
    },
  };
}
