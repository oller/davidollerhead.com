# davidollerhead.com

Personal website of **David Ollerhead**, live at [davidollerhead.com](https://davidollerhead.com).

## Stack

Built with [Eleventy 3](https://www.11ty.dev/) (`src/` → `_site/`), featuring the tactile D/O landing page alongside `/now/` and `/notes/`.

- **Styling & UX:** Vanilla CSS with `light-dark()` theming, a View Transitions circular theme wipe, a CSS anchor-positioned nav hover pill, system fonts, and an adaptive SVG favicon.
- **Performance:** CSS and JS are inlined into HTML, production builds minify HTML/CSS/JS/SVG via `html-minifier`, and Speculation Rules prerender internal pages.
- **Markdown & Code:** Build-time [Shiki](https://shiki.style/) (`@shikijs/markdown-it`) using `catppuccin-latte` (light) and `tokyo-night` (dark) via CSS `light-dark()`; external links open in a new tab.
- **Feeds & Discovery:** Atom (`/feed.xml`) and JSON (`/feed.json`) feeds, `/sitemap.xml`, Open Graph & Schema.org JSON-LD, IndieWeb `rel="me"`, `/robots.txt` (Content-Signal AI policy), `/llms.txt` & `/llms-full.txt`, `/humans.txt`, and `/.well-known/security.txt`.
- **Analytics & Hosting:** [Vexo](https://vexo.co) analytics; [GitHub Pages](https://pages.github.com) on `gh-pages` with custom domain (`CNAME: davidollerhead.com`).

## Local Development

```bash
npm install
npm run dev    # live-reloading dev server at http://localhost:8080/ (includes drafts, unminified)
npm run build  # production build into _site/ (minified, excludes drafts)
npm test       # run unit tests with Node's built-in test runner
```

## Content

### Notes

Add a Markdown file under `src/notes/` (e.g. `src/notes/my-note.md`):

```markdown
---
title: Your Note Title
date: 2026-11-19
description: Short summary for metadata.
---

Note content in Markdown...
```

- `title` (required): Shown in `/notes/`, on the note page, feeds, and `llms.txt`.
- `date` (required): `YYYY-MM-DD`; notes sort reverse-chronologically with auto-calculated reading time.
- `description` (optional): Meta description, Open Graph, JSON-LD, and `llms.txt` summary.
- `draft` (optional): Set `true` to exclude from production builds while previewing in `npm run dev`.
- `extraCss` / `extraJs` (optional): Paths under `src/` (e.g. `/css/demo.css`) to inline page-specific assets.

Each file builds to `/notes/<filename>/` (or set `permalink` to override) and is automatically listed in `/notes/`, `/feed.xml`, `/feed.json`, `/sitemap.xml`, and `/llms.txt` (`/llms-full.txt`).

### Now page

Edit `src/now.md` and bump the `updated` (`YYYY-MM-DD`) frontmatter date.

## Deployment & PR Previews

- **Production:** Pushes to `main` (and manual `workflow_dispatch` runs) trigger [deploy.yml](.github/workflows/deploy.yml), building `_site/` (including `CNAME` and `.nojekyll`) and publishing to `gh-pages` while preserving `pr-preview/`.
- **PR previews:** Pull requests trigger [pr-preview.yml](.github/workflows/pr-preview.yml), building with `--pathprefix=/pr-preview/pr-<number>/` (URLs rewritten via `EleventyHtmlBasePlugin`), deploying to `https://davidollerhead.com/pr-preview/pr-<number>/`, posting a sticky preview link, and cleaning up on close.

## Archive & History

This repository keeps 20 years of previous versions as tags and archive branches:

| Version | Tag | Branch | Tech Stack |
| :--- | :--- | :--- | :--- |
| **Current** | - | `main` | Eleventy 3, inlined vanilla CSS/JS, `light-dark()`, View Transitions, Shiki, Atom/JSON feeds, `llms.txt`. |
| **Single-page (2026)** | [`2026`](https://github.com/oller/davidollerhead.com/tree/2026) | - | Single-file tactile D/O landing page (vanilla CSS, Vexo analytics). |
| **Jekyll v2 (2014–2015)** | [`2015`](https://github.com/oller/davidollerhead.com/tree/2015) | `archive/jekyll-2015` | Blog & portfolio built with Yeoman, Grunt, Sass, and critical CSS inlining. |
| **Jekyll v1 (2013–2014)** | [`2013`](https://github.com/oller/davidollerhead.com/tree/2013) | `archive/jekyll-2015` | Original Jekyll site with YUI PureCSS, HTML5 Boilerplate, and JAPR. |
| **Classic (2006)** | [`2006`](https://github.com/oller/davidollerhead.com/tree/2006) | `2006` | XHTML 1.0 Strict, Prototype.js, Scriptaculous, Flash `.swf`, and Photoshop designs. |

Check out any tag to inspect an older version (e.g. `git checkout 2006` or `git checkout 2015`).
