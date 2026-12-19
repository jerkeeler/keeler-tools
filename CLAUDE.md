# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server at localhost:4321
npm run build        # Production build to ./dist/
npm run preview      # Preview production build
npm run format       # Auto-format with Prettier
npm run format:check # Check formatting (runs on commit via Husky)
npm run test:visual          # Run visual regression tests
npm run test:visual:update   # Update baseline screenshots
```

## Designing and registering tools

Follow [AGENTS.md](./AGENTS.md) for the design brief and registration checklist. This is a playground for AI coding agents. Choose the design and interactions that fit each tool. Consider using Jeremy’s signature electric blue (`#24D1F8`) as an accent.

Build new tools and full redesigns in one standalone `src/pages/tools/<id>.html` file with inline CSS, JavaScript, and assets. Use native browser APIs and include an easy-to-find link to `/`. Leave the original `.astro` tools in place for routine fixes.

## Visual Testing

Visual regression tests catch UI breakage, especially on mobile.

**Running tests:**

- `npm run test:visual` - Run all visual tests
- `npm run test:visual -- --grep "tool-id"` - Run tests for specific tool
- `npm run test:visual:update` - Update baselines after intentional UI changes

**Test files:** `tests/visual/{tool-id}.spec.ts`
**Baselines:** `tests/visual/{tool-id}.spec.ts-snapshots/` (checked into git)
**Artifacts:** `test-results/` (gitignored)

**After modifying any tool:** Run `/visual-test` skill before declaring work complete.

## Tool ID Conventions

- Use kebab-case: `my-cool-tool`
- ID must match across: file name, tools.ts id, sw.js URL, manifest shortcut URL
- Example: `days-until-calculator` appears as:
    - Current file: `src/pages/tools/days-until-calculator.astro`
    - tools.ts: `id: 'days-until-calculator'`
    - sw.js: `'/tools/days-until-calculator/'`
    - manifest.json: `"url": "/tools/days-until-calculator"`

## LocalStorage Keys

Pattern: `keeler-{tool-id}-{purpose}`

Examples:

- `keeler-random-picker-items` - stored items for random picker
- `keeler-days-until-dates` - saved dates for countdown

## Skills

Available skills for development workflow:

- `/add-tool "Name" "Description" "emoji"` - Scaffold a new tool with all registrations
- `/validate-tools` - Check cross-file consistency (tools.ts ↔ sw.js ↔ manifest.json)
- `/sync-pwa` - Regenerate PWA files from tools.ts as source of truth
- `/format-and-commit` - Format code and create a commit (runs validation first)

## Deployment

Netlify builds with `npm run build` and publishes `dist/`.
