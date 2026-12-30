# AGENTS.md

This file provides guidance to Codex when working in this repository.

## Project Overview

This is Siyuan Song's personal website, built with Vite, React 19, TypeScript,
Tailwind CSS v4, React Router, Motion, and KaTeX. It contains the home/about
page, reading notes, blog posts, a Lean-backed math blog article, and an
interactive Wealth Lab.

The production site is deployed with GitHub Pages at:

```text
https://ssydyc2.github.io/siyuan_website/
```

## Commands

```bash
bun install                 # Install dependencies
bun run dev                 # Start Vite dev server at http://localhost:5173
bun run build               # Type-check, build production assets, then copy 404.html
bun run lint                # Run ESLint
bun run test:wealth          # Test Wealth Lab calculations and historical data
bun run verify:lean-regions # Verify markdown proof-lean blocks match Lean regions
bun run preview             # Preview the production build locally
```

Use Bun for project commands. The project pins `bun@1.3.14` in `package.json`,
and the GitHub Pages workflow installs the same Bun version.

## Deployment And Routing

This is a project GitHub Pages site, so the repository path is part of every
production URL. Keep these values in sync:

- `vite.config.ts`: `base: '/siyuan_website/'`
- `src/App.tsx`: `<BrowserRouter basename="/siyuan_website">`

`bun run build` runs `tsc -b && vite build`. The `postbuild` script copies
`dist/index.html` to `dist/404.html` so direct navigation to React Router routes
works on GitHub Pages.

`.github/workflows/deploy.yml` deploys `dist/` to GitHub Pages on pushes to
`main` and can also be triggered manually from GitHub Actions.

## Architecture

The app is a static React single-page application. `src/main.tsx` mounts the app,
and `src/App.tsx` wires page title updates, scroll reset on navigation, router
basename, and routes.

Routes:

- `/` - About/home page: unified Summary and continuous Experience (work +
  education) column scrolling over a full-bleed, scroll-scrubbed lunar walk
  frame sequence.
- `/reading-list` and `/books` - Reading list page (backdrop camera pans up to
  a starry sky that forms a constellation for the current book).
- `/blog` - Blog index (lunar horizon with an Earth that turns on scroll).
- `/blog/:postId` - Blog post detail page. `/blog/wealth-lab` renders the
  Wealth Lab withdrawal calculator (fixed returns or historical replay).
- `/wealth-lab` - Legacy redirect to `/blog/wealth-lab`.
- `/journey` - Legacy redirect to `/blog`.

All routes render inside `src/components/Layout.tsx`, which owns the persistent
`CosmicBackdrop` camera stage, shared header (name, navigation), and page
outlet. The long-form Abel-Ruffini post gets a wider `max-w-7xl` main column
there.

## Important Files

```text
public/
└── lunar-frames/                   # 140 WebP frames (frame-000.webp..frame-139.webp) for About scroll scrubbing

src/
├── App.tsx                         # Router, basename, title updates, route map
├── main.tsx                        # React entry point
├── vite-env.d.ts                   # Vite client asset type reference
├── index.css                       # Tailwind import, dark cosmic palette tokens, global and Wealth Lab styles
├── assets/
│   └── blog/                       # Blog card/detail images
├── components/
│   ├── about/
│   │   └── LunarScrollCanvas.tsx   # Progressive WebP frame-sequence canvas scrubbed by native page scroll
│   ├── scenes/
│   │   ├── ReadingSky.tsx          # Canvas stars that regroup for each book
│   │   ├── constellations.ts       # One star figure per book id
│   │   ├── BlogMoonScene.tsx       # WebGL Moon horizon and scroll-driven Earth
│   │   ├── shaders.ts / glQuad.ts  # Fragment shaders and the WebGL helper
│   │   └── earthTexture.ts         # Simplified coastlines painted to a texture
│   ├── CosmicBackdrop.tsx          # Persistent camera stage (About lunar walk / Reading List stars / Blog Moon)
│   ├── Layout.tsx                  # Main site shell: cosmic backdrop, header, navigation, page outlet
│   ├── MarkdownDocument.tsx        # Markdown renderer with KaTeX and proof/Lean blocks
│   └── WealthChart.tsx             # Interactive portfolio balance chart
├── data/wealth-history.ts          # Offline 1996–2025 total returns and CPI sources
├── lib/random.ts                   # Seeded random numbers for star layouts
├── lib/wealth.ts                   # Pure withdrawal simulation and budget solver
├── content/
│   └── blog/                       # Markdown blog source files
└── pages/
    ├── Background.tsx              # About/home page
    ├── Books.tsx                   # Reading list page
    ├── WealthLab.tsx               # Wealth Lab blog post: inputs, targets, chart, ledger
    └── Blog.tsx                    # Blog index and detail pages

formal/
└── abel-ruffini/                   # Lean 4 sources for the Abel-Ruffini article

scripts/
└── verify-lean-regions.mjs         # Checks proof-lean markdown blocks against Lean regions
```

## Wealth Lab Notes

