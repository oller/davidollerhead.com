import {
  EleventyHtmlBasePlugin,
  IdAttributePlugin,
  InputPathToUrlTransformPlugin,
} from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import Shiki from "@shikijs/markdown-it";
import site from "./src/_data/site.json" with { type: "json" };

export default async function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.addPlugin(IdAttributePlugin);
  eleventyConfig.addPlugin(InputPathToUrlTransformPlugin);
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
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
  });

  // Exclude draft pages from production builds (still visible during dev/serve)
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && process.env.ELEVENTY_RUN_MODE === "build") {
      return false;
    }
  });

  const shikiPlugin = await Shiki({
    themes: {
      light: "catppuccin-latte",
      dark: "tokyo-night",
    },
    defaultColor: "light-dark()",
    colorsRendering: "none",
  });
  eleventyConfig.amendLibrary("md", (mdLib) => {
    mdLib.use(shikiPlugin);
  });

  // Passthrough copy root static files and assets
  eleventyConfig.addPassthroughCopy({ "CNAME": "CNAME", ".nojekyll": ".nojekyll" });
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

  const toIsoDate = (dateObj) => {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    return d.toISOString().slice(0, 10);
  };

  eleventyConfig.addFilter("isoDate", toIsoDate);

  eleventyConfig.addFilter("jsonLd", (page, data) => {
    if (!page?.url || page.url === "/404.html") return "";
    const siteMeta = data.site;
    const canonicalUrl = `${siteMeta.url}${page.url}`;
    const personId = `${siteMeta.url}/#person`;
    const websiteId = `${siteMeta.url}/#website`;
    const person = {
      "@type": "Person",
      "@id": personId,
      name: siteMeta.author,
      url: siteMeta.url,
      jobTitle: siteMeta.jobTitle,
      worksFor: {
        "@type": "Organization",
        name: siteMeta.employer,
      },
      sameAs: siteMeta.sameAs,
    };

    let payload;
    if (data.isHome) {
      payload = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": websiteId,
            url: `${siteMeta.url}/`,
            name: siteMeta.title,
            description: siteMeta.description,
            author: { "@id": personId },
          },
          person,
        ],
      };
    } else if (data.schemaType === "BlogPosting") {
      payload = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: data.title,
        description: data.description || siteMeta.description,
        url: canonicalUrl,
        datePublished: toIsoDate(page.date),
        mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl },
        author: person,
        publisher: {
          "@type": "Person",
          "@id": personId,
          name: siteMeta.author,
          url: siteMeta.url,
        },
      };
    } else {
      payload = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: data.title || siteMeta.title,
        description: data.description || siteMeta.description,
        url: canonicalUrl,
        ...(data.updated ? { dateModified: toIsoDate(data.updated) } : {}),
        isPartOf: { "@id": websiteId },
        author: { "@id": personId },
      };
    }

    return JSON.stringify(payload).replace(/</g, "\\u003c");
  });

  return {
    dir: {
      input: "src",
      output: "_site",
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
