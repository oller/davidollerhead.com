import fs from "node:fs";
import path from "node:path";
import {
  EleventyHtmlBasePlugin,
  IdAttributePlugin,
  InputPathToUrlTransformPlugin,
} from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import schema from "@quasibit/eleventy-plugin-schema";
import sitemap from "@quasibit/eleventy-plugin-sitemap";
import Shiki from "@shikijs/markdown-it";
import markdownItLinkAttributes from "markdown-it-link-attributes";
import site from "./src/_data/site.js";

export default async function (eleventyConfig) {
  // Keep top-level registration: Eleventy 3 only records top-level addPlugin()
  // calls in this.plugins, so nested calls inside feedPlugin/rssPlugin do not
  // deduplicate and otherwise stack pathPrefix 4x on PR previews.
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.addPlugin(IdAttributePlugin);
  eleventyConfig.addPlugin(InputPathToUrlTransformPlugin);
  eleventyConfig.addPlugin(schema);
  eleventyConfig.addPlugin(sitemap, {
    lastModifiedProperty: "updated",
    sitemap: {
      hostname: site.url,
    },
  });
  const feedOptions = {
    collection: {
      name: "notes",
      limit: 0,
      sort: "descending",
    },
    templateData: {
      sitemap: {
        ignore: true,
      },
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

  // Minify HTML, CSS, and JS output in production builds
  if (process.env.ELEVENTY_RUN_MODE === "build") {
    const { minify: minifyHtml } = await import("html-minifier-terser");
    eleventyConfig.addTransform("htmlmin", (content, outputPath) => {
      if (outputPath?.endsWith(".html")) {
        return minifyHtml(content, {
          useShortDoctype: true,
          removeComments: true,
          collapseWhitespace: true,
          minifyCSS: true,
          minifyJS: true,
        });
      }
      return content;
    });

    const esbuild = await import("esbuild");
    eleventyConfig.on("eleventy.after", () =>
      esbuild.build({
        entryPoints: ["src/css/*.css", "src/js/*.js"],
        outdir: "_site",
        outbase: "src",
        minify: true,
      })
    );
  }

  const shikiPlugin = await Shiki({
    themes: {
      light: "catppuccin-latte",
      dark: "tokyo-night",
    },
    langs: ["js", "ts", "jsx", "tsx", "html", "css", "json", "bash", "yaml", "diff", "md"],
    fallbackLanguage: "text",
    defaultColor: "light-dark()",
    colorsRendering: "none",
  });
  const siteOrigin = new URL(site.url).origin;
  eleventyConfig.amendLibrary("md", (mdLib) => {
    mdLib.use(shikiPlugin);
    mdLib.use(markdownItLinkAttributes, {
      matcher(href) {
        if (!/^https?:\/\//i.test(href)) return false;
        try {
          return new URL(href).origin !== siteOrigin;
        } catch {
          return false;
        }
      },
      attrs: {
        target: "_blank",
        rel: "noopener noreferrer",
      },
    });
  });

  // Passthrough copy root static files and assets
  eleventyConfig.addPassthroughCopy({
    "CNAME": "CNAME",
    ".nojekyll": ".nojekyll",
    "src/favicon.svg": "favicon.svg",
  });
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");

  // Collection: notes sorted reverse-chronologically by date
  eleventyConfig.addCollection("notes", (collectionApi) => {
    return collectionApi
      .getFilteredByGlob("src/notes/*.md")
      .sort((a, b) => b.date - a.date);
  });

  // Date formatting filters (UTC so dates don't shift by timezone)
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return d.toLocaleDateString("en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  // Reading time estimate: ~230 wpm, typical adult silent reading of non-fiction
  eleventyConfig.addFilter("readingTime", (html) => {
    const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return `${Math.max(1, Math.ceil(words / 230))} min`;
  });

  eleventyConfig.addFilter("isoDate", (dateObj) => {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return d.toISOString().slice(0, 10);
  });

  // Extract clean Markdown from a source file for agent/LLM consumption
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
  eleventyConfig.addFilter("rawMarkdown", (rawInput = "") => {
    let md = rawInput;
    md = md.replace(/\{%\s*include\s+["']([^"']+)["']\s*%\}/g, (_, rel) => {
      const incPath = path.join("src/_includes", rel);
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
    md = md.replace(/\]\((?!https?:\/\/|\/|#)([^)]+?)\.md\)/g, `](${site.url}/$1/)`);
    return md.replace(/\n{3,}/g, "\n\n").trim();
  });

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
