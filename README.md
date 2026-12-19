# Keeler Tools

[Keeler Tools](https://tools.keeler.dev/) is my playground for AI coding agents. I give an agent a problem I want to solve and let it make the design and implementation decisions. I get a useful tool out of it, and I get to see what the models can do as they improve. I keep notes on what surprised me in [Learnings](https://tools.keeler.dev/learnings/).

An 88-key piano needs room for a keyboard. A JSON formatter needs room for text. I want the agent to design each tool around the way someone will use it. The tools can look completely different and get as elaborate as they need to.

For new tools and redesigns, I ask for two things.

- **One HTML file that works offline.** Keep the styles, scripts, and assets in the file. Use browser APIs and skip external dependencies.
- **An easy way back to the [tool directory](https://tools.keeler.dev/).** The agent decides where the link belongs.

[Simon Willison’s tools](https://tools.simonwillison.net/) inspired this project.

## How the site fits together

Astro builds the directory and Learnings page. It also publishes standalone HTML tools at the same URLs as the original Astro tools. The original tools keep their shared layout until I redesign them.

- `src/pages/tools/<id>.html` holds a complete tool. Open the file directly to try it.
- `src/data/tools.ts` supplies the cards and creation dates on `src/pages/index.astro`.
- `src/data/learnings.ts` holds the notes on working with agents.

See [AGENTS.md](./AGENTS.md) for the design brief, registration steps, and tests.

## Run the site locally

Use the Node version in `.node-version`. Run these commands from the repo root.

| Command                                  | Action                                    |
| :--------------------------------------- | :---------------------------------------- |
| `npm ci`                                 | Install the versions in the lockfile      |
| `npm run dev`                            | Start the site at `http://localhost:4321` |
| `npm run build`                          | Build the static site in `dist/`          |
| `npm run preview`                        | Preview the production build              |
| `npx playwright install chromium webkit` | Install the test browsers                 |
| `npm run test:visual`                    | Run desktop and mobile tests              |
| `npm run format:check`                   | Check formatting                          |
