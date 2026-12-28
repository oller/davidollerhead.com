import { describe, it } from "node:test";
import assert from "node:assert/strict";
import eleventyComputed from "../src/_data/eleventyComputed.js";

const site = {
  title: "David Ollerhead",
  description: "David Ollerhead - Front End Technical Lead",
  url: "https://davidollerhead.com",
};

describe("eleventyComputed", () => {
  it("uses page title for non-home pages", () => {
    const data = { site, title: "Notes", isHome: false };
    assert.equal(eleventyComputed.metaTitle(data), "Notes");
    assert.equal(eleventyComputed.documentTitle(data), "Notes - David Ollerhead");
  });

  it("falls back to site.title on the home page even when title is set", () => {
    const data = { site, title: "Home", isHome: true };
    assert.equal(eleventyComputed.metaTitle(data), site.title);
    assert.equal(eleventyComputed.documentTitle(data), site.title);
  });

  it("falls back to site.title when page title is missing", () => {
    const data = { site };
    assert.equal(eleventyComputed.metaTitle(data), site.title);
    assert.equal(eleventyComputed.documentTitle(data), site.title);
  });

  it("prefers page description and falls back to site.description", () => {
    assert.equal(
      eleventyComputed.metaDescription({ site, description: "Custom summary" }),
      "Custom summary",
    );
    assert.equal(eleventyComputed.metaDescription({ site, description: "" }), site.description);
    assert.equal(eleventyComputed.metaDescription({ site }), site.description);
  });

  it("builds canonicalUrl from site.url and page.url, or returns undefined", () => {
    assert.equal(
      eleventyComputed.canonicalUrl({ site, page: { url: "/notes/foo/" } }),
      "https://davidollerhead.com/notes/foo/",
    );
    assert.equal(eleventyComputed.canonicalUrl({ site, page: {} }), undefined);
    assert.equal(eleventyComputed.canonicalUrl({ site }), undefined);
  });
});
