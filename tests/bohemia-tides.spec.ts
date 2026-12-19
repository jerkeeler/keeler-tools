import { expect, test } from '@playwright/test';

const path = '/tools/bohemia-tides/';
const now = new Date('2026-06-15T16:45:00Z');

test.use({ timezoneId: 'America/Los_Angeles', reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(now);
});

test('follows Maryland time, selects tide events and returns home', async ({ page }) => {
    await page.goto(path);
    const date = page.getByLabel('Harbor date');
    const time = page.getByLabel('Harbor time');
    await expect(date).toHaveValue('2026-06-15');
    await expect(time).toHaveValue('12:45');
    await expect(page.locator('#direction')).toHaveText('Falling');
    await expect(page.locator('#next')).toContainText('4h 47m');
    await expect(page.locator('.event strong')).toHaveText([
        '3:39 AM',
        '10:30 AM',
        '5:32 PM',
        '11:09 PM',
    ]);
    await page.getByRole('button', { name: /High tide.*10:30 AM/ }).click();
    await expect(time).toHaveValue('10:30');
    await expect(page.locator('#feet')).toHaveText('2.98');
    await expect(page.locator('#direction')).toHaveText('High tide');

    const slider = page.getByRole('slider');
    await expect(page.locator('#tag')).toHaveText('10:30 AM');
    await slider.press('Home');
    await slider.press('ArrowRight');
    await expect(time).toHaveValue('00:01');
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(date).toHaveValue('2026-06-14');
    await page.getByRole('button', { name: 'Next day' }).click();
    await expect(date).toHaveValue('2026-06-15');
    await page.clock.setFixedTime(new Date('2026-06-16T04:02:00Z'));
    await page.getByRole('button', { name: 'Now' }).click();
    await expect(time).toHaveValue('00:02');
    await expect(date).toHaveValue('2026-06-16');
    await page.getByRole('link', { name: 'Back to tools' }).click();
    await expect(page).toHaveURL('/');
});

test('keeps the selection centered while dragging, scrolling and tapping across dates', async ({
    page,
    isMobile,
}) => {
    await page.goto(path);
    const slider = page.getByRole('slider');
    const date = page.getByLabel('Harbor date');
    const time = page.getByLabel('Harbor time');
    const timeline = page.locator('#timeline');
    const centered = async () => {
        const plot = await page.locator('#plot').boundingBox();
        const marker = await page.locator('#marker').boundingBox();
        expect(marker!.x + marker!.width / 2).toBeCloseTo(plot!.x + plot!.width / 2, 0);
    };
    await centered();
    await date.fill('2026-12-31');
    await time.fill('23:30');
    await centered();
    await slider.scrollIntoViewIfNeeded();
    const rect = (await slider.boundingBox())!;
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - rect.width / 4, y, { steps: 6 });
    await page.mouse.up();
    await expect(date).toHaveValue('2027-01-01');
    await expect(time).toHaveValue(/^05:(2[4-9]|3[0-6])$/);
    await centered();
    const offset = await timeline.getAttribute('transform');
    const scroll = (deltaX: number) =>
        isMobile ? slider.dispatchEvent('wheel', { deltaX }) : page.mouse.wheel(deltaX, 0);
    await scroll(rect.width / 8);
    await expect(time).toHaveValue(/^08:(2[0-9]|3[0-9])$/);
    await expect(timeline).not.toHaveAttribute('transform', offset!);
    await centered();
    await slider.click({ position: { x: rect.width / 4, y: 60 } });
    await expect(time).toHaveValue(/^02:(2[0-9]|3[0-9])$/);
    await scroll(-rect.width / 4);
    await expect(date).toHaveValue('2026-12-31');
    await centered();
    await page.getByRole('button', { name: 'Now' }).click();
    await expect(time).toHaveValue('12:45');
    await centered();
});

test('handles both Maryland clock changes', async ({ page }) => {
    await page.goto(path);
    const time = page.getByLabel('Harbor time');
    const date = page.getByLabel('Harbor date');
    const slider = page.getByRole('slider');
    await date.fill('2026-03-08');
    await time.fill('02:15');
    await expect(page.getByRole('status')).toContainText('jump forward');
    await expect(time).toHaveValue('03:15');
    await time.fill('01:45');
    await slider.press('PageUp');
    await expect(time).toHaveValue('03:45');
    await date.fill('2026-11-01');
    await time.fill('01:30');
    await expect(page.locator('#zone')).toHaveText('EDT');
    await slider.press('PageUp');
    await expect(time).toHaveValue('01:30');
    await expect(page.locator('#zone')).toHaveText('EST');
});

test('matches NOAA predictions and bounds day navigation offline', async ({ page, context }) => {
    const file = new URL('../dist/tools/bohemia-tides/index.html', import.meta.url);
    const requests: string[] = [];
    page.on('request', (request) => {
        if (request.url() !== file.href) requests.push(request.url());
    });
    await context.setOffline(true);
    await page.goto(file.href);
    const date = page.getByLabel('Harbor date');
    // NOAA CO-OPS predictions for station 8573903, local time, MLLW in feet.
    const samples = [
        ['1900-06-15', '11:00', 2.831],
        ['1976-02-29', '09:00', 2.023],
        ['2000-11-06', '11:00', 0.372],
        ['2026-01-04', '05:00', -0.32],
        ['2026-06-15', '10:00', 2.935],
        ['2076-12-19', '14:00', 1.256],
    ] as const;
    for (const [day, time, feet] of samples) {
        await date.fill(day);
        await page.getByLabel('Harbor time').fill(time);
        const predicted = Number(await page.locator('#feet').innerText());
        expect(Math.abs(predicted - feet), day).toBeLessThan(0.025);
    }
    await date.fill('1900-01-01');
    await expect(page.getByRole('button', { name: 'Previous day' })).toBeDisabled();
    await page.getByRole('slider').press('Home');
    await page.getByRole('slider').press('ArrowLeft');
    await expect(date).toHaveValue('1900-01-01');
    await expect(page.getByLabel('Harbor time')).toHaveValue('00:00');
    await date.fill('2099-12-31');
    await expect(page.getByRole('button', { name: 'Next day' })).toBeDisabled();
    await page.getByRole('slider').press('End');
    await page.getByRole('slider').press('ArrowRight');
    await expect(date).toHaveValue('2099-12-31');
    await expect(page.getByLabel('Harbor time')).toHaveValue('23:59');
    await expect(page.locator('#next')).toContainText(/tide in/);
    await expect(page.getByRole('link', { name: 'Back to tools' })).toHaveAttribute('href', '/');
    expect(requests).toEqual([]);
});

