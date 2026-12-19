import { expect, test } from '@playwright/test';
import { tools } from '../src/data/tools';

test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('each tool links to its page and shows its creation date', async ({ page }) => {
    const cards = page.locator('.tool-card');
    await expect(cards).toHaveCount(tools.length);
    for (const tool of tools) {
        const card = cards.filter({
            has: page.getByRole('heading', { name: tool.title, exact: true }),
        });
        await expect(card.getByRole('link', { name: tool.title })).toHaveAttribute(
            'href',
            tool.path + '/'
        );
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

test('the directory remembers the selected view after reopening', async ({ page, context }) => {
    await page.getByRole('button', { name: 'List view' }).click();
    await page.close();

    const reopened = await context.newPage();
    await reopened.goto('/');
    const grid = reopened.locator('#tool-grid');
    const listButton = reopened.getByRole('button', { name: 'List view' });
    const gridButton = reopened.getByRole('button', { name: 'Grid view' });
    await expect(grid).toHaveClass('list-view');
    await expect(listButton).toHaveAttribute('aria-pressed', 'true');
    await expect(gridButton).toHaveAttribute('aria-pressed', 'false');

    await gridButton.click();
    await reopened.reload();
    await expect(grid).not.toHaveClass('list-view');
    await expect(gridButton).toHaveAttribute('aria-pressed', 'true');
    await expect(listButton).toHaveAttribute('aria-pressed', 'false');
});

test('tabs share the view and fall back to grid for invalid preferences', async ({
    page,
    context,
}) => {
    const other = await context.newPage();
    await other.goto('/');
    const grid = other.locator('#tool-grid');
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(grid).toHaveClass('list-view');
    await page.evaluate(() => localStorage.setItem('keeler-tool-view', 'unknown'));
    await expect(grid).not.toHaveClass('list-view');
    await expect(other.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
        'aria-pressed',
        'true'
    );
});

test('pins stay first across views, sorting, search and reloads', async ({ page, isMobile }) => {
    const titles = page.locator('h3:visible');
    const piano = page.getByRole('button', { name: 'Pin Mini Piano' });
    const compass = page.getByRole('button', { name: 'Pin Sun Angle Compass' });
    if (isMobile) {
        await piano.tap();
    } else {
        await piano.press('Space');
        await expect(piano).toBeFocused();
    }
    await expect(piano).toHaveAttribute('aria-pressed', 'true');
    await expect(titles.first()).toHaveText('Mini Piano');

    await page.getByRole('button', { name: 'List view' }).click();
    await compass.click();
    await expect(titles.nth(1)).toHaveText('Sun Angle Compass');
    await page.getByRole('combobox').selectOption('oldest');
    await expect(titles.first()).toHaveText('Sun Angle Compass');
    await expect(titles.nth(1)).toHaveText('Mini Piano');
    await page.getByRole('combobox').selectOption('title');
    await page.getByRole('searchbox').fill('a');
    await expect(titles.first()).toHaveText('Mini Piano');
    await expect(titles.nth(1)).toHaveText('Sun Angle Compass');
    await expect(titles.nth(2)).toHaveText('Anchor Alarm');
    await page.getByRole('searchbox').clear();

    await page.reload();
    await expect(piano).toHaveAttribute('aria-pressed', 'true');
    await expect(compass).toHaveAttribute('aria-pressed', 'true');
    await piano.click();
    await expect(titles.first()).toHaveText('Sun Angle Compass');
    await page.reload();
    await expect(piano).toHaveAttribute('aria-pressed', 'false');
    await expect(titles.first()).toHaveText('Sun Angle Compass');
    await expect(titles).toHaveCount(tools.length);
});

test('the eleventh pin requires unpinning another tool', async ({ page }) => {
    // Extend the directory before Astro initializes while it has fewer than 11 tools.
    await page.route('/', async (route) => {
        const response = await route.fetch();
        const body = await response.text();
        const extras = `<script>
            const grid = document.querySelector('#tool-grid');
            while (grid.childElementCount < 11) {
                const card = grid.firstElementChild.cloneNode(true);
                card.dataset.id = 'extra-' + grid.childElementCount;
                grid.append(card);
            }
        </script>`;
        await route.fulfill({ response, body: body.replace('</body>', extras + '</body>') });
    });
    await page.reload();
    const unpinned = page.getByRole('button', { name: /^Pin /, pressed: false });
    const pinned = page.getByRole('button', { name: /^Pin /, pressed: true });
    for (let i = 0; i < 10; i++) await unpinned.first().click();
    await expect(pinned).toHaveCount(10);
    await unpinned.first().click();
    await expect(page.getByRole('status')).toContainText('Unpin one');
    await expect(pinned).toHaveCount(10);
    await pinned.first().click();
    await expect(pinned).toHaveCount(9);
    await unpinned.last().click();
    await page.reload();
    await expect(pinned).toHaveCount(10);
});

test('tabs share pins and ignore duplicate or retired tool IDs', async ({ page, context }) => {
    const other = await context.newPage();
    await other.goto('/');
    await other.evaluate(() => {
        localStorage.setItem(
            'keeler-pinned-tools',
            JSON.stringify(['retired', 'mini-piano', 'mini-piano'])
        );
    });
    await expect(page.locator('h3').first()).toHaveText('Mini Piano');
    await page.getByRole('button', { name: 'Pin JSON Formatter' }).click();
    await expect(page.getByRole('status')).toContainText('2 of 10');
    await expect(other.locator('h3').first()).toHaveText('JSON Formatter');
    await expect(other.locator('h3').nth(1)).toHaveText('Mini Piano');
    await other.evaluate(() => localStorage.clear());
    await expect(page.getByRole('button', { name: /^Pin /, pressed: true })).toHaveCount(0);
});

test('pins and view controls still work when local storage is blocked', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
            get() {
                throw new DOMException('Storage blocked', 'SecurityError');
            },
        });
    });
    await page.reload();
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.locator('#tool-grid')).toHaveClass('list-view');
    await expect(page.getByRole('status')).toContainText('Could not save the view');
    await page.getByRole('button', { name: 'Pin Mini Piano' }).click();
    await expect(page.locator('h3').first()).toHaveText('Mini Piano');
    await expect(page.getByRole('status')).toContainText('Could not save pins');
});
