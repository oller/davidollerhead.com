import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import site from "../src/_data/site.js";
import projects from "../src/_data/projects.js";

type BlockName = "INTRO" | "FOCUS" | "PROJECTS";

type SiteData = {
  author: string;
  role: string;
  url: string;
  company: {
    name: string;
    url: string;
  };
};

type ProjectLink = {
  label: string;
  url: string;
};

type Project = {
  name: string;
  description: string;
  links: readonly ProjectLink[];
};

type ProjectsData = {
  featured: Project;
  packages: readonly Project[];
};

const siteData: SiteData = site;
const projectsData: ProjectsData = projects;

export function replaceBlock(
  content: string,
  name: BlockName,
  body: string,
  filePath: string,
): string {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const pattern = new RegExp(`${start}[\\s\\S]*?${end}`);
  if (!pattern.test(content)) {
    throw new Error(`Missing ${start} / ${end} markers in ${filePath}`);
  }
  return content.replace(pattern, `${start}\n${body.trim()}\n${end}`);
}

export function extractWorkBullets(nowMarkdown: string, siteUrl: string): string {
  const lines = nowMarkdown.replace(/\r\n/g, "\n").split("\n");
  const startIndex = lines.findIndex((line) => line.trim() === "## Work");
  if (startIndex === -1) {
    throw new Error("Could not find '## Work' section in src/now.md");
  }

  const sectionLines: string[] = [];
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
      line.replace(/\]\((?!https?:\/\/|mailto:|#)([^)]+)\)/g, (_: string, href: string) => {
        const clean = href.replace(/^\.?\//, "").replace(/\.md$/, "/");
        return `](${siteUrl}/${clean})`;
      }),
    )
    .join("\n");
}

export function escapeCell(text: string): string {
  return text.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
}

export function renderProjectsTable(items: readonly Project[]): string {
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

async function syncProfile(readmePath: string): Promise<void> {
  const nowMarkdown = await readFile(resolve("src/now.md"), "utf8");
  const intro = `**${siteData.author}** - ${siteData.role} at [${siteData.company.name}](${siteData.company.url}).`;
  const focus = extractWorkBullets(nowMarkdown, siteData.url);
  const projectsTable = renderProjectsTable([projectsData.featured, ...projectsData.packages]);

  const resolvedReadmePath = resolve(readmePath);
  let readme = await readFile(resolvedReadmePath, "utf8");
  const eol = readme.includes("\r\n") ? "\r\n" : "\n";
  readme = readme.replace(/\r\n/g, "\n");
  readme = replaceBlock(readme, "INTRO", intro, readmePath);
  readme = replaceBlock(readme, "FOCUS", focus, readmePath);
  readme = replaceBlock(readme, "PROJECTS", projectsTable, readmePath);

  await writeFile(resolvedReadmePath, readme.replace(/\n/g, eol), "utf8");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const readmePath: string | undefined = process.argv[2];
  if (!readmePath) {
    console.error("Usage: node scripts/sync-profile.ts <path-to-profile-README.md>");
    process.exit(1);
  } else {
    await syncProfile(readmePath);
  }
}
