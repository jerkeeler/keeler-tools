import { expect, test } from '@playwright/test';
import { learnings } from '../../src/data/learnings';

test('visual: learnings', async ({ page }) => {
    await page.goto('/learnings/');
    await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
    await expect(page).toHaveScreenshot('learnings.png', { fullPage: true });
});

test('read entries newest first, link to a note and return to tools', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Learnings' }).click();
    await expect(page).toHaveTitle('Learnings | Keeler Tools');

    const entries = page.getByRole('article');
    await expect(entries).toHaveCount(learnings.length);
    const dates = await entries
        .locator('time')
        .evaluateAll((times) => times.map((time) => time.getAttribute('datetime')));
    expect(dates).toEqual(
        learnings
            .map((entry) => entry.date)
            .sort()
            .reverse()
    );

    const note = learnings[1];
    await page.getByRole('link', { name: note.title }).click();
    await page.reload();
    await expect(page.locator('article:target')).toContainText(note.description);
    await page.getByRole('link', { name: 'Back to tools' }).click();
    await expect(page).toHaveURL('/');
});
