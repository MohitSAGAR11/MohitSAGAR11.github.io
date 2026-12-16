import { describe, expect, test } from "vitest";
import { projects } from "@/content/projects";
import { skills } from "@/content/skills";
import { chapterIndexAt, chapterProgress, formatClock } from "./chapters";

const chapters = [{ at: 0 }, { at: 8.75 }, { at: 16 }];

describe("chapters", () => {
  test("finds the chapter playing at a time", () => {
    expect([0, 8.74, 8.75, 99].map((time) => chapterIndexAt(chapters, time))).toEqual([0, 0, 1, 2]);
  });

  test("measures progress, with the last chapter ending at the clip's end", () => {
    expect(chapterProgress(chapters, 2, 18, 20)).toBe(0.5);
    expect(chapterProgress(chapters, 1, 0, 20)).toBe(0);
    expect(chapterProgress(chapters, 0, 12, 20)).toBe(1);
  });

  test("formats times as minutes and seconds", () => {
    expect(formatClock(8.75)).toBe("0:08");
    expect(formatClock(65)).toBe("1:05");
  });
});

describe("project content", () => {
  test.each(projects)("$title has ordered chapters inside its video", ({ chapters: list, seconds }) => {
    const times = list.map((chapter) => chapter.at);
    expect(times[0]).toBe(0);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times.at(-1)).toBeLessThan(seconds);
  });

  test("skills only link to projects that are on the page", () => {
    const anchors = skills.flatMap((group) => group.skills.flatMap((skill) => skill.usedIn.map((link) => link.href)));
    const known = projects.map((project) => `#${project.slug}`);
    expect(anchors.filter((href) => href.startsWith("#") && !known.includes(href))).toEqual([]);
  });
});