Wealth Lab defaults to a fixed annual return for every year, using the
full-precision 1996–2025 S&P 500 compound average (displayed as 10.26%). The
replay checkbox switches to the NYU Stern annual total-return series, including
dividends, for the first 30 years and the selected return for additional years.
The projection return is disabled for a 30-year historical replay. Users can
select 5%, 7%, 10%, or a custom rate from −100% to 100%. Fixed-return rows use
an illustrative timeline and are labeled separately from history/projection.
Every input change derives a fresh simulation. Extreme projections that cannot
be solved within a cent report a calculation error instead of showing an inaccurate budget. The
selected inflation rate is constant across history and projection; the default
uses the Minneapolis Fed's 1995 and 2025 annual-average CPI-U endpoints. Withdrawals
occur at the start of each year. Budget solving preserves full precision, and
manual spending is capped at available assets with unfunded amounts recorded.
Automatic mode shows the two preservation target cards. Manual mode simulates
the entered budget directly, without solving preservation targets, and shows
one spending-plan result card that shares its simulation with the chart and ledger.
Data sources, dates, and assumptions are shown on the page. Run `bun run test:wealth`
when changing the data or calculations. Updating the fixed dataset requires
updating its metadata and boundary tests together.

## Blog And Lean Notes

Blog posts are currently registered in `src/pages/Blog.tsx`, with markdown source
imported from `src/content/blog/*.md?raw` and image assets imported from
`src/assets/blog/`.

`src/components/MarkdownDocument.tsx` is a custom lightweight markdown renderer.
It supports headings, paragraphs, lists, tables, fenced code blocks, inline code,
links, emphasis, KaTeX math, and paired `proof-lean` blocks.

For the Abel-Ruffini article, the rendered Lean snippets come from:

- `formal/abel-ruffini/AbelRuffini.lean`
- `formal/abel-ruffini/MathlibAppendix.lean`

When editing `src/content/blog/abel-ruffini-backwards.md` or the matching Lean
files, run:

```bash
bun run verify:lean-regions
```

This verifies that every markdown `proof-lean` directive has a matching Lean
`-- region ...` block, and that Lean regions are closed and used.

## Styling And UI

Tailwind CSS v4 is configured through PostCSS. Most styling lives in component
`className` strings, with shared theme tokens and global styles in `src/index.css`.

The visual language is dark twilight editorial: Newsreader serif for titles and
headings (`font-serif`), Inter for body and UI (`font-sans`), JetBrains Mono for
code and Lean (`font-mono`), and a Song serif stack for Chinese (`font-zh`), all
loaded from `@fontsource-variable/*` in `src/main.tsx`. The site uses a unified
dark twilight-indigo and warm-gold palette on `:root` (no light/dark toggle).
Use hairline borders and `--radius` instead of heavy shadows, and the shared
`.page-title`, `.page-lede`, `.page-eyebrow`, `.tag`, and `.text-link` classes
for page openers and labels. Respect reduced-motion behavior.

The persistent `CosmicBackdrop` in `src/components/Layout.tsx` renders a
fixed, non-interactive camera stage behind `<main>` and `.site-header`. On `/`,
`LunarScrollCanvas` progressively preloads 140 WebP frames from
`public/lunar-frames/` (using `import.meta.env.BASE_URL`), renders `frame-000.webp`
immediately as poster, and scrubs frames smoothly from Motion's `useScroll` on
native page scroll with spring damping and subtle desktop pointer parallax.
Switching to `/reading-list` pans the camera upward to a starry sky. `Books.tsx` reports the
book nearest the reader through the outlet context, and `ReadingSky` turns the
sky and regroups its stars into that book's constellation. Every new book needs
an entry in `scenes/constellations.ts` under the same id. On `/blog` and
`/blog/:postId`, `BlogMoonScene` draws a WebGL lunar horizon and an Earth that
spins with page scroll, under a reading veil. Both scenes stop drawing once they
settle. Reduced motion snaps frames, constellations, and route poses directly,
and keeps the Earth still.

## Pull Request Workflow

Treat `main` as read-only. Never commit or push changes directly to `main`, even
when repository permissions allow branch-protection rules to be bypassed. Every
change must be made on a separate branch and merged through a pull request.

Before editing, committing, or pushing, check the current branch with:

```bash
git status --short --branch
```

If the current branch is `main`, create and switch to a `codex/...` feature
branch first. When asked to commit, push, or send changes, push the feature
branch and open or update a pull request targeting `main`.

Before submitting or printing PR text, re-read the final diff or commit summary
and make sure the title, Context, and Changes describe the latest branch
contents. If more changes are added after PR text has already been drafted,
regenerate the PR title and body.

Prefer `gh pr create` for new PRs after the branch has been committed and pushed.
If a PR already exists for the current branch, update that PR instead of opening
a duplicate.

Use this PR title classification system:

- `[Features]` - Newly added product behavior, pages, APIs, capabilities, or user-facing improvements.
- `[Bug Fixing]` - Fixes to broken behavior, regressions, reliability issues, or incorrect output.
- `[Documentation]` - Documentation-only updates.
- `[Refactoring]` - Internal code restructuring without intended behavior changes.

Use this PR body shape:

```markdown
## Context

- High-level summary of why this PR exists and what changed overall.

## Changes

- `path/to/file`: Detailed change made in that file.
```

If `gh pr create` or `gh pr edit` is blocked by CLI availability,
authentication, or network issues, print a ready-to-copy PR title and body for
manual GitHub submission.
