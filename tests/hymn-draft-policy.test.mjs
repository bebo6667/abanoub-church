import { expect, test } from "bun:test";
import { canGenerateHymnDraft, createHymnYouTubeSearchUrl } from "../src/lib/api/hymn-draft-utils.ts";

test("only administrators and servants can generate a hymn draft", () => {
  expect(canGenerateHymnDraft(["admin"])).toBe(true);
  expect(canGenerateHymnDraft(["servant"])).toBe(true);
  expect(canGenerateHymnDraft(["deacon"])).toBe(false);
});

test("hymn education link opens YouTube search, not an unverified video", () => {
  const url = new URL(createHymnYouTubeSearchUrl("تين ثينو"));

  expect(`${url.origin}${url.pathname}`).toBe("https://www.youtube.com/results");
  expect(url.searchParams.get("search_query")).toContain("تين ثينو");
  expect(url.searchParams.has("v")).toBe(false);
});