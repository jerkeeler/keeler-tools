import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.use({ serviceWorkers: 'block' });

test('only production pages initialize Plausible through the proxy, once per visit', async ({
    page,
}) => {
    const requests: string[] = [];
    await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (route.request().isNavigationRequest()) {
            const file = new URL(`../dist${url.pathname}index.html`, import.meta.url);
            return route.fulfill({ path: fileURLToPath(file) });
        }
        if (!['stats.keeler.dev', 'plausible.io'].includes(url.hostname)) return route.abort();

        requests.push(url.href);
        return route.fulfill({
            contentType: 'application/javascript',
            body: `window.plausible = {
                init(options) {
                    performance.mark('plausible.init', { detail: options?.endpoint });
                }
            };`,
        });
    });

    for (const path of ['/', '/tools/anchor-alarm/']) {
        await page.goto(path);
        expect(requests).toHaveLength(0);
        await page.goto('https://tools.keeler.dev' + path);
        expect(requests).toEqual(['https://stats.keeler.dev/js/tools.js']);
        const endpoints = await page.evaluate(() =>
            performance
                .getEntriesByName('plausible.init')
                .map((mark) => (mark as PerformanceMark).detail)
        );
        expect(endpoints).toEqual(['https://stats.keeler.dev/api/event']);
        requests.length = 0;
    }
});
