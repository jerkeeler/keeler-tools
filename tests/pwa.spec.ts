import { expect, test } from '@playwright/test';
import { tools } from '../src/data/tools';

test('the launch screen and page backgrounds match the dark directory', async ({
    page,
    request,
}) => {
    const manifest = await (await request.get('/manifest.json')).json();
    expect(manifest.background_color).toBe('#060d18');
    expect(manifest.theme_color).toBe(manifest.background_color);

    for (const path of [manifest.start_url, '/learnings/']) {
        await page.goto(path);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
            'content',
            manifest.theme_color
        );
        for (const selector of ['html', 'body', '.directory']) {
            await expect(page.locator(selector)).toHaveCSS('background-color', 'rgb(6, 13, 24)');
        }
    }

    await page.goto('/tools/random-picker/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(247, 251, 255)');
});

for (const path of ['/', '/learnings/', '/offline/', ...tools.map((tool) => tool.path + '/')]) {
    test(`Home Screen launches request persistence until granted on ${path}`, async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'standalone', { value: true });
            Object.defineProperty(navigator, 'storage', {
                value: {
                    persisted: async () => {
                        sessionStorage.checks = Number(sessionStorage.checks || 0) + 1;
                        return !!sessionStorage.requests;
                    },
                    persist: async () => {
                        sessionStorage.requests = Number(sessionStorage.requests || 0) + 1;
                        return true;
                    },
                },
            });
        });
        await page.goto(path);
        await page.reload();
        expect(await page.evaluate(() => [sessionStorage.checks, sessionStorage.requests])).toEqual(
            ['2', '1']
        );
    });
}

for (const mode of ['tab', 'denied', 'unsupported', 'error']) {
    test(`preferences still work without persistent storage (${mode})`, async ({ page }) => {
        const errors: Error[] = [];
        page.on('pageerror', (error) => errors.push(error));
        await page.addInitScript((mode) => {
            Object.defineProperty(navigator, 'standalone', { value: mode !== 'tab' });
            const storage = {
                persisted: async () => false,
                persist: async () => {
                    sessionStorage.requested = 'yes';
                    if (mode === 'error')
                        throw new DOMException('Storage blocked', 'SecurityError');
                    return false;
                },
            };
            Object.defineProperty(navigator, 'storage', {
                value: mode === 'unsupported' ? undefined : storage,
            });
        }, mode);
        await page.goto('/');
        await page.getByRole('button', { name: 'List view' }).click();
        await page.reload();
        await expect(page.locator('#tool-grid')).toHaveClass('list-view');
        expect(await page.evaluate(() => !!sessionStorage.requested)).toBe(
            mode === 'denied' || mode === 'error'
        );
        expect(errors).toEqual([]);
    });
}
