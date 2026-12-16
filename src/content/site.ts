// Profile, open-source and page copy. Projects are in projects.ts, skills in skills.ts.

import { publicUrl } from "@/lib/text";
import githubSnapshot from "./github.json";

export type PrStatus = "merged" | "review";

export interface Link {
  readonly label: string;
  readonly href: string;
}

export interface BugTrail {
  readonly repo: string;
  readonly bug: string;
  readonly issue: { readonly number: number; readonly href: string };
  readonly fix: { readonly number: number; readonly href: string; readonly status: PrStatus };
}

export interface Contribution {
  readonly repo: string;
  readonly number: number;
  readonly title: string;
  readonly date: string; // ISO date, merged or opened
  readonly status: PrStatus;
  readonly href: string;
}

const GITHUB = "https://github.com/MohitSAGAR11";

export const profile = {
  name: "Mohit Sagar",
  role: "Backend & AI Engineer",
  location: "Bangalore, India",
  school: "Scaler School of Technology",
  classOf: "'28",
  availability: "Open to backend & AI internships",
  intro:
    "I build backend systems and AI tools, and I want to know what happens when a part of them fails. So here is a distributed cache. Take a node down.",
  github: GITHUB,
  email: "mohitsagar378@gmail.com",
  // Leave any of these "" to hide that link.
  linkedin: "https://www.linkedin.com/in/mohitsagar11/",
  // Files go in the project's public/ folder; reference them from the site root.
  resume: "Mohit_Sagar_Resume.pdf", // e.g. "/resume.pdf" → Resume button in the hero and a footer link
  // Portrait in the About section. Both files are generated from the original:
  //   python scripts/grade_portrait.py assets/mohit.png public/mohit-portrait.jpg public/mohit-color.jpg
  photo: "mohit-portrait.jpg",
  photoHover: "mohit-color.jpg", // colour version, revealed on hover (mouse only); "" to disable
  siteUrl: "https://mohitsagar11.github.io",
  photoAlt: "Mohit Sagar",
} as const;

// Normalised so "mohit.png", "/mohit.png" and "public/mohit.png" all work.
export const resumeUrl = publicUrl(profile.resume);
export const photoUrl = publicUrl(profile.photo);
export const photoHoverUrl = publicUrl(profile.photoHover);

// Live numbers come from github.json, refreshed weekly by scripts/sync-github.mts.
interface GithubSnapshot {
  readonly syncedAt: string;
  readonly stats: { readonly mergedPrs: number; readonly issuesFiled: number; readonly publicRepos: number };
  readonly contributions: readonly Contribution[];
  readonly prStatus: Readonly<Record<string, "merged" | "review" | "closed">>;
}

// Written only by the sync script, which validates every API response first.
const github = githubSnapshot as GithubSnapshot;

export const githubSyncedAt = github.syncedAt;

export const stats = [
  { value: github.stats.mergedPrs, suffix: "", label: "PRs merged upstream" },
  { value: github.stats.issuesFiled, suffix: "", label: "Bugs filed upstream" },
  { value: github.stats.publicRepos, suffix: "", label: "Public repositories" },
] as const;

// A trail's fix status follows GitHub; the curated value is the fallback.
function liveStatus(href: string, fallback: PrStatus): PrStatus {
  const status = github.prStatus[href];
  return status === "merged" || status === "review" ? status : fallback;
}

export const about =
  "I learn systems by rebuilding them: a distributed cache, an HTTP server on raw TCP, vector search from first principles. With AI, I care about what happens after the model answers: checking it, showing the source, and asking before anything is written.";

// Curated stories; only each fix's status updates from GitHub.
const curatedTrails: readonly BugTrail[] = [
  {
    repo: "hyperjump-io/json-schema",
    bug: "An invalid schema was only rejected the first time it was validated.",
    issue: { number: 133, href: "https://github.com/hyperjump-io/json-schema/issues/133" },
    fix: { number: 134, href: "https://github.com/hyperjump-io/json-schema/pull/134", status: "merged" },
  },
  {
    repo: "hyperjump-io/uri",
    bug: "Dot-segment removal was wrong for paths that don't start with a slash.",
    issue: { number: 11, href: "https://github.com/hyperjump-io/uri/issues/11" },
    fix: { number: 12, href: "https://github.com/hyperjump-io/uri/pull/12", status: "review" },
  },
  {
    repo: "hyperjump-io/json-schema-errors",
    bug: "contentMediaType, contentEncoding and contentSchema threw “unsupported keyword”.",
    issue: { number: 294, href: "https://github.com/hyperjump-io/json-schema-errors/issues/294" },
    fix: { number: 296, href: "https://github.com/hyperjump-io/json-schema-errors/pull/296", status: "review" },
  },
];

export const bugTrails: readonly BugTrail[] = curatedTrails.map((trail) => ({
  ...trail,
  fix: { ...trail.fix, status: liveStatus(trail.fix.href, trail.fix.status) },
}));

const MAX_LISTED_PRS = 5;
const trailFixes = new Set(curatedTrails.map((trail) => trail.fix.href));

// Open Library and hyperjump PRs from the weekly sync, minus the ones already
// told as bug trails. Merged first, newest first.
export const contributions: readonly Contribution[] = github.contributions
  .filter((pr) => !trailFixes.has(pr.href))
  .slice(0, MAX_LISTED_PRS);

export const marquee = ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Kafka", "Docker", "RAG", "LLM agents", "Python", "Go"];

export const education = [
  { what: "Computer Science, Scaler School of Technology", when: "2024 — 2028" },
  { what: "B.Sc., BITS Pilani (online)", when: "2024 — 2027" },
] as const;

export const nav = [
  { id: "top", label: "Index" },
  { id: "skills", label: "Skills" },
  { id: "work", label: "Work" },
  { id: "open-source", label: "Open source" },
  { id: "contact", label: "Contact" },
] as const;

export const socials: readonly Link[] = [
  { label: "GitHub", href: GITHUB },
  ...(profile.linkedin ? [{ label: "LinkedIn", href: profile.linkedin }] : []),
  ...(profile.email ? [{ label: "Email", href: `mailto:${profile.email}` }] : []),
  ...(resumeUrl ? [{ label: "Resume", href: resumeUrl }] : []),
];
