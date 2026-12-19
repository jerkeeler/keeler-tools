# Keeler Tools Agent Guide

[Keeler Tools](https://tools.keeler.dev/) is Jeremy Keeler’s playground for AI coding agents. Jeremy brings a problem. You decide how to solve it, how the tool should feel, and what it should look like. The goal is to build something useful and see what choices you make when you have room to experiment.

## Designing a tool

These rules apply to new tools and full redesigns. Leave existing Astro tools in place for routine fixes.

- **Own the design.** Choose the layout, visual style, and interactions that suit the task. A tool can take over the screen, use audio, draw on a canvas, or offer a detailed workspace. It can be as elaborate as the problem warrants. You don’t need to match the homepage or any other tool.
- **Consider Jeremy’s electric blue (`#24D1F8`).** It’s his signature color. Try it on a primary control, a live indicator, or the link back to tools. Use it where it fits the design and keep text legible. You still own the palette.
- **Ship one standalone HTML file.** Put the entire tool in `src/pages/tools/<id>.html`. Inline the CSS, JavaScript, and assets. Use native browser APIs. Don’t import the site’s layout or header, load packages or external assets, or rely on network services. The tool must work when someone opens the file offline.
- **Keep data small.** Embed all required data in the same HTML file. Keep it small enough to review and store in GitHub and cache offline. Prefer calculating results from compact inputs over committing large lookup tables or raw datasets.
- **Make the way back obvious.** Include a visible, keyboard-accessible link to `/` with a clear name such as “Back to tools.” You choose its placement and appearance. Keep it easy to reach on mobile and in any full-screen view.

## Adding or redesigning a tool

1. Use a kebab-case ID. Astro publishes `src/pages/tools/<id>.html` at `/tools/<id>/`. For a redesign, replace the old `.astro` page and keep its ID, URL, and original creation date.
2. Add or update the entry in `src/data/tools.ts`. The homepage uses the title, description, path, ISO creation timestamp with time zone, and emoji. You can add a custom homepage icon in `src/data/toolIcons.ts`.
3. Include the URL with a trailing slash in `PRECACHE_URLS` in `public/sw.js` and a shortcut in `public/manifest.json`.
4. Add or update `tests/<id>.spec.ts`. Test the main interaction and the link home on desktop and mobile. Open the built HTML file offline and verify the tool works without fetching anything.
5. **Always perform a visual review before finishing a new tool or redesign.** Open the tool and homepage in a desktop browser and a mobile browser. Include a narrow phone viewport. Inspect the initial view, exercise the main controls with touch and keyboard, and inspect the resulting states. Check for clipping, overlap, unintended horizontal scrolling, unreadable text, unreachable controls, and animation or rendering artifacts. Fix any issues and repeat the review. Keep any review screenshots temporary. Do not add visual regression tests or commit screenshot baselines.

## Site updates

- Add new Learnings entries to `src/data/learnings.ts`.
- Increment `CACHE_VERSION` in `public/sw.js` for any significant change, including new tools and content updates.

## Development

- Run `npm ci` and `npm run dev` to work locally.
- Run `npm run build` and `npm run preview` to check the static site. Netlify publishes `dist/`.
- Run `npm test` for Playwright and `npm run format` for Prettier. Husky runs `npm run format:check` on commit.
- Write descriptive commit messages that explain the effect of the change.
