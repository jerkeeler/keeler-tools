import { expect, test } from '@playwright/test';
import { tools } from '../../src/data/tools';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('visual: tool directory', async ({ page }) => {
    await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
    await expect(page).toHaveScreenshot('directory.png', {
        fullPage: true,
    });
});

test('each tool links to its page and shows its creation date', async ({ page }) => {
    const cards = page.locator('.tool-card');
    await expect(cards).toHaveCount(tools.length);
    for (const tool of tools) {
        const card = cards.filter({
            has: page.getByRole('heading', { name: tool.title, exact: true }),
        });
        await expect(card).toHaveAttribute('href', tool.path + '/');
        const date = card.locator('time');
        await expect(date).toBeVisible();
        await expect(date).toHaveAttribute('datetime', tool.createdAt.slice(0, 10));
        await expect(date).toContainText(
            new Date(tool.createdAt).toLocaleDateString('en-US', {
                dateStyle: 'medium',
                timeZone: 'America/New_York',
            })
        );
    }
});

test('search matches titles and descriptions and recovers from no matches', async ({ page }) => {
    const search = page.getByRole('searchbox');
    await page.keyboard.press('/');
    await expect(search).toBeFocused();
    await search.fill('  jSoN  ');
    await expect(page.locator('h3:visible')).toHaveText(['JSON Formatter']);
    await search.fill('touchscreen');
    await expect(page.locator('h3:visible')).toHaveText(['Mini Piano']);
    await search.fill('no such tool');
    await expect(page.locator('.tool-card:visible')).toHaveCount(0);
    await expect(page.locator('#count')).toHaveText('0');
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(page.locator('.tool-card:visible')).toHaveCount(tools.length);
});

test('sorting and switching views preserve the filtered tools and dates', async ({ page }) => {
    const sort = page.getByRole('combobox');
    const titles = page.locator('h3:visible');
    const newest = [...tools]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .map((tool) => tool.title);
    await expect(titles).toHaveText(newest);
    await sort.selectOption('oldest');
    await expect(titles).toHaveText([...newest].reverse());
    await sort.selectOption('title');
    await expect(titles).toHaveText([...newest].sort());
    await page.getByRole('searchbox').fill('piano');
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.locator('#tool-grid')).toHaveClass('list-view');
    await expect(page.locator('time:visible')).toHaveText(/Jan 21, 2026/);
    await sort.selectOption('newest');
    await page.getByRole('button', { name: 'Grid view' }).click();
    await expect(page.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
        'aria-pressed',
        'true'
    );
    await expect(titles).toHaveText(['Mini Piano']);
});
