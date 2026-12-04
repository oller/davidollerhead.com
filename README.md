# davidollerhead.com

Personal website of **David Ollerhead**, live at [davidollerhead.com](https://davidollerhead.com).

## Stack

Built with [Eleventy 3](https://www.11ty.dev/) (`src/` → `_site/`), featuring the tactile D/O landing page alongside `/now/` and `/notes/`.

- **Styling:** Vanilla CSS with `light-dark()` theming, a View Transitions circular theme wipe, a CSS anchor-positioned nav hover pill, and system fonts.
- **Syntax Highlighting:** Build-time [Shiki](https://shiki.style/) (`@shikijs/markdown-it`) using `catppuccin-latte` (light) and `tokyo-night` (dark), switched via CSS.
- **Feeds:** Atom feed for notes at `/feed.xml` (`@11ty/eleventy-plugin-rss`).
- **Analytics:** [Vexo](https://vexo.co).
- **Hosting:** [Cloudflare Workers](https://workers.cloudflare.com/) (Static Assets) configured via [wrangler.jsonc](wrangler.jsonc) (`davidollerhead.com`).

## Local Development

```bash
npm install
npm run dev         # live-reloading dev server at http://localhost:8080/
npm run build       # production build into _site/
npm run preview:cf  # build _site/ and serve locally via Wrangler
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

- `title` (required): Shown in `/notes/`, on the note page, and in `/feed.xml`.
- `date` (required): `YYYY-MM-DD`; notes sort reverse-chronologically.
- `description` (optional): Meta description for the page.

Each file builds to `/notes/<filename>/` (or set `permalink` to override) and is automatically listed in `/notes/` and `/feed.xml`.

### Now page

Edit `src/now.md` and bump the `updated` (`YYYY-MM-DD`) frontmatter date.

## Deployment & PR Previews

- **Production:** Pushes to `main` (and manual `workflow_dispatch` runs) trigger [deploy.yml](.github/workflows/deploy.yml), which builds `_site/` (`npm run build`) and deploys to Cloudflare Workers via `npx wrangler deploy`.
- **PR previews:** Pull requests trigger [pr-preview.yml](.github/workflows/pr-preview.yml), which builds `_site/`, deploys an isolated Cloudflare Workers Preview per PR (`npx wrangler preview --name "pr-<number>"`), posts a sticky preview link on the PR, and deletes the preview (`npx wrangler preview delete`) when the PR closes.
- **Required GitHub Actions secrets:** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Archive & History

This repository keeps 20 years of previous versions as tags and archive branches:

| Version | Tag | Branch | Tech Stack |
| :--- | :--- | :--- | :--- |
| **Current** | - | `main` | Eleventy 3, vanilla CSS (`light-dark()`, View Transitions, anchor positioning), Shiki, Atom feed. |
| **Single-page (2026)** | [`2026`](https://github.com/oller/davidollerhead.com/tree/2026) | - | Single-file tactile D/O landing page (vanilla CSS, Vexo analytics). |
| **Jekyll v2 (2014–2015)** | [`2015`](https://github.com/oller/davidollerhead.com/tree/2015) | `archive/jekyll-2015` | Blog & portfolio built with Yeoman, Grunt, Sass, and critical CSS inlining. |
| **Jekyll v1 (2013–2014)** | [`2013`](https://github.com/oller/davidollerhead.com/tree/2013) | `archive/jekyll-2015` | Original Jekyll site with YUI PureCSS, HTML5 Boilerplate, and JAPR. |
| **Classic (2006)** | [`2006`](https://github.com/oller/davidollerhead.com/tree/2006) | `2006` | XHTML 1.0 Strict, Prototype.js, Scriptaculous, Flash `.swf`, and Photoshop designs. |

Check out any tag to inspect an older version (e.g. `git checkout 2006` or `git checkout 2015`).
