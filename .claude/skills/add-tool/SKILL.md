---
name: add-tool
description: Scaffold a new tool with all required registrations in one command
---

# Add Tool

Use this skill to create a new tool with all required file registrations. This automates the 5-step manual process and ensures nothing is missed.

## Invocation

```
/add-tool "Tool Name" "Short description" "emoji"
```

Example:

```
/add-tool "Color Picker" "Pick and convert colors between formats" "🎨"
```

## What This Skill Creates/Updates

1. **Creates** `src/pages/tools/{tool-id}.html` - Standalone tool page
2. **Updates** `src/data/tools.ts` - Adds entry to tools array
3. **Updates** `public/sw.js` - Adds URL to PRECACHE_URLS and increments CACHE_VERSION
4. **Updates** `public/manifest.json` - Adds shortcut entry
5. **Creates** `tests/visual/{tool-id}.spec.ts` - Visual test for the new tool

## Steps

### 1. Parse Arguments

Extract from the invocation:

- **title**: The tool name (e.g., "Color Picker")
- **description**: Short description
- **emoji**: Single emoji character

### 2. Generate Tool ID

Convert title to kebab-case:

- "Color Picker" → "color-picker"
- "Days Until Calculator" → "days-until-calculator"

### 3. Create Tool Page

Follow the design brief in `AGENTS.md`. Build the complete tool in `src/pages/tools/{tool-id}.html`. Choose the layout, interactions, and visual identity that fit the problem. Make the tool as elaborate as needed. Look for a natural place to use Jeremy’s electric blue (`#24D1F8`), such as a control or the link home.

Inline the CSS, JavaScript, and assets. Use native browser APIs. The file must work offline without a shared layout, external dependencies, or network calls. Provide a visible, keyboard-accessible link to `/` that users can reach on desktop and mobile.

### 4. Add to tools.ts

Add entry to the `tools` array in `src/data/tools.ts`:

```typescript
{
    id: '{tool-id}',
    title: '{title}',
    description: '{description}',
    path: '/tools/{tool-id}',
    createdAt: '{ISO-8601-timestamp}',  // Use current time
    emoji: '{emoji}',
},
```

**Note**: Generate `createdAt` using current timestamp in ISO 8601 format with timezone, e.g., `2026-01-22T14:30:00-05:00`

### 5. Update sw.js

In `public/sw.js`:

- Add `'/tools/{tool-id}/'` to `PRECACHE_URLS` array (with trailing slash)
- Increment `CACHE_VERSION` (e.g., 'v11' → 'v12')

### 6. Update manifest.json

Add shortcut to `public/manifest.json` shortcuts array:

```json
{
    "name": "{title}",
    "short_name": "{short-name}", // Truncate if > 12 chars
    "description": "{description}",
    "url": "/tools/{tool-id}",
    "icons": [
        {
            "src": "/icon-192.png",
            "sizes": "192x192"
        }
    ]
}
```

### 7. Create Visual Test

Create `tests/visual/{tool-id}.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-06-15T14:00:00'));
});

test('visual: {tool-id}', async ({ page }) => {
    await page.goto('/tools/{tool-id}/');
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveScreenshot('{tool-id}.png', {
        fullPage: true,
    });
});
```

Add tests for the main interaction and the link back to the directory. Verify the built HTML file works offline.

### 8. Generate Initial Baseline

Run:

```bash
npm run test:visual:update -- --grep "{tool-id}"
```

This creates the initial baseline screenshots for the new tool.

Review the new screenshots and update the directory baselines for the added card.

### 9. Confirm Success

Report the tool URL, how the design fits the task, and which checks passed.
