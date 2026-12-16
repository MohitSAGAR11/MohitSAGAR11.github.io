import { profile, resumeUrl } from "@/content/site";
import { RingDemo } from "@/components/hero/RingDemo";
import { Magnetic } from "@/components/motion/Magnetic";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { Starfield } from "@/components/Starfield";
import { HeroDetails } from "./HeroDetails";

const HEADLINE = [
  { text: "Backends", tone: "bright" },
  { text: "that hold up.", tone: "bright" },
  { text: "AI that", tone: "dim" },
  { text: "checks itself.", tone: "accent" },
] as const;

const LINK_CLASS =
  "font-mono text-xs uppercase tracking-[0.1em] text-bone underline decoration-dim underline-offset-[6px] transition-colors duration-200 hover:decoration-amber";

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-heading" className="relative isolate flex min-h-svh flex-col justify-center overflow-hidden">
      <Starfield />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-14 px-5 pt-24 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
        <div className="min-w-0">
          <p className="label mb-6">
            {profile.name} — {profile.role}
          </p>
          <SplitHeading as="h1" id="hero-heading" trigger="intro" lines={HEADLINE} className="text-[clamp(3.2rem,min(6.5vw,14svh),6.5rem)]" />

          <HeroDetails>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-muted">{profile.intro}</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Magnetic>
                <a
                  href="#work"
                  className="inline-flex items-center gap-2 rounded-full bg-amber px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-canvas transition-transform duration-150 active:scale-[0.97]"
                >
                  See my work <span aria-hidden="true">↓</span>
                </a>
              </Magnetic>
              <a href={profile.github} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                GitHub <span aria-hidden="true">↗</span>
              </a>
              {resumeUrl && (
                <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                  Resume <span aria-hidden="true">↗</span>
                  <span className="sr-only"> (PDF)</span>
                </a>
              )}
            </div>
            <p className="mt-8 flex items-center gap-3 text-sm text-muted">
              <span className="live-dot inline-block size-2 rounded-full bg-amber" aria-hidden="true" />
              {profile.availability}
            </p>
          </HeroDetails>
        </div>

        <RingDemo />
      </div>
    </section>
  );
}
