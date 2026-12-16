import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const github = JSON.parse(readFileSync("src/content/github.json", "utf8")) as { stats: { mergedPrs: number } };

test.describe("home page", () => {
  test("hero headline has a single readable accessible name", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Backends that hold up. AI that checks itself.");
  });

  test("hero headline becomes visible after the intro", async ({ page }) => {
    await page.goto("/");
    const firstWord = page.locator("#hero-heading .word").first();
    await expect(firstWord).toBeVisible({ timeout: 6000 });
  });

  test("renders without console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/", { waitUntil: "networkidle" });
    expect(errors).toEqual([]);
  });

  test("dock link scrolls to its section and marks it current", async ({ page, isMobile }) => {
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const nav = page.getByRole("navigation", { name: "Sections" });
    await nav.getByRole("link", { name: "Work" }).click();
    await expect(page.locator("#work-heading")).toBeInViewport({ timeout: 5000 });
    await expect(nav.getByRole("link", { name: "Work" })).toHaveAttribute("aria-current", "true", { timeout: 5000 });
    if (isMobile) await expect(nav.getByRole("link", { name: "Index" })).toBeHidden();
  });

  test("every new-tab link is isolated from the opener", async ({ page }) => {
    await page.goto("/");
    const unsafe = await page.locator('a[target="_blank"]').evaluateAll((links) =>
      links.filter((link) => !(link.getAttribute("rel") ?? "").includes("noopener")).map((link) => link.getAttribute("href")),
    );
    expect(unsafe).toEqual([]);
  });

  test("bug trails link to the real issue and pull request", async ({ page }) => {
    await page.goto("/");
    const trail = page.locator("[data-trail]").first();
    // Trail steps reveal on scroll; hidden elements have no accessible role.
    await trail.scrollIntoViewIfNeeded();
    await expect(trail.getByRole("link", { name: /Issue #133/ })).toHaveAttribute("href", "https://github.com/hyperjump-io/json-schema/issues/133");
    await expect(trail.getByRole("link", { name: /PR #134/ })).toHaveAttribute("href", "https://github.com/hyperjump-io/json-schema/pull/134");
  });

  test("keyboard can reach links in sections that have not been revealed yet", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is a desktop concern");
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const issueLink = page.locator("[data-trail]").first().locator("a").first();
    // Still above the reveal trigger: must already be focusable, and visible once focused.
    await issueLink.focus();
    await expect(issueLink).toBeFocused();
    await expect(issueLink).toHaveCSS("opacity", "1");
  });

  test("projects are listed in the chosen order", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#work article h3")).toHaveText(["Notebook LM", "PRism", "RecruitAI", "Search Typeahead"]);
  });

  test("a chapter jumps the video, and pausing holds after scrolling away", async ({ page }) => {
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const project = page.locator("#prism");
    const video = project.locator("video");
    await project.getByRole("button", { name: /On every pull request/ }).click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(13.75);
    await expect(project.getByRole("button", { name: /On every pull request/ })).toHaveAttribute("aria-current", "true");
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
    await expect(video).toBeInViewport({ ratio: 0.6 }); // also on phones, where it scrolls away from its chapters

    await project.getByRole("button", { name: "Pause the PRism demo" }).click();
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await video.scrollIntoViewIfNeeded();
    await expect(project.getByRole("button", { name: "Play the PRism demo" })).toBeVisible();
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  });

  test("sound turns off once a video leaves the screen", async ({ page }) => {
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const project = page.locator("#notebooklm");
    const isMuted = () => project.locator("video").evaluate((v: HTMLVideoElement) => v.muted);
    await project.getByRole("button", { name: "Sound on" }).click();
    expect(await isMuted()).toBe(false);
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await expect.poll(isMuted).toBe(true);
  });

  test("a project switches between its demo and its architecture", async ({ page }) => {
    await page.goto("/");
    const project = page.locator("#typeahead");
    await project.getByRole("button", { name: "architecture" }).click();
    await expect(project.getByText("450 points pick the cache node")).toBeVisible();
    await expect(project.locator("video")).toBeHidden();
    await project.getByRole("button", { name: "demo", exact: true }).click();
    await expect(project.locator("video")).toBeVisible();
  });

  test("open source stats end on their real values", async ({ page }) => {
    await page.goto("/");
    const merged = page.locator("#open-source [data-count]").first();
    await expect(merged).toHaveText(String(github.stats.mergedPrs), { timeout: 6000 });
    await expect(merged).toHaveCSS("opacity", "1");
  });

  test("killing a cache node moves its keys, and restarting brings them back", async ({ page }) => {
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const demo = page.getByRole("group", { name: "Interactive model of a distributed cache" });

    await demo.getByRole("button", { name: /Redis-B.*Kill/ }).click();
    await expect(demo.getByRole("button", { name: /Redis-B\s*, 0 keys\. Restart/ })).toBeVisible();
    await expect(demo.getByText("Keys moved")).toBeVisible();

    await demo.getByRole("button", { name: /Redis-B.*Restart/ }).click();
    await expect(demo.getByRole("button", { name: /Redis-B\s*, [1-9]\d* keys\. Kill/ })).toBeVisible();
  });

  test("typing suggests words and a search goes through the queue", async ({ page }) => {
    await page.goto("/");
    await page.locator("html[data-intro='done']").waitFor({ timeout: 6000 });
    const demo = page.getByRole("group", { name: "Interactive model of a distributed cache" });
    const input = demo.getByRole("textbox", { name: "Search term" });

    await input.fill("redi");
    await expect(demo.getByRole("list", { name: "Suggestions" }).getByRole("button", { name: /^redis/ })).toBeVisible();
    await input.press("Enter");
    await expect(demo.getByText("1 queued")).toBeVisible();
    await expect(demo.getByText(/Batch writer: 1 search in one upsert/).first()).toBeVisible({ timeout: 6000 });
    await expect(input).toHaveValue("redi"); // the self-running demo has let go
  });

  for (const width of [320, 390, 768, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows everything immediately and skips the preloader", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".preloader")).toBeHidden();
    const hidden = await page
      .locator(".word, [data-reveal-item], [data-step], [data-count]")
      .evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).opacity === "0").length);
    expect(hidden).toBe(0);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all content is readable", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#hero-heading .word").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "PRism" })).toBeVisible();
    await expect(page.locator(".preloader")).toBeHidden();
  });
});
