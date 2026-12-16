import Image from "next/image";
import { about, education, photoHoverUrl, photoUrl, profile } from "@/content/site";
import { Reveal } from "@/components/motion/Reveal";
import { ScrubText } from "@/components/motion/ScrubText";
import { SectionLabel } from "./SectionLabel";

const PHOTO_SIZES = "(min-width: 1024px) 30rem, 90vw";

export function About() {
  return (
    <section aria-labelledby="about-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <SectionLabel index="01">This is me</SectionLabel>
      <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-16">
        {photoUrl && (
          <Reveal>
            <figure data-reveal-item className="group relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              <Image
                src={photoUrl}
                alt={profile.photoAlt}
                width={800}
                height={1000}
                sizes={PHOTO_SIZES}
                className="aspect-[4/5] h-auto w-full object-cover"
              />
              {photoHoverUrl && (
                // Same centred 4:5 crop as the graded portrait, so the cross-fade lines up.
                <Image
                  src={photoHoverUrl}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes={PHOTO_SIZES}
                  className="object-cover opacity-0 transition-opacity duration-500 ease-[var(--ease-out-strong)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                />
              )}
            </figure>
          </Reveal>
        )}
        <div>
          <h2 id="about-heading" className="display text-[clamp(3rem,7vw,6rem)] text-bone">
            Hi, I&apos;m {profile.name.split(" ")[0]}.
          </h2>
          <ScrubText text={about} className="mt-8 text-2xl leading-snug font-medium text-bone sm:text-3xl sm:leading-snug" />
          <dl className="mt-10 border-t border-line">
            {education.map((item) => (
              <div key={item.what} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-line py-4">
                <dt className="text-bone">{item.what}</dt>
                <dd className="font-mono text-sm text-muted">{item.when}</dd>
              </div>
            ))}
            <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4">
              <dt className="text-bone">{profile.location}</dt>
              <dd className="font-mono text-sm text-amber">{profile.availability}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