test('respects reduced motion, plays and pauses waves, and explains the station', async ({
    page,
}) => {
    await page.goto(path);
    const play = page.getByRole('button', { name: 'Play animation' });
    await play.click();
    await page.getByRole('button', { name: 'Pause animation' }).click();
    await expect(play).toBeVisible();
    await page.getByRole('button', { name: 'About tides' }).click();
    await expect(page.getByRole('dialog')).toContainText('Town Point Wharf');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('updates the light and lunar disk when the chart moves through twilight', async ({ page }) => {
    await page.goto(path);
    const time = page.getByLabel('Harbor time');
    const light = page.locator('#light');
    const slider = page.getByRole('slider');
    await expect(light).toHaveText('Daylight');
    await time.fill('20:30');
    await expect(light).toHaveText('Daylight');
    await time.fill('20:45');
    await expect(light).toHaveText('Civil twilight');
    await slider.press('PageUp');
    await expect(light).toHaveText('Nautical twilight');
    await time.fill('22:00');
    await expect(light).toHaveText('Astronomical twilight');
    await slider.press('PageUp');
    await expect(light).toHaveText('Night');
    await page.getByLabel('Harbor date').fill('2026-12-18');
    await time.fill('22:30');
    await expect(page.locator('#phase')).toHaveText('Waxing gibbous');
    await expect(page.locator('#illumination')).toHaveText('70% illuminated');
    await expect(page.locator('#lit')).toHaveAttribute('transform', 'scale(1)');
});

test('estimates sunrise, sunset and lunar illumination offline in Maryland time', async ({
    page,
    context,
}) => {
    // US Naval Observatory Sun and Moon data for one day, 39.485 N, 75.8917 W.
    const samples = [
        ['1976-02-29', '6:38 AM', '5:55 PM', 'New moon', 0],
        ['2026-06-15', '5:36 AM', '8:33 PM', 'Waxing crescent', 1],
        ['2026-06-22', '5:37 AM', '8:34 PM', 'Waxing gibbous', 58],
        ['2026-06-29', '5:39 AM', '8:35 PM', 'Full moon', 100],
        ['2026-12-18', '7:19 AM', '4:42 PM', 'Waxing gibbous', 65],
        ['2076-12-19', '7:20 AM', '4:43 PM', 'Waning crescent', 39],
    ] as const;
    await context.setOffline(true);
    await page.goto(new URL('../dist/tools/bohemia-tides/index.html', import.meta.url).href);
    await page.getByLabel('Harbor time').fill('12:00');
    for (const [date, sunrise, sunset, phase, illumination] of samples) {
        await page.getByLabel('Harbor date').fill(date);
        await expect(page.locator('#sunrise')).toHaveText(sunrise);
        await expect(page.locator('#sunset')).toHaveText(sunset);
        await expect(page.locator('#phase')).toHaveText(phase);
        await expect(page.locator('#illumination')).toHaveText(illumination + '% illuminated');
    }
    await expect(page.locator('#lit')).toHaveAttribute('transform', 'scale(-1,1)');
});

test('shows moonrise and moonset for the selected Maryland date, including missing events', async ({
    page,
    context,
}) => {
    // USNO rise and set times for the marina, including the 23- and 25-hour days.
    const samples = [
        ['1976-02-29', '6:06 AM', '5:56 PM'],
        ['2026-03-08', 'None', '9:34 AM'],
        ['2026-06-15', '5:39 AM', '9:44 PM'],
        ['2026-06-19', '10:43 AM', 'None'],
        ['2026-06-22', '2:01 PM', '12:59 AM'],
        ['2026-11-01', '11:25 PM', '1:12 PM'],
        ['2076-12-19', '12:31 AM', '12:57 PM'],
    ];
    await context.setOffline(true);
    await page.goto(new URL('../dist/tools/bohemia-tides/index.html', import.meta.url).href);
    const date = page.getByLabel('Harbor date');
    const moonrise = page.locator('#moonrise');
    for (const [day, rise, set] of samples) {
        await date.fill(day);
        await expect(moonrise).toHaveText(rise);
        await expect(page.locator('#moonset')).toHaveText(set);
    }
    await date.fill('2026-07-06');
    await page.getByLabel('Harbor time').fill('23:30');
    await expect(moonrise).toHaveText('None');
    await expect(page.locator('#light')).toHaveText('Night');
    await expect(page.locator('#phase')).toHaveText('Waning gibbous');
    await page.getByRole('slider').press('PageUp');
    await expect(date).toHaveValue('2026-07-07');
    await expect(moonrise).toHaveText('12:06 AM');
    await expect(page.locator('#moonset')).toHaveText('1:18 PM');
});
