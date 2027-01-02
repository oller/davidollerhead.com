import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  isExternalUrl,
  readableDate,
  readingTime,
  isoDate,
  rawMarkdown,
} from "../eleventy.config.js";

describe("isExternalUrl", () => {
  const origin = "https://site.example";

  it("returns true for external http and https URLs", () => {
    assert.equal(isExternalUrl("https://other.example/path", origin), true);
    assert.equal(isExternalUrl("http://other.example", origin), true);
    assert.equal(isExternalUrl("HTTPS://OTHER.EXAMPLE/page", origin), true);
  });

  it("returns false for same-origin URLs and true for subdomains or protocol mismatches", () => {
    assert.equal(isExternalUrl("https://site.example/", origin), false);
    assert.equal(isExternalUrl("https://site.example/notes/foo/", origin), false);
    assert.equal(isExternalUrl("https://sub.site.example/", origin), true);
    assert.equal(isExternalUrl("http://site.example/", origin), true);
  });

  it("defaults to the site origin matching CNAME", () => {
    const cname = fs.readFileSync(new URL("../CNAME", import.meta.url), "utf8").trim();
    assert.equal(isExternalUrl(`https://${cname}/notes/`), false);
    assert.equal(isExternalUrl("https://other.example/"), true);
  });

  it("returns false for relative, hash, non-http, and malformed URLs", () => {
    assert.equal(isExternalUrl("/notes/", origin), false);
    assert.equal(isExternalUrl("notes/mutation-testing.md", origin), false);
    assert.equal(isExternalUrl("#section", origin), false);
    assert.equal(isExternalUrl("mailto:hi@other.example", origin), false);
    assert.equal(isExternalUrl("https://[invalid", origin), false);
  });
});

describe("date filters", () => {
  it("formats Date objects and ISO strings in UTC with readableDate", () => {
    assert.equal(readableDate(new Date("2026-12-28T00:00:00Z")), "28 Dec 2026");
    assert.equal(readableDate("2026-01-05T23:59:59Z"), "5 Jan 2026");
  });

  it("formats Date objects and ISO strings as YYYY-MM-DD in UTC with isoDate", () => {
    assert.equal(isoDate(new Date("2026-11-23T00:00:00Z")), "2026-11-23");
    assert.equal(isoDate("2026-12-28T23:59:59Z"), "2026-12-28");
  });
});

describe("readingTime", () => {
  it("returns a 1 min minimum for empty or short HTML", () => {
    assert.equal(readingTime(""), "1 min");
    assert.equal(readingTime("<p>Hello world</p>"), "1 min");
  });

  it("strips HTML tags and counts words across adjacent elements", () => {
    const words = Array.from({ length: 230 }, (_, i) => `<span>w${i}</span>`).join("");
    assert.equal(readingTime(`<article>${words}</article>`), "1 min");
  });

  it("rounds up at the 230 WPM boundary", () => {
    const words230 = Array.from({ length: 230 }, () => "word").join(" ");
    const words231 = Array.from({ length: 231 }, () => "word").join(" ");
    assert.equal(readingTime(words230), "1 min");
    assert.equal(readingTime(words231), "2 min");
  });
});

describe("rawMarkdown", () => {
  let tmpDir;

  before(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "site-rawmd-"));
    fs.mkdirSync(path.join(tmpDir, "notes"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, "notes/demo.njk"),
      `<div>interactive</div>
<noscript>
  <p>Checks <code>a &gt;= 18</code> &amp; <code>b &lt; 10</code>:
  &larr; back &middot; next &rarr; &quot;quoted&quot; &#39;single&#39;.</p>
</noscript>`,
    );
    fs.writeFileSync(path.join(tmpDir, "notes/no-fallback.njk"), "<div>only js</div>");
    fs.writeFileSync(
      path.join(tmpDir, "notes/empty-fallback.njk"),
      "<noscript>   <span></span>  </noscript>",
    );
  });

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("replaces includes with plain-text <noscript> summaries and decodes HTML entities", () => {
    const input = 'Intro\n\n{% include "notes/demo.njk" %}\n\nOutro';
    const output = rawMarkdown(input, { includesDir: tmpDir, siteUrl: "https://example.com" });
    assert.equal(
      output,
      `Intro\n\n> Interactive walkthrough summary: Checks a >= 18 & b < 10: ← back · next → "quoted" 'single'.\n\nOutro`,
    );
  });

  it("removes missing, non-noscript, or empty-noscript includes and collapses excess blank lines", () => {
    const input = [
      "Before",
      "",
      "{% include 'notes/missing.njk' %}",
      "",
      '{% include "notes/no-fallback.njk" %}',
      "",
      '{% include "notes/empty-fallback.njk" %}',
      "",
      "After",
    ].join("\n");
    const output = rawMarkdown(input, { includesDir: tmpDir, siteUrl: "https://example.com" });
    assert.equal(output, "Before\n\nAfter");
  });

  it("rewrites relative .md and root-relative links to canonical URLs while preserving other links", () => {
    const input = [
      "[Rel](notes/mutation-testing.md)",
      "[Root](/notes/mutation-testing/)",
      "[Home](/)",
      "[Proto](//cdn.example.com/asset.js)",
      "[Ext](https://other.dev/doc.md)",
      "[Http](http://other.dev/doc.md)",
      "[Hash](#heading)",
      "[NonMd](notes/diagram.svg)",
    ].join("\n");
    const output = rawMarkdown(input, { includesDir: tmpDir, siteUrl: "https://example.com" });
    assert.equal(
      output,
      [
        "[Rel](https://example.com/notes/mutation-testing/)",
        "[Root](https://example.com/notes/mutation-testing/)",
        "[Home](https://example.com/)",
        "[Proto](//cdn.example.com/asset.js)",
        "[Ext](https://other.dev/doc.md)",
        "[Http](http://other.dev/doc.md)",
        "[Hash](#heading)",
        "[NonMd](notes/diagram.svg)",
      ].join("\n"),
    );
  });

  it("handles undefined or empty input", () => {
    assert.equal(rawMarkdown(), "");
    assert.equal(rawMarkdown("   \n\n  "), "");
  });
});
