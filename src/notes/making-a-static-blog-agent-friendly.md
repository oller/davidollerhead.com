---
title: Making a static blog agent-friendly
date: 2026-12-26
description: How I optimised this Eleventy site so AI agents can discover, read, and cite it whilst opting out of training crawlers.
draft: true
templateEngineOverride: md
---

When you publish a blog post now, there's a good chance a decent chunk of your readers are never going to directly view it in a browser.

Instead, an agent fetches the page on someone's behalf to research a topic, summarise a post, or pull a reference. Static blogs already have a head start here because they serve plain HTML with no client-side hydration wall to fight through. While building out this site in [Eleventy](https://www.11ty.dev/), I wanted to see what's actually worth adding on top of that without turning a small personal site into a pile of plugins.

So, what actually makes a static blog agent-friendly?

## The basics still matter most

Before reaching for anything AI-specific, the ordinary web fundamentals do most of the work:

- **Semantic, static HTML.** Landmarks like `<main>`, `<article>`, and `<header>`, along with proper dates via `<time datetime="2026-12-26">`, tell any parser what's what without forcing it to guess from CSS classes.
- **No-JS fallbacks for interactive bits.** Most agent fetchers don't execute JavaScript. My [mutation testing note](/notes/mutation-testing/) has a small interactive walkthrough, so the partial includes a `<noscript>` summary with the actual outcome. Whether someone reads it without JS, with a screen reader, or through an agent, they still get the full picture.
- **Atom and JSON feeds.** Using `@11ty/eleventy-plugin-rss`, the site outputs both `/feed.xml` and a [JSON Feed](https://www.jsonfeed.org/) (`/feed.json`), wired up with `<link rel="alternate">` in `<head>`. Feeds are still one of the cleanest ways for automated consumers to spot new posts, and JSON Feed is trivial for a script or agent to parse.

## Letting agents browse without letting them train

The main policy call to make is separating **browsing** from **training**. AI search and citation bots fetch your pages when a user asks a question and link back to you. I want those in. Training crawlers scrape your writing into base model weights, which I'd rather opt out of.

In `src/robots.njk`, I handle this in two ways: a `Content-Signal` directive from [contentsignals.org](https://contentsignals.org/) that states usage intent (`search=yes, ai-input=yes, ai-train=no`), plus explicit `Allow` and `Disallow` rules for the main search and training crawlers.

```jinja
---
permalink: /robots.txt
eleventyExcludeFromCollections: true
---
# Allow general search and AI search/citation bots; opt out of AI model training crawlers.
# Content Signals: https://contentsignals.org/
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

# AI search & citation bots
User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

# AI training crawlers
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Google-Extended
Disallow: /

Sitemap: {{ site.url }}/sitemap.xml
```

`eleventyExcludeFromCollections: true` keeps it out of site listings, and `{{ site.url }}` comes straight from `src/_data/site.js`.

To be realistic about it, `robots.txt` is an honour system, not a guarantee. The reputable providers respect it and scrapers that ignore standards won't. Still, stating clearly what you allow (both by intent and by crawler) is a much better starting point than leaving it ambiguous.

## Serving Markdown with `llms.txt`

If an agent fetches a normal HTML page, it has to wade through your nav, footer, inline CSS, theme toggle script, and SVGs before it gets to the words you actually wrote. The [`llms.txt`](https://llmstxt.org/) spec keeps it simple: put predictable, clean Markdown at the root of your site.

This site ships both variants:

- **`/llms.txt`** is a small directory (around 2.5 KB) with a short bio, links to key pages and projects, and every published note with its title, URL, and summary. An agent can scan it quickly and decide what's worth opening.
- **`/llms-full.txt`** bundles the full Markdown of `/now`, `/projects`, and every published note into one file (roughly 23 KB right now, so it drops into a single context window easily).

Adoption across crawlers is still patchy, so I wouldn't rely on `llms.txt` instead of good HTML or a sitemap. The nice part on a static site is that generating it costs basically nothing at build time, and it's already handy for coding agents, research workflows, and anyone pasting a URL into a prompt.

`src/llms.njk` pulls from the same `site`, `projects`, and `collections.notes` data as the rest of the site, so new notes show up automatically:

```jinja
---
permalink: /llms.txt
eleventyExcludeFromCollections: true
---
# {{ site.title }}

> {{ site.role }} at {{ site.company.name }}. Personal site with a /now page, /projects, and technical notes on front-end engineering, architecture, and agentic workflows.

## Notes
{% for note in collections.notes %}
- [{{ note.data.title }}]({{ site.url }}{{ note.url }}): {{ note.data.description }}
{%- endfor %}

## Optional

- [Full site content (llms-full.txt)]({{ site.url }}/llms-full.txt): Complete Markdown text of /now, /projects, and all published notes in a single file.
- [Atom feed]({{ site.url }}/feed.xml): Syndication feed of published notes.
- [JSON feed]({{ site.url }}/feed.json): JSON syndication feed of published notes.
```

For `src/llms-full.njk`, rather than converting rendered HTML back into Markdown, I read Eleventy's `item.rawInput` (the original Markdown source before templating) and pass it through a small `rawMarkdown` filter in `eleventy.config.js`:

```jinja
{%- for note in collections.notes %}

---

## {{ note.data.title }}

URL: {{ site.url }}{{ note.url }}
Published: {{ note.date | isoDate }}
{% if note.data.description -%}
Summary: {{ note.data.description }}
{% endif %}
{{ note.rawInput | rawMarkdown | safe }}
{%- endfor %}
```

The filter handles two small quirks that pop up as soon as you expose source Markdown directly:

1. **Template includes.** A Nunjucks `include` pointing at an interactive partial is meaningless in plain text. When `rawMarkdown` sees one, it reads the file under `src/_includes/`, grabs its `<noscript>` text, decodes basic HTML entities, and turns it into a Markdown blockquote (`> Interactive walkthrough summary: ...`).
2. **Relative `.md` links.** Eleventy's `InputPathToUrlTransformPlugin` rewrites internal `.md` links in HTML builds, but `rawInput` skips that pass. The filter converts them to full canonical URLs.

Drafts stay out of both files automatically because an Eleventy preprocessor returns `false` when `data.draft` is set in production builds.

## Structured metadata with JSON-LD

Semantic HTML tells a reader how a page is structured; [Schema.org](https://schema.org/) JSON-LD gives search engines and retrieval pipelines typed facts about what it actually is. Instead of leaving a parser to infer the author, headline, date, and parent site, you pass it a small `@graph`:

- A `Person` node with a stable `@id` (`#person`), pulling in `jobTitle`, `worksFor`, and `sameAs` links to GitHub and LinkedIn (the JSON-LD counterpart to `rel="me"` in the footer).
- A `WebSite` node with its own `@id` (`#website`), pointing back to `#person`.
- A `BlogPosting` node for notes (with `headline`, `datePublished`, and `dateModified`), or a `WebPage` node for everything else (emitting `dateModified` whenever `updated` is set, so freshness stays lined up with `sitemap.xml`).

I used a plugin for this at first, then dropped it in favour of a small Nunjucks partial (`src/_includes/json-ld.njk`). For a personal site, a template you can read in ten seconds beats maintaining another dependency:

```jinja
{%- set person = {
  "@type": "Person",
  "@id": personId,
  name: site.author,
  url: site.url + "/",
  jobTitle: site.role,
  worksFor: { "@type": "Organization", name: site.company.name, url: site.company.url },
  sameAs: site.sameAs
} -%}
{%- if isNote -%}
  {%- set entity = {
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl },
    url: canonicalUrl,
    isPartOf: { "@id": websiteId },
    headline: metaTitle,
    description: metaDescription,
    inLanguage: "en",
    author: { "@id": personId },
    datePublished: page.date | isoDate,
    dateModified: (updated or page.date) | isoDate
  } -%}
{%- endif -%}
<script type="application/ld+json">{{ { "@context": "https://schema.org", "@graph": [person, website, entity] } | dump | replace("</", "<\\/") | safe }}</script>
```

`note.njk` sets `isNote: true`, which flips both Open Graph (`og:type: article`) and JSON-LD (`BlogPosting`) together. The shared fields (`metaTitle`, `metaDescription`, `canonicalUrl`) come from `src/_data/eleventyComputed.js` so `<title>`, Open Graph, canonical links, and JSON-LD stay in sync. Piping through `| replace("</", "<\\/")` stops a stray `</script>` inside a title or description from breaking out of the tag, and `base.njk` skips the whole block on `/404.html`.

## Sitemaps still pull their weight

`sitemap.xml` isn't exciting, and it's still one of the most useful files on the site. Traditional crawlers and AI search bots both use it to pick up new URLs without relying on link discovery alone, and `<lastmod>` tells them what has genuinely changed.

Again, no plugin needed. The whole `src/sitemap.njk` template is 19 lines:

```jinja
---
permalink: /sitemap.xml
eleventyExcludeFromCollections: true
---
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{%- for item in collections.all %}
{%- if item.url and item.outputPath and item.outputPath.endsWith(".html") %}
  <url>
    <loc>{{ site.url }}{{ item.url }}</loc>
    {%- if item.data.updated %}
    <lastmod>{{ item.data.updated | isoDate }}</lastmod>
    {%- elif item.data.isNote and item.date %}
    <lastmod>{{ item.date | isoDate }}</lastmod>
    {%- endif %}
  </url>
{%- endif %}
{%- endfor %}
</urlset>
```

Checking `item.outputPath.endsWith(".html")` keeps feeds, `humans.txt`, and `llms.txt` out of the sitemap, while `src/404.md` opts out with `eleventyExcludeFromCollections: true`. Pages like `/now/` set an explicit `updated` date, and notes fall back to `item.date`.

## Where you can take it further

Auditing this site while writing it up turned up a few sensible next steps depending on how far you want to push things:

- **Per-page `.md` endpoints.** The `llms.txt` spec also suggests publishing individual Markdown files (like `/notes/<slug>.md`) paired with `<link rel="alternate" type="text/markdown">`. On hosts that let you inspect request headers (such as Cloudflare), you can even serve Markdown via `Accept: text/markdown` content negotiation; on GitHub Pages, static `.md` siblings are the practical option.
- **Keep crawler rules current.** It's worth explicitly naming user-triggered fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) alongside search bots, and keeping an eye on newer training crawlers (`Applebot-Extended`, `Bytespider`). If you care about formal EU text-and-data-mining opt-outs, `/.well-known/tdmrep.json` pairs neatly with `robots.txt` and `Content-Signal`.

None of this is magic, and most of it turns out to be the same disciplined web engineering we were supposed to be doing anyway: clean HTML, proper fallbacks, one source of truth for metadata, and a clear policy on how crawlers should use what you write. Set those up once, keep the plugin count low, and let your static build take care of the rest.
