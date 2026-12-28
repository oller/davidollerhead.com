import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  replaceBlock,
  extractWorkBullets,
  escapeCell,
  renderProjectsTable,
} from "../scripts/sync-profile.ts";

describe("replaceBlock", () => {
  it("replaces content between markers, trims body, and preserves surrounding text", () => {
    const input = "Header\n<!-- INTRO:START -->\nold\n<!-- INTRO:END -->\nFooter";
    const result = replaceBlock(input, "INTRO", "  new intro  \n", "README.md");
    assert.equal(result, "Header\n<!-- INTRO:START -->\nnew intro\n<!-- INTRO:END -->\nFooter");
  });

  it("throws when start or end markers are missing", () => {
    assert.throws(
      () => replaceBlock("no markers here", "FOCUS", "body", "profile/README.md"),
      /Missing <!-- FOCUS:START --> \/ <!-- FOCUS:END --> markers in profile\/README\.md/,
    );
  });
});

describe("extractWorkBullets", () => {
  const siteUrl = "https://davidollerhead.com";

  it("extracts bullets under ## Work until the next heading and resolves relative links", () => {
    const nowMd = [
      "---",
      "title: Now",
      "---",
      "",
      "## Work",
      "",
      "- Relative md: [Mutation](notes/mutation-testing.md)  ",
      "- Dot-slash: [Projects](./projects/)",
      "- Root-relative: [Notes](/notes/)",
      "- Unchanged: [Web](https://example.com) [Mail](mailto:a@b.com) [Jump](#top)",
      "",
      "Paragraph inside Work is ignored.",
      "",
      "## Exploring",
      "",
      "- Should not be included",
    ].join("\r\n");

    const result = extractWorkBullets(nowMd, siteUrl);
    assert.equal(
      result,
      [
        "- Relative md: [Mutation](https://davidollerhead.com/notes/mutation-testing/)",
        "- Dot-slash: [Projects](https://davidollerhead.com/projects/)",
        "- Root-relative: [Notes](https://davidollerhead.com/notes/)",
        "- Unchanged: [Web](https://example.com) [Mail](mailto:a@b.com) [Jump](#top)",
      ].join("\n"),
    );
  });

  it("throws when ## Work section is missing", () => {
    assert.throws(
      () => extractWorkBullets("## Exploring\n- something", siteUrl),
      /Could not find '## Work' section/,
    );
  });

  it("throws when ## Work contains no bullets", () => {
    assert.throws(
      () => extractWorkBullets("## Work\n\nJust prose.\n\n## Next\n- other", siteUrl),
      /No bullets found under '## Work'/,
    );
  });
});

describe("escapeCell", () => {
  it("flattens newlines, escapes pipes, and trims whitespace", () => {
    assert.equal(escapeCell("  a | b\nc\r\nd  "), "a \\| b c d");
  });
});

describe("renderProjectsTable", () => {
  it("renders a Markdown table with escaped cells and dot-separated links", () => {
    const table = renderProjectsTable([
      {
        name: "tool | one",
        description: "Line one\nLine two",
        links: [
          { label: "Site", url: "https://example.com" },
          { label: "GitHub", url: "https://github.com/example/tool" },
        ],
      },
    ]);

    assert.equal(
      table,
      [
        "| Project | Description | Links |",
        "| :--- | :--- | :--- |",
        "| **tool \\| one** | Line one Line two | [Site](https://example.com) · [GitHub](https://github.com/example/tool) |",
      ].join("\n"),
    );
  });
});
