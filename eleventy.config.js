import fs from "node:fs";
import path from "node:path";
import {
  EleventyHtmlBasePlugin,
  IdAttributePlugin,
  InputPathToUrlTransformPlugin,
} from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import Shiki from "@shikijs/markdown-it";
import markdownItLinkAttributes from "markdown-it-link-attributes";
import site from "./src/_data/site.js";

const READING_TIME_WPM = 230; // typical adult silent reading
const SITE_ORIGIN = new URL(site.url).origin;

// Basic HTML entities decoded by the rawMarkdown filter below
const htmlEntities = {
  "&gt;": ">",
  "&lt;": "<",
  "&amp;": "&",
  "&rarr;": "→",
  "&larr;": "←",
  "&middot;": "·",
  "&quot;": '"',
  "&#39;": "'",
};

export function isExternalUrl(href, siteOrigin = SITE_ORIGIN) {
  if (!/^https?:\/\//i.test(href)) return false;
  try {
    return new URL(href).origin !== siteOrigin;
  } catch {
    return false;
  }
}

// Date formatting filters (UTC so dates don't shift by timezone)
export function readableDate(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  return d.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function readingTime(html) {
  const words = html
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / READING_TIME_WPM))} min`;
}

export function isoDate(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  return d.toISOString().slice(0, 10);
}

// Cleans Eleventy's item.rawInput Markdown for src/llms-full.njk (/llms-full.txt).
// Why: serving source Markdown directly avoids converting rendered HTML back to Markdown,
// but rawInput bypasses Nunjucks templating and InputPathToUrlTransformPlugin.
// What it does:
// 1. Replaces {% include "..." %} tags (e.g. interactive partials) with a plain-text
//    blockquote extracted from the partial's <noscript> fallback.
// 2. Rewrites relative .md and root-relative links to full canonical URLs so they resolve from /llms-full.txt.
// 3. Collapses excess blank lines left behind by removed includes.
export function rawMarkdown(
  rawInput = "",
  { includesDir = "src/_includes", siteUrl = site.url } = {},
) {
  let md = rawInput;
  md = md.replace(/\{%\s*include\s+["']([^"']+)["']\s*%\}/g, (_, rel) => {
    const incPath = path.join(includesDir, rel);
    if (!fs.existsSync(incPath)) return "";
    const inc = fs.readFileSync(incPath, "utf8");
    const noscript = inc.match(/<noscript>([\s\S]*?)<\/noscript>/i);
    if (!noscript) return "";
    const text = noscript[1]
      .replace(/<[^>]+>/g, "")
      .replace(/&(?:gt|lt|amp|rarr|larr|middot|quot|#39);/g, (m) => htmlEntities[m] ?? m)
      .replace(/\s+/g, " ")
      .trim();
    return text ? `> Interactive walkthrough summary: ${text}` : "";
  });
  md = md.replace(/\]\((?!https?:\/\/|\/|#)([^)]+?)\.md\)/g, `](${siteUrl}/$1/)`);
  md = md.replace(/\]\(\/(?!\/)([^)]*)\)/g, `](${siteUrl}/$1)`);
  return md.replace(/\n{3,}/g, "\n\n").trim();
}

export default async function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.addPlugin(IdAttributePlugin);
  eleventyConfig.addPlugin(InputPathToUrlTransformPlugin);
  const feedOptions = {
    collection: {
      name: "notes",
      limit: 0,
      sort: "descending",
    },
    metadata: {
      language: "en",
      title: `${site.title} - Notes`,
      subtitle: site.description,
      base: `${site.url}/`,
      author: {
        name: site.author,
      },
    },
  };

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    ...feedOptions,
  });

  eleventyConfig.addPlugin(feedPlugin, {
    type: "json",
    outputPath: "/feed.json",
    ...feedOptions,
  });

  // Exclude draft pages from production builds (still visible during dev/serve)
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && process.env.ELEVENTY_RUN_MODE === "build") {
      return false;
    }
  });

  // Minify HTML, inline CSS (Lightning CSS), inline JS (Terser), JSON scripts, and SVGs in production builds
  if (process.env.ELEVENTY_RUN_MODE === "build") {
    const { minify: minifyHtml } = await import("html-minifier");
    eleventyConfig.addTransform("htmlmin", async function (content) {
      if (this.page.outputPath?.endsWith(".html")) {
        return minifyHtml(content, {
          preset: "comprehensive",
          removeOptionalTags: false,
          minifyURLs: false,
        });
      }
      return content;
    });
  }

  const shikiPlugin = await Shiki({
    themes: {
      light: "catppuccin-latte",
      dark: "tokyo-night",
    },
    langs: ["js", "ts", "jsx", "tsx", "html", "css", "json", "jinja", "bash", "yaml", "diff", "md"],
    fallbackLanguage: "text",
    defaultColor: "light-dark()",
    colorsRendering: "none",
  });
  eleventyConfig.amendLibrary("md", (mdLib) => {
    mdLib.use(shikiPlugin);
    mdLib.use(markdownItLinkAttributes, {
      matcher: (href) => isExternalUrl(href),
      attrs: {
        target: "_blank",
        rel: "noopener noreferrer",
      },
    });
  });

  // Passthrough copy root static files; CSS and JS are inlined into HTML
  eleventyConfig.addPassthroughCopy({
    CNAME: "CNAME",
    ".nojekyll": ".nojekyll",
    "src/favicon.svg": "favicon.svg",
  });
  eleventyConfig.addWatchTarget("src/css");
  eleventyConfig.addWatchTarget("src/js");
  eleventyConfig.addFilter("inlineAsset", (assetPath) =>
    fs.readFileSync(path.join("src", assetPath), "utf8"),
  );

  // Collection: notes sorted reverse-chronologically by date
  eleventyConfig.addCollection("notes", (collectionApi) => {
    return collectionApi.getFilteredByGlob("src/notes/*.md").sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("readingTime", readingTime);
  eleventyConfig.addFilter("isoDate", isoDate);
  eleventyConfig.addFilter("rawMarkdown", (rawInput) => rawMarkdown(rawInput));

  return {
    dir: {
      input: "src",
      output: "_site",
      layouts: "_includes/layouts",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
