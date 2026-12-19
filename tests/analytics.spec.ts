import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.use({ serviceWorkers: 'block' });

test('only production pages initialize Plausible, once per visit', async ({ page }) => {
    const requests: string[] = [];
    await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (route.request().isNavigationRequest()) {
            const file = new URL(`../dist${url.pathname}index.html`, import.meta.url);
            return route.fulfill({ path: fileURLToPath(file) });
        }
        if (url.hostname !== 'plausible.io') return route.abort();

        requests.push(url.pathname);
        return route.fulfill({
            contentType: 'application/javascript',
            body: 'window.plausible = { init() { performance.mark("plausible.init"); } };',
        });
    });

    for (const path of ['/', '/tools/anchor-alarm/']) {
        await page.goto(path);
        expect(requests).toHaveLength(0);
        await page.goto('https://tools.keeler.dev' + path);
        expect(
            await page.evaluate(() => performance.getEntriesByName('plausible.init').length)
        ).toBe(1);
        expect(requests).toEqual(['/js/pa-okMc6bM5PAU143FpapTLS.js']);
        requests.length = 0;
    }
});
