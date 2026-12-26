import { expect, test } from '@playwright/test';

const path = '/tools/the-rewaking/';

test('follow the music, pause, and return to the directory', async ({ page, isMobile }) => {
    await page.goto(path);
    const play = page.getByRole('button', { name: 'Play', exact: true });
    if (isMobile) await play.tap();
    else await play.press('Space');
    await expect(page.locator('.note.live')).toHaveCount(4);
    await expect(page.locator('#elapsed')).toHaveText('0:01');
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.locator('.note.live')).toHaveCount(0);
    await expect(play).toBeVisible();

    const seek = page.getByRole('slider');
    await seek.press('ArrowRight');
    await expect(seek).toHaveAttribute('aria-valuetext', /measure 2$/);
    await seek.press('End');
    await expect(seek).toHaveAttribute('aria-valuetext', '3:14, measure 42');
    await play.click();
    await expect(page.locator('#bar')).toHaveText('1');
    const home = page.getByRole('link', { name: 'Back to tools' });
    await expect(home).toHaveAttribute('href', '/');
    await home.click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('link', { name: 'The Rewaking', exact: true })).toBeVisible();
});

test('seek on the note display and listen to the first tenor cluster', async ({
    page,
    isMobile,
}) => {
    await page.goto(path);
    const seek = page.getByRole('slider');
    const width = await seek.evaluate((element) => element.clientWidth);
    const position = { x: Math.round(width / 2), y: 25 };
    if (isMobile) await seek.tap({ position });
    else await seek.click({ position });
    await expect(page.locator('#bar')).toHaveText('22');
    await page.getByRole('button', { name: 'Rehearsal notes' }).click();
    await page.getByRole('button', { name: '10 · Tuning' }).click();
    await expect(page.locator('#play')).toBeInViewport();
    await expect(page.locator('.lane').first().locator('.live')).toHaveCount(3);
    await expect(page.locator('.lane').nth(1).locator('.live')).toHaveCount(2);
});

test('jump to the clock, isolate a part, and restore the previous mix', async ({ page }) => {
    await page.goto(path);
    const bass = page.getByRole('button', { name: 'Bass II', exact: true });
    const solo = page.getByRole('button', { name: 'Solo Tenor I', exact: true });
    await bass.click();
    await solo.click();
    await expect(page.locator('.track button:first-child[aria-pressed=true]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Text & theme' }).click();
    await page.getByRole('button', { name: /22 · The clock/ }).click();
    await expect(page.locator('#bar')).toHaveText('22');
    await expect(page.locator('#title')).toHaveText('A clock starts ticking');
    await page.getByLabel('Playback speed').selectOption('0.5');
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await solo.click();
    await expect(bass).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.track button:first-child[aria-pressed=true]')).toHaveCount(3);
    await page.getByRole('button', { name: 'Return to start' }).click();
    await expect(page.locator('#bar')).toHaveText('1');
    await expect(page.locator('#title')).toHaveText('The first breath');
});

test('the built file plays all eleven closing lines offline on a narrow screen', async ({
    page,
    context,
}) => {
    const requests: string[] = [];
    page.on('request', (request) => {
        if (!request.isNavigationRequest()) requests.push(request.url());
    });
    await context.setOffline(true);
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto(new URL('../dist/tools/the-rewaking/index.html', import.meta.url).href);
    await page.getByRole('button', { name: 'Voices & divisi' }).click();
    await expect(page.getByRole('heading', { name: /eleven lines/ })).toBeVisible();
    await page.getByRole('button', { name: '41 · Soli' }).click();
    const seek = page.getByRole('slider');
    await seek.press('ArrowRight');
    await expect(page.locator('#bar')).toHaveText('42');
    await expect(page.locator('.note.live')).toHaveCount(11);
    await expect(page.locator('.lane').first().locator('.live')).toHaveCount(6);
    await page.getByRole('button', { name: 'Rehearsal notes' }).click();
    await expect(page.locator('#rehearsal')).toContainText('C♯5');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect(requests).toEqual([]);
});

test('render the full synthetic performance without silent gaps or clipping', async ({ page }) => {
    await page.addInitScript(() => {
        // Run the same Web Audio graph faster than real time, with room for the reverb tail.
        window.AudioContext = class extends OfflineAudioContext {
            constructor() {
                super(2, 196 * 24000, 24000);
                Object.assign(window, { render: this });
            }
            async resume() {}
        } as unknown as typeof AudioContext;
    });
    await page.goto(path);
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    const levels = await page.evaluate(async () => {
        const context = (window as unknown as { render: OfflineAudioContext }).render;
        const buffer = await context.startRendering();
        return [0, 1].map((side) => {
            const samples = buffer.getChannelData(side);
            const peaks = [];
            for (let second = 0; second < 193; second++) {
                const first = second * buffer.sampleRate;
                let peak = 0;
                for (const sample of samples.subarray(first, first + buffer.sampleRate)) {
                    peak = Math.max(peak, Math.abs(sample));
                }
                peaks.push(peak);
            }
            return { min: Math.min(...peaks), max: Math.max(...peaks) };
        });
    });
    for (const { min, max } of levels) {
        expect(min).toBeGreaterThan(0.001);
        expect(max).toBeLessThan(1);
    }
});
