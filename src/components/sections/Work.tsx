import { projects, smallBuilds } from "@/content/projects";
import { profile } from "@/content/site";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { SectionLabel } from "./SectionLabel";

const HEADING = [
  { text: "Selected", tone: "bright" },
  { text: "work", tone: "dim" },
] as const;

export function Work() {
  return (
    <section id="work" aria-labelledby="work-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <SectionLabel index="03">Projects</SectionLabel>
      <div className="mb-12 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SplitHeading id="work-heading" lines={HEADING} className="text-[clamp(3.5rem,11vw,9rem)]" />
        <p className="max-w-sm text-muted">
          Three AI tools built to be checked, and the distributed system behind the demo at the top. Pick a chapter to
          jump to that moment in the video.
        </p>
      </div>

      <ol className="border-b border-line">
        {projects.map((project, index) => (
          <ProjectShowcase key={project.slug} project={project} index={index} />
        ))}
      </ol>

      <h3 className="label mt-14 mb-5">Built from scratch to learn how it works</h3>
      <Reveal as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {smallBuilds.map((build) => (
          <li key={build.href} data-reveal-item>
            <a
              href={build.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full flex-col gap-1 rounded-[var(--radius-card)] border border-line bg-surface p-5 transition-colors duration-200 hover:border-dim"
            >
              <span className="text-lg text-bone transition-colors duration-200 group-hover:text-amber">
                {build.title} <span aria-hidden="true">↗</span>
              </span>
              <span className="text-sm text-muted">{build.note}</span>
              <span className="mt-3 font-mono text-xs text-muted">{build.language}</span>
            </a>
          </li>
        ))}
      </Reveal>

      <a
        href={`${profile.github}?tab=repositories`}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-10 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.1em] text-bone"
      >
        All repositories on GitHub
        <span aria-hidden="true" className="text-amber transition-transform duration-200 ease-[var(--ease-out-strong)] group-hover:translate-x-1">
          →
        </span>
      </a>
    </section>
  );
}
