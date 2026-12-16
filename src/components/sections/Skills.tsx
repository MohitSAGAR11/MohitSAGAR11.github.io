import { skills } from "@/content/skills";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { SectionLabel } from "./SectionLabel";

const HEADING = [
  { text: "Skills,", tone: "bright" },
  { text: "in use", tone: "dim" },
] as const;

export function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-heading" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <SectionLabel index="02">What I use, and where</SectionLabel>
      <SplitHeading id="skills-heading" lines={HEADING} className="mb-12 text-[clamp(3.5rem,11vw,9rem)]" />

      <Reveal className="grid gap-x-16 gap-y-12 md:grid-cols-2">
        {skills.map((group) => (
          <div key={group.label} data-reveal-item>
            <h3 className="label mb-3">{group.label}</h3>
            <ul className="border-t border-line">
              {group.skills.map((skill) => (
                <li key={skill.name} className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-line py-2.5">
                  <span className="text-lg text-bone">{skill.name}</span>
                  <span className="flex flex-wrap gap-x-4">
                    {skill.usedIn.map((link) => {
                      const isExternal = !link.href.startsWith("#");
                      return (
                        <a
                          key={link.href}
                          href={link.href}
                          {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="py-1 font-mono text-xs text-muted transition-colors duration-200 hover:text-amber"
                        >
                          {link.label}
                          {isExternal && <span aria-hidden="true"> ↗</span>}
                        </a>
                      );
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
