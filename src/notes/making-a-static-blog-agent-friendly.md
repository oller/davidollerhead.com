---
title: Making this 11ty static blog agent-friendly
date: 2026-12-28
description: How I optimised this Eleventy site so AI agents can discover, read, and cite it whilst opting out of training crawlers.
templateEngineOverride: md
---

When you publish a blog post now, there's a good chance a decent chunk of your readers will not view it in a browser, nor will they be human.

Instead, an agent fetches the page on someone's behalf to research a topic, summarise a post, or pull a reference. In practice, that splits into two very different readers: consumer AI search engines (ChatGPT Search, Perplexity, Google AI Overviews), which behave a lot like traditional search pipelines, and coding or research agents that interrogate a site directly. Static blogs already have a head start with both because they serve plain HTML with no client-side hydration. While building out this site in [Eleventy](https://www.11ty.dev/), I wanted to see what's actually worth adding on top of that - and what the data says really makes a difference - without turning a small personal site into a pile of plugins.

So, what actually makes a static blog agent-friendly?

## The basics still matter the most

Before reaching for anything AI-specific, classic web fundamentals do most of the work:

- **Semantic, static HTML.** Landmarks like `<main>`, `<article>`, and `<header>`, along with proper dates via `<time datetime="2026-12-26">`, tell any parser what's what without forcing it to guess from CSS classes.
- **No-JS fallbacks for interactive bits.** A [Vercel and MERJ study of AI crawlers](https://vercel.com/blog/the-rise-of-the-ai-crawler) found that outside of Googlebot and Applebot, major AI fetchers (OpenAI, Anthropic, Perplexity) do not execute client-side JavaScript at all, even when they download `.js` files. My [mutation testing note](/notes/mutation-testing/) has a small interactive walkthrough, so the partial includes a `<noscript>` summary with the actual outcome. Whether someone reads it without JS, with a screen reader, or through an agent, they still get the full picture.
- **Atom and JSON feeds.** Using [`@11ty/eleventy-plugin-rss`](https://www.11ty.dev/docs/plugins/rss/), the site outputs both `/feed.xml` and a [JSON Feed](https://www.jsonfeed.org/) (`/feed.json`), wired up with `<link rel="alternate">` in `<head>`. Mainstream AI search bots mostly stick to HTML and sitemaps, but feeds are still a clean freshness signal for aggregators, scripts, and custom agent tooling, and JSON Feed is trivial to parse.

## Defining your crawler policy

The main policy call to make is separating **search and browsing** from **training**. AI search indexers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) and user-triggered fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) pull pages to answer questions and link back to you. I want those in. Training crawlers scrape your writing into base model weights, which I'd rather opt out of.

Enter good ol' `robots.txt`, or in the case of our 11ty setup, the template that creates this - `src/robots.njk`. In this file we can set some values which should inform bots/agents how to treat our content. In the example of this site, I handle this in two ways: a `Content-Signal` directive from [contentsignals.org](https://contentsignals.org/) that states usage intent (`search=yes, ai-input=yes, ai-train=no`), plus explicit `Allow` and `Disallow` groups separating search indexers, user-triggered fetchers, and training crawlers.

```twig
---
permalink: /robots.txt
eleventyExcludeFromCollections: true
---
# Allow general search, AI search, and user-triggered fetchers; opt out of AI training crawlers.
# Content Signals: https://contentsignals.org/
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

# AI search indexers
User-agent: OAI-SearchBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
Allow: /

# User-triggered AI fetchers
User-agent: ChatGPT-User
User-agent: Claude-User
User-agent: Perplexity-User
Allow: /

# AI training crawlers
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: CCBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Meta-ExternalAgent
Disallow: /

Sitemap: {{ site.url }}/sitemap.xml
```

`eleventyExcludeFromCollections: true` keeps it out of site listings, and `{{ site.url }}` is a `const` which comes straight from `src/_data/site.js`.

