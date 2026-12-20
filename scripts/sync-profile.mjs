import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import site from "../src/_data/site.js";
import projects from "../src/_data/projects.js";

const readmePath = process.argv[2];
if (!readmePath) {
  console.error("Usage: node scripts/sync-profile.mjs <path-to-profile-README.md>");
  process.exit(1);
}

function replaceBlock(content, name, body) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const pattern = new RegExp(`${start}[\\s\\S]*?${end}`);
  if (!pattern.test(content)) {
    throw new Error(`Missing ${start} / ${end} markers in ${readmePath}`);
  }
  return content.replace(pattern, `${start}\n${body.trim()}\n${end}`);
}

function extractWorkBullets(nowMarkdown) {
  const lines = nowMarkdown.replace(/\r\n/g, "\n").split("\n");
  const startIndex = lines.findIndex((line) => line.trim() === "## Work");
  if (startIndex === -1) {
    throw new Error("Could not find '## Work' section in src/now.md");
  }

  const sectionLines = [];
  for (let i = startIndex + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) break;
    sectionLines.push(lines[i]);
  }

  const bullets = sectionLines
    .map((line) => line.trimEnd())
    .filter((line) => line.startsWith("- "));

  if (bullets.length === 0) {
    throw new Error("No bullets found under '## Work' in src/now.md");
  }

  // Resolve relative links (e.g. notes/foo.md or /notes/foo/) to absolute site URLs
  return bullets
    .map((line) =>
      line.replace(/\]\((?!https?:\/\/|mailto:|#)([^)]+)\)/g, (_, href) => {
        const clean = href.replace(/^\.?\//, "").replace(/\.md$/, "/");
        return `](${site.url}/${clean})`;
      }),
    )
    .join("\n");
}

function renderProjectsTable() {
  const items = [projects.featured, ...projects.packages];
  const escapeCell = (text) => text.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();

  const rows = items.map((item) => {
    const desc = escapeCell(item.description);
    const links = item.links.map((link) => `[${link.label}](${link.url})`).join(" · ");
    return `| **${escapeCell(item.name)}** | ${desc} | ${links} |`;
  });

  return [
    "| Project | Description | Links |",
    "| :--- | :--- | :--- |",
    ...rows,
  ].join("\n");
}

const nowMarkdown = await readFile(resolve("src/now.md"), "utf8");
const intro = `**${site.author}** - ${site.role} at [${site.company.name}](${site.company.url}).`;
const focus = extractWorkBullets(nowMarkdown);
const projectsTable = renderProjectsTable();

let readme = await readFile(resolve(readmePath), "utf8");
const eol = readme.includes("\r\n") ? "\r\n" : "\n";
readme = readme.replace(/\r\n/g, "\n");
readme = replaceBlock(readme, "INTRO", intro);
readme = replaceBlock(readme, "FOCUS", focus);
readme = replaceBlock(readme, "PROJECTS", projectsTable);

await writeFile(resolve(readmePath), readme.replace(/\n/g, eol), "utf8");
