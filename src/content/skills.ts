// Every skill links to where it was used: a project on this page or a repository.
import type { Link } from "./site";

export interface Skill {
  readonly name: string;
  readonly usedIn: readonly Link[];
}

export interface SkillGroup {
  readonly label: string;
  readonly skills: readonly Skill[];
}

const NOTEBOOK: Link = { label: "Notebook LM", href: "#notebooklm" };
const PRISM: Link = { label: "PRism", href: "#prism" };
const RECRUIT: Link = { label: "RecruitAI", href: "#recruitai" };
const TYPEAHEAD: Link = { label: "Typeahead", href: "#typeahead" };
const repo = (label: string, name: string): Link => ({ label, href: `https://github.com/MohitSAGAR11/${name}` });

export const skills: readonly SkillGroup[] = [
  {
    label: "Backend",
    skills: [
      { name: "Node.js", usedIn: [RECRUIT, PRISM] },
      { name: "Express", usedIn: [NOTEBOOK, RECRUIT] },
      { name: "PostgreSQL", usedIn: [RECRUIT, TYPEAHEAD] },
      { name: "Redis", usedIn: [TYPEAHEAD] },
      { name: "Kafka", usedIn: [TYPEAHEAD] },
      { name: "MongoDB", usedIn: [PRISM] },
      { name: "Server-Sent Events", usedIn: [RECRUIT] },
    ],
  },
  {
    label: "AI",
    skills: [
      { name: "RAG", usedIn: [NOTEBOOK] },
      { name: "Embeddings", usedIn: [NOTEBOOK] },
      { name: "Pinecone", usedIn: [NOTEBOOK] },
      { name: "Model cross-checks", usedIn: [PRISM] },
      { name: "Structured output", usedIn: [PRISM] },
      { name: "Model fallback", usedIn: [RECRUIT] },
      { name: "Tool-calling agents", usedIn: [repo("CodeFang", "CodeFang")] },
    ],
  },
  {
    label: "Infrastructure",
    skills: [
      { name: "Docker", usedIn: [TYPEAHEAD, PRISM] },
      { name: "Nginx", usedIn: [TYPEAHEAD] },
      { name: "GitHub Actions", usedIn: [PRISM] },
      { name: "Vitest", usedIn: [PRISM] },
      { name: "Firebase", usedIn: [repo("Xperience Gaming", "Xperience_Gaming")] },
    ],
  },
  {
    label: "Languages",
    skills: [
      { name: "TypeScript", usedIn: [PRISM, TYPEAHEAD] },
      { name: "JavaScript", usedIn: [NOTEBOOK, RECRUIT] },
      { name: "SQL", usedIn: [TYPEAHEAD] },
      { name: "Python", usedIn: [repo("HNSW", "Hierarchical-Navigable-Small-World-HSNW-")] },
      { name: "Go", usedIn: [repo("HTTP server", "http11-calculator")] },
      { name: "Java", usedIn: [repo("Rate limiter", "Rate_Limiter")] },
    ],
  },
];
