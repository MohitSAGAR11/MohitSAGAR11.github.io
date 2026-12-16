// Project write-ups. Facts come from each repo's README and source; chapter
// times and transcripts come from the video storyboards in brag-output/.

const GITHUB = "https://github.com/MohitSAGAR11";

export interface Chapter {
  readonly at: number; // seconds into the clip
  readonly title: string;
  readonly note: string;
}

export interface Stage {
  readonly name: string;
  readonly note: string;
}

export interface Project {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly repo: string;
  readonly live?: string;
  readonly seconds: number; // length of public/videos/<slug>.mp4
  readonly chapters: readonly Chapter[]; // the first one starts at 0
  readonly architecture: readonly Stage[];
  // The clips have no narration, so screen readers get the on-screen text instead.
  readonly transcript: string;
}

export interface SmallBuild {
  readonly title: string;
  readonly note: string;
  readonly language: string;
  readonly href: string;
}

export const projects: readonly Project[] = [
  {
    slug: "notebooklm",
    title: "Notebook LM",
    summary: "Ask a document questions and check every answer. Each reply lists the passages it used, and each passage opens in full.",
    tags: ["Node.js", "Express", "Pinecone", "MiniLM", "OpenRouter", "React"],
    repo: `${GITHUB}/Notebook-LM`,
    live: "https://rag-notebook-lm.netlify.app/",
    seconds: 20,
    chapters: [
      { at: 0, title: "Says who?", note: "The problem: an answer you can't check." },
      { at: 4, title: "Upload and index", note: "800-character chunks with a 150-character overlap, embedded on the server without an API key." },
      { at: 8, title: "Ask", note: "The question is rephrased twice, all three searches are merged, and a model keeps the best five passages." },
      { at: 12.5, title: "Open the source", note: "Every citation opens its passage, with its position in the file and match score." },
    ],
    architecture: [
      { name: "Upload", note: "PDF text extracted page by page" },
      { name: "Chunk and embed", note: "MiniLM runs locally, 384 dimensions" },
      { name: "Pinecone", note: "one namespace per document" },
      { name: "Search three ways", note: "the question plus two rephrasings" },
      { name: "Rerank", note: "one model call scores every candidate" },
      { name: "Answer", note: "temperature 0.1, only from those passages" },
    ],
    transcript:
      "How old must the President be? 35. Says who? A copy of the US Constitution is uploaded and split into 43 passages. The question is asked again: the President must be at least 35 years old, with five numbered sources. Source 2 opens on the sentence about the age of thirty five years. Article two. Every answer opens to the exact passage it came from. Ask your documents. PDF or text. Answers with their sources.",
  },
  {
    slug: "prism",
    title: "PRism",
    summary:
      "An AI code reviewer that argues with itself. One model proposes defects, a second tries to refute each one, and only the survivors are posted. Pull request code is never executed.",
    tags: ["TypeScript", "GitHub App", "Hono", "MongoDB", "Zod", "Vitest"],
    repo: `${GITHUB}/PRism`,
    live: "https://prism-demo-0cud.onrender.com",
    seconds: 25,
    chapters: [
      { at: 0, title: "A confident claim gets refuted", note: "The second model assumes each finding is wrong. If it isn't sure, the finding is dropped." },
      { at: 8.75, title: "Your key, your models", note: "Any OpenAI-compatible API works. Both models are tested before anything is saved." },
      { at: 13.75, title: "On every pull request", note: "A finding must name an input that fails, which filters out vague advice." },
      { at: 17.5, title: "Or before you push", note: "The same review runs on local changes from the command line." },
    ],
    architecture: [
      { name: "Trigger", note: "GitHub App, GitHub Action or CLI" },
      { name: "Diff", note: "read as untrusted text, never run" },
      { name: "Model one", note: "proposes defects, each with a failing input" },
      { name: "Model two", note: "tries to refute every one" },
      { name: "Filters", note: "severity, confidence, already posted" },
      { name: "Comment", note: "inline on the line, or in the summary" },
    ],
    transcript:
      "An AI reviewer was 90% sure: the code uses 4 spaces for indentation. A second one checked. Refuted: the code uses tabs for indentation, as shown on line 25. From a real PRism review of chalk/chalk #681. A code reviewer that argues with itself. Your key. Your models: OpenRouter, OpenAI, Groq, Together, or any OpenAI-compatible URL. On every pull request, as a GitHub App or Action: an off-by-one loop bound is flagged on line 14 of src/orders.ts with a suggested change. Or before you push, from the command line. Let it argue before it comments.",
  },
  {
    slug: "recruitai",
    title: "RecruitAI",
    summary:
      "Screens a pile of CVs against one job. It scores and ranks every candidate with reasons, questions its own shortlist, then writes the interview.",
    tags: ["Node.js", "Express", "PostgreSQL", "Server-Sent Events", "JWT", "React"],
    repo: `${GITHUB}/Recruitor-AI`,
    live: "https://frontend-rho-teal-32.vercel.app/",
    seconds: 22,
    chapters: [
      { at: 0, title: "Fifteen CVs, one opening", note: "Up to 50 PDF or DOCX files a batch, parsed into structured profiles." },
      { at: 4, title: "Scored live", note: "Eight candidates are scored at a time while progress streams to the browser." },
      { at: 7, title: "Ranked, with reasons", note: "Five scores per candidate, so a ranking can be questioned." },
      { at: 11, title: "It checks its own shortlist", note: "A second pass flags people just below the cut who deserve another look." },
      { at: 16, title: "The interview, written", note: "Twelve questions per candidate, aimed at their highlights and gaps." },
    ],
    architecture: [
      { name: "Job and CVs", note: "pasted text, PDF or DOCX" },
      { name: "Parse", note: "fast models turn them into profiles" },
      { name: "Score", note: "eight at a time, streamed with SSE" },
      { name: "Check the shortlist", note: "a separate pass over the ranking" },
      { name: "Model gateway", note: "Groq, Cerebras, Gemini, OpenRouter: next one if one fails" },
      { name: "PostgreSQL", note: "saved sessions behind JWT login" },
    ],
    transcript:
      "Fifteen CVs. One opening. Every one scored against the job. Ranked, with the reasons: the top candidate scores 96, with a category breakdown. Then it checks its own shortlist: a potential shortlist bias alert appears. Ranked 11th. Worth a second look. And it writes the interview: questions for that candidate. Rank them all. Then look again. All candidates are fictional demo data.",
  },
  {
    slug: "typeahead",
    title: "Search Typeahead",
    summary: "Suggestions on every keystroke from a distributed cache, with writes queued and batched. It is the system you can break at the top of this page.",
    tags: ["TypeScript", "Redis", "Kafka", "PostgreSQL", "Nginx", "Docker"],
    repo: `${GITHUB}/typeahead-system`,
    seconds: 20,
    chapters: [
      { at: 0, title: "Every keystroke, answered", note: "Ranked by all-time counts, or weighted towards recent searches." },
      { at: 8, title: "One ring, three cache nodes", note: "150 virtual nodes each, so losing one only moves its own keys." },
      { at: 12, title: "Searches queue, writes batch", note: "Kafka takes the search; a worker turns many into one multi-row write." },
      { at: 16, title: "One command", note: "Docker Compose starts all ten services." },
    ],
    architecture: [
      { name: "Nginx", note: "sends reads and writes to separate services" },
      { name: "Hash ring", note: "450 points pick the cache node" },
      { name: "Redis", note: "returns a hit, kept for five minutes" },
      { name: "PostgreSQL", note: "answers a miss and refills the cache" },
      { name: "Kafka", note: "queues every search" },
      { name: "Batch writer", note: "one upsert per 100 queries or 10 seconds" },
    ],
    transcript:
      "Typing t, th, the: the suggestions re-rank on every keystroke with real counts from the dataset. Every keystroke, answered. One search box, Redis, Kafka and Postgres behind it. One ring, three cache nodes. Searches queue, writes batch: searches go to the search-events Kafka topic and the batch writer turns 14 searches into one multi-row upsert. The whole stack, one command: docker compose up starts all ten services.",
  },
];

export const smallBuilds: readonly SmallBuild[] = [
  { title: "HTTP/1.1 server", note: "from raw TCP, without net/http", language: "Go", href: `${GITHUB}/http11-calculator` },
  { title: "HNSW vector search", note: "worked out from first principles", language: "Python", href: `${GITHUB}/Hierarchical-Navigable-Small-World-HSNW-` },
  { title: "Distributed cache", note: "thread-safe, with pluggable parts", language: "Java", href: `${GITHUB}/Distributed_Cache` },
  { title: "Rate limiter", note: "a proxy with swappable algorithms", language: "Java", href: `${GITHUB}/Rate_Limiter` },
];
