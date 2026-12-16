import type { Stage } from "@/content/projects";

type Props = {
  title: string;
  stages: readonly Stage[];
};

// The main parts of a system, in the order work moves through them. It fills the video's frame on wide
// screens and takes the height it needs on narrow ones.
export function Architecture({ title, stages }: Props) {
  return (
    <ol aria-label={`${title} architecture`} className="flex flex-col justify-center bg-canvas px-5 py-6 lg:absolute lg:inset-0 lg:px-12">
      {stages.map((stage, index) => (
        <li key={stage.name} className="relative grid grid-cols-[1.75rem_1fr] pb-4 last:pb-0 sm:grid-cols-[1.75rem_12rem_1fr] lg:pb-3 xl:pb-5">
          {index < stages.length - 1 && <span aria-hidden="true" className="absolute top-3 bottom-[-0.75rem] left-[0.28rem] w-px bg-amber/50" />}
          <span aria-hidden="true" className="relative mt-2 size-2.5 rounded-full border-2 border-canvas bg-amber" />
          <span className="font-medium text-bone">{stage.name}</span>
          <span className="text-sm text-muted max-sm:col-start-2 sm:pt-0.5">{stage.note}</span>
        </li>
      ))}
    </ol>
  );
}