It's worth being realistic about what this buys you. `robots.txt` is an honour system, and compliance has been slipping: [TollBit's State of the Bots report](https://tollbit.com/state-of-the-bots/q3-q4-2025/) tracked AI crawler bypasses climbing to around 30% in late 2025 (driven heavily by user-triggered RAG fetchers), and Cloudflare [documented Perplexity rotating user agents and networks](https://blog.cloudflare.com/perplexity-is-using-stealth-undeclared-crawlers-to-evade-website-no-crawl-directives/) to work around crawl blocks. `Content-Signal` is newer still and not yet enforced by major parsers on its own, which is why the explicit `Disallow` rules still do the heavy lifting. If you're publishing content publicly on the internet, it's probably safe to assume someone is scraping it anyway - stating clearly what you allow is still a much better baseline than leaving it ambiguous.

## Serving Markdown with `llms.txt`

If an agent fetches a normal HTML page, it has to wade through your nav, footer, inline CSS, theme toggle script, and SVGs before it gets to the words you actually wrote. The [`llms.txt`](https://llmstxt.org/) spec keeps it simple - place markdown at the root of your site.

This site ships both variants:

- **`/llms.txt`** is a small directory (around 2.5 KB) with a short bio, links to key pages and projects, and every published note with its title, URL, and summary. An agent can scan it quickly and decide what's worth opening.
- **`/llms-full.txt`** bundles the full Markdown of `/now`, `/projects`, and every published note into one file (roughly 23 KB right now, so it drops into a single context window easily).

The data here draws a clear line between AI search and direct agent use. For consumer AI search, `llms.txt` barely registers: [Ahrefs found](https://ahrefs.com/blog/llmstxt-study/) that 97% of `llms.txt` files across 137,000 domains received zero AI crawler requests. Where it actually pays off is coding and research agents exploring a site directly. [Mintlify's agent benchmark](https://www.mintlify.com/blog/llms-txt-agent-benchmark) found that while agents got similar accuracy on HTML and Markdown, a linked `llms.txt` stopped them guessing paths and cut dead-URL 404s and wasted tokens sharply. On a static site, generating both files costs basically nothing at build time, so it's an easy win for anyone pointing an agent at your site - just don't expect it to replace good HTML or a sitemap.

`src/llms.njk` pulls from the same `site`, `projects`, and `collections.notes` data as the rest of the site, so new notes show up automatically:

```twig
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

```twig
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

Because `rawInput` skips the template and link-rewriting passes, `rawMarkdown` does a small amount of cleanup: replacing any template includes or shortcodes with plain-text fallbacks, and rewriting relative links to full canonical URLs so they still work from a single root file.

## Structured metadata with JSON-LD

[JSON-LD](https://json-ld.org/) (JavaScript Object Notation for Linked Data) is a standard way to embed machine-readable metadata inside an HTML page using a `<script type="application/ld+json">` tag in `<head>`. Human visitors never see it, while traditional search engines like Google and Bing parse it into their entity graphs without guessing from your layout.

It's worth tempering expectations on the AI side, though. When [Ahrefs tracked 1,885 pages](https://ahrefs.com/blog/schema-ai-citations/) that added JSON-LD against matched controls, AI citations barely moved. Live agent fetchers also tend to strip `<script>` tags before feeding a page to a model: in [SearchVIU's retrieval tests](https://www.searchviu.com/en/guides/schema-markup-ai/), putting facts only inside JSON-LD left Claude and Perplexity missing almost all of them. I still ship JSON-LD because it's clean search infrastructure and helps disambiguate entities at index time, provided everything in it also appears in visible HTML.

Semantic HTML tells a reader how a page is structured; JSON-LD paired with the [Schema.org](https://schema.org/) vocabulary (`@context`) gives search indexers typed facts about what the page actually represents, who wrote it, and when it was published or updated. The "Linked Data" part lets you describe related entities together in a `@graph` array and connect them via stable `@id` references rather than repeating the same details everywhere.

On this site, every page emits a small `@graph` with three nodes:

- A `Person` node with a stable `@id` (`#person`), pulling in `jobTitle`, `worksFor`, and `sameAs` links to GitHub and LinkedIn (the JSON-LD counterpart to `rel="me"` in the footer).
- A `WebSite` node with its own `@id` (`#website`), pointing back to `#person`.
- A `BlogPosting` node for notes (with `headline`, `datePublished`, and `dateModified`), or a `WebPage` node for everything else (emitting `dateModified` whenever `updated` is set, so freshness stays lined up with `sitemap.xml`).

I used a plugin for this at first, then dropped it in favour of a small Nunjucks partial (`src/_includes/json-ld.njk`). For a personal site, a template you can read in ten seconds beats maintaining another dependency:

```twig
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

Deriving shared fields (title, description, canonical URL, and whether a page is a post) through Eleventy's computed data gives us a single source of the truth for `<title>`, Open Graph, canonical links, and JSON-LD without duplicating logic across templates. Two small guardrails are also worth keeping in the template: escaping `</` as `<\/` so a stray `</script>` inside a title or description can't break out of the tag, and omitting the block on error pages like a 404.

## Sitemaps still play a role

`sitemap.xml` isn't ground-breaking, yet it's still one of the most useful files you can publish as part of your site. Unlike `llms.txt`, verified AI crawlers reliably fetch it alongside traditional search bots to pick up new URLs without relying on link discovery alone, and `<lastmod>` tells them what has genuinely changed.

Again, no plugin needed. The whole `src/sitemap.njk` template is under 20 lines:

```twig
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

Checking `item.outputPath.endsWith(".html")` filters out feeds, `humans.txt`, and `llms.txt` from the sitemap, while `src/404.md` opts out with `eleventyExcludeFromCollections: true`. Pages like `/now/` set an explicit `updated` date, and notes fall back to `item.date`.

Looking at the evidence, the hierarchy is pretty unglamorous. Static, semantic HTML with no-JS fallbacks and an accurate `sitemap.xml` do most of the heavy lifting across both search pipelines and agents. `robots.txt` sets your baseline policy even if compliance is leaky. JSON-LD is solid search hygiene rather than an AI citation shortcut, and `llms.txt` won't move your search visibility, though it does make your site cleaner and cheaper for coding and research agents to explore. Most of it turns out to be the same disciplined web engineering we were supposed to be doing anyway - set it up once, keep the plugin count low, and let your static build take care of the rest.
