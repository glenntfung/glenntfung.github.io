## Personal Site

Source for [glenntfung.github.io](https://glenntfung.github.io). Built with
Next.js (App Router) and exported as a static site. It started from the
[PRISM](https://github.com/xyjoey/PRISM) template.

### Local development
```bash
npm install
npm run dev
# visit http://localhost:3000
```

### Build
```bash
npm run build
```

`next.config.ts` sets `output: 'export'`, so `npm run build` writes the complete
static site to `out/`. (There is no separate `next export` step; that command was
removed in Next 14.) Serve it locally with any static file server:

```bash
npx serve out
```

### Checks
```bash
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run links      # dead internal links + missing assets in out/ (build first)
```

### Content

All copy lives in `content/`, so editing the site does not mean editing React.

| File | Drives |
| --- | --- |
| `config.toml` | Site metadata, social links, navigation |
| `bio.md` | The homepage bio |
| `news.toml` | Homepage "Lately" and `/news` |
| `blog/<slug>.md` | One blog post: `+++` TOML frontmatter, then the body (Markdown, LaTeX via `$...$`, fenced code) |

**Adding a post.** Write `content/blog/<slug>.md` — that is the whole step. The
filename is the slug (`/blog-<slug>`), and the frontmatter carries the rest:

```markdown
+++
title = "Post title"
description = "One-line summary"
date = "2026-01-31"
tags = ["Tag"]
toc = "nested"   # "none" | "sections" | "nested"
+++

Body starts here.
```

The route, the `/blog` index, `sitemap.xml` and `feed.xml` are all derived from
`content/blog/*.md`, so nothing else needs updating. `title` and `date` are
required, and the date must be in quotes. The build stops and names the file if
either is missing or the frontmatter does not parse. LaTeX that does not parse
stops it too, and the message quotes the formula.

**Images in a post.** Put figures drawn in black on white in
`public/assets/pdf/<slug>/`, transparent or not: the dark theme turns that folder
light on dark. Photographs and screenshots go in `public/assets/img/`, which is
shown as is.

**Emphasis inside a post.** Use these rather than inline styles — anything with
a hard-coded colour stops working in one of the two themes.

| Want | Write |
| --- | --- |
| Highlight a phrase | `<mark>…</mark>` |
| An aside or callout | `> **Heads up:** …` (blockquote) |
| A caption or source line under an image | `<div class="caption">…</div>` |
| Emphasis inside math | `\boldsymbol{…}` — not `\color{…}` |

### Deploy

`.github/workflows/ci.yml` installs, lints, typechecks, builds, link-checks and
deploys to GitHub Pages on push to `main`. No repository secrets are required.

Pages that were taken off the site are kept in [`archive/`](archive/README.md).

## License

MIT — see [LICENSE](LICENSE).
