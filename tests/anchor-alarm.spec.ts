import { expect, test, type Page } from '@playwright/test';

const path = '/tools/anchor-alarm/';
const savedTrack = 'anchor-alarm.track.v1';

async function instrument(page: Page) {
    await page.addInitScript(() => {
        let report: PositionCallback;
        let fail: PositionErrorCallback;
        let gain: GainNode;
        let polls = 0;
        let released = false;
        const createGain = AudioContext.prototype.createGain;
        AudioContext.prototype.createGain = function () {
            gain = createGain.call(this);
            return gain;
        };
        Object.defineProperty(navigator, 'wakeLock', {
            value: {
                request: async () =>
                    Object.assign(new EventTarget(), {
                        release: () => {
                            released = true;
                        },
                    }),
            },
        });
        Object.defineProperty(navigator, 'geolocation', {
            value: {
                watchPosition(success: PositionCallback, error: PositionErrorCallback) {
                    report = success;
                    fail = error;
                    return 7;
                },
                clearWatch(id: number) {
                    if (id === 7) document.body.dataset.cleared = 'yes';
                },
                getCurrentPosition() {
                    polls++;
                },
            },
        });
        Object.defineProperty(window, 'DeviceOrientationEvent', {
            value: { requestPermission: async () => 'granted' },
        });
        window.addEventListener('fix', (event) => {
            const { east, north, accuracy, age } = (event as CustomEvent).detail;
            // Start just west of the date line at 60 degrees north.
            const longitude = 179.9999 + east / 55597.46;
            report({
                coords: {
                    latitude: 60 + north / 111194.92,
                    longitude: longitude > 180 ? longitude - 360 : longitude,
                    accuracy,
                },
                timestamp: Date.now() - age,
            } as GeolocationPosition);
        });
        window.addEventListener('deny', () => fail({ code: 1 } as GeolocationPositionError));
        window.addEventListener('interrupt', () => (gain.context as AudioContext).suspend());
        window.addEventListener('inspect', () => {
            document.body.dataset.volume = String(gain.gain.value);
            document.body.dataset.polls = String(polls);
            document.body.dataset.released = String(released);
        });
    });
}

async function fix(page: Page, east = 0, north = 0, accuracy = 2, age = 0) {
    await page.evaluate((detail) => window.dispatchEvent(new CustomEvent('fix', { detail })), {
        east,
        north,
        accuracy,
        age,
    });
}

async function inspect(page: Page) {
    return page.evaluate(() => {
        window.dispatchEvent(new Event('inspect'));
        return { ...document.body.dataset };
    });
}

async function arm(page: Page, heading = '0') {
    await page.locator('#bearing').fill(heading);
    await page.locator('#arm').click();
    await expect(page.locator('#wake')).toHaveText('Held awake');
}

test('compass, unit conversions, radius validation and navigation', async ({ page, isMobile }) => {
    await instrument(page);
    await page.goto(path);
    const compass = page.getByRole('button', { name: 'Use compass' });
    if (isMobile) await compass.tap();
    else await compass.press('Enter');
    await page.evaluate(() => {
        window.dispatchEvent(
            Object.assign(new Event('deviceorientation'), { absolute: false, alpha: 65 })
        );
    });
    await expect(page.locator('#bearing')).toHaveValue('');
    await page.evaluate(() => {
        window.dispatchEvent(
            Object.assign(new Event('deviceorientationabsolute'), { absolute: true, alpha: 270 })
        );
    });
    await expect(page.locator('#bearing')).toHaveValue('90');
    await compass.click();
    await page.evaluate(() => {
        window.dispatchEvent(
            Object.assign(new Event('deviceorientation'), { webkitCompassHeading: 323.6 })
        );
    });
    await expect(page.locator('#bearing')).toHaveValue('324');
    await page.locator('#meters').click();
    await expect(page.locator('#limit')).toHaveText('30.5 m');
    await page.getByRole('button', { name: 'Increase radius' }).press('Space');
    await expect(page.locator('#limit')).toHaveText('35.5 m');
    await page.locator('#radius').fill('12');
    await page.locator('#arm').click();
    await expect(page.locator('#status')).toHaveText('Preview');
    await page.getByRole('link', { name: 'Back to tools' }).click();
    await expect(page).toHaveURL('/');
});

test('trips immediately on crossing, keeps sounding on return and replays after a reload', async ({
    page,
    isMobile,
}) => {
    await instrument(page);
    await page.goto(path);
    await page.locator('#test').click();
    await expect.poll(async () => (await inspect(page)).volume).toBe('1');
    await page.locator('#test').click();
    expect((await inspect(page)).volume).toBe('0');
    await arm(page, '90');
    await fix(page);
    await expect(page.locator('#status')).toHaveText('Armed');
    await fix(page, 18.288);
    await expect(page.locator('#range')).toHaveText('0 ft');
    await fix(page, -12);
    await expect(page.locator('#margin')).toHaveText('0.6 ft');
    expect((await inspect(page)).volume).toBe('0');
    await fix(page, -13);
    await expect(page.getByRole('alert')).toContainText('outside');
    await fix(page, 10);
    expect((await inspect(page)).volume).toBe('1');
    if (isMobile) await page.locator('#stop').tap();
    else await page.locator('#stop').press('Enter');
    expect(await inspect(page)).toMatchObject({ volume: '0', released: 'true', cleared: 'yes' });
    await expect(page.locator('#time')).toContainText('3 of 3');
    await page.reload();
    await expect(page.locator('#status')).toHaveText('Preview');
    await page.locator('#last').click();
    const slider = page.getByRole('slider');
    await slider.press('Home');
    await expect(page.locator('#range')).toHaveText('60 ft');
    await slider.press('ArrowRight');
    await expect(page.locator('#remaining')).toContainText('Outside by');
    await page.locator('#play').click();
    await expect(page.locator('#time')).toContainText('3 of 3');
    await expect(page.locator('#trail')).toHaveAttribute('d', /L.*L/);
    page.on('dialog', (dialog) => dialog.accept());
    await page.locator('#forget').click();
    await page.reload();
    await expect(page.locator('#last')).toBeHidden();
});

test('rejects an imprecise origin, polls when stationary, records at intervals and alarms on stale GPS', async ({
    page,
}) => {
    await page.clock.install();
    await instrument(page);
    await page.goto(path);
    await arm(page);
    await fix(page, 0, 0, 100);
    await expect(page.locator('#notice')).toContainText('uncertainty');
    await expect(page.locator('#status')).toHaveText('Not armed');
    await fix(page);
    await page.clock.fastForward(10_100);
    await fix(page, 0, 4);
    await expect(page.locator('#range')).toHaveText('46.9 ft');
    expect((await inspect(page)).polls).toBe('1');
    const stored = await page.evaluate((key) => localStorage.getItem(key)!, savedTrack);
    expect(JSON.parse(stored).points).toHaveLength(2);
    expect(stored).not.toMatch(/latitude|longitude/);
    await page.clock.fastForward(20_000);
    await fix(page, 0, -100, 3, 25_000);
    await expect(page.locator('#status')).toHaveText('Armed');
    await page.clock.fastForward(11_000);
    await expect(page.locator('#alert')).toContainText('GPS lost');
    expect((await inspect(page)).volume).toBe('1');
    await page.locator('#stop').click();
    await fix(page, 500);
    await expect(page.locator('#status')).toHaveText('Replay');
});

test('handles denied GPS and permission loss after arming', async ({ page }) => {
    await instrument(page);
    await page.goto(path);
    await arm(page);
    await page.evaluate(() => window.dispatchEvent(new Event('deny')));
    await expect(page.locator('#notice')).toContainText('Allow precise location');
    await arm(page);
    await fix(page);
    await page.evaluate(() => window.dispatchEvent(new Event('deny')));
    await expect(page.locator('#alert')).toContainText('permission lost');
    expect((await inspect(page)).volume).toBe('1');
});

test('built file runs offline without other requests', async ({ page, context }) => {
    const file = new URL('../dist/tools/anchor-alarm/index.html', import.meta.url);
    const requests: string[] = [];
    page.on('request', (request) => {
        if (request.url() !== file.href) requests.push(request.url());
    });
    await instrument(page);
    await context.setOffline(true);
    await page.goto(file.href);
    await page.locator('#distance').fill('0');
    await arm(page);
    await fix(page);
    await fix(page, 0, 35);
    await expect(page.locator('#status')).toHaveText('Alarm');
    await page.locator('#stop').click();
    await expect(page.locator('#status')).toHaveText('Replay');
    expect(requests).toEqual([]);
});

test('alarms when repeated coarse fixes cannot resolve the radius', async ({ page }) => {
    await page.clock.install();
    await instrument(page);
    await page.goto(path);
    await arm(page);
    await fix(page);
    for (let i = 0; i < 2; i++) {
        await page.clock.fastForward(11_000);
        await fix(page, 0, 0, 50);
    }
    await expect(page.locator('#status')).toHaveText('Armed');
    await page.clock.fastForward(10_000);
    await expect(page.locator('#alert')).toContainText('GPS accuracy');
    expect((await inspect(page)).volume).toBe('1');
});

test('keeps the track in memory if storage fills up and releases the watch on cancel', async ({
    page,
}) => {
    await instrument(page);
    await page.addInitScript(() => {
        Storage.prototype.setItem = () => {
            throw new DOMException('Full', 'QuotaExceededError');
        };
    });
    await page.goto(path);
    await arm(page);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await fix(page);
    await expect(page.locator('#status')).toHaveText('Preview');
    await arm(page);
    await fix(page);
    await expect(page.locator('#notice')).toContainText('Storage unavailable');
    await fix(page, 0, -20);
    await expect(page.locator('#status')).toHaveText('Alarm');
    await page.locator('#stop').click();
    await expect(page.locator('#time')).toContainText('2 of 2');
    await page.locator('#new').click();
    await page.locator('#last').click();
    await expect(page.locator('#time')).toContainText('2 of 2');
});

test('monitors browser geolocation and jumps to a brief crossing in replay', async ({
    page,
    context,
}) => {
    await context.grantPermissions(['geolocation']);
    const origin = { latitude: 39.4, longitude: -75.9, accuracy: 3 };
    await context.setGeolocation(origin);
    await page.goto(path);
    await page.locator('#bearing').fill('180');
    await page.locator('#arm').click();
    await expect(page.locator('#status')).toHaveText('Armed');
    await context.setGeolocation({ ...origin, latitude: 39.4002 });
    await expect(page.locator('#status')).toHaveText('Alarm');
    await context.setGeolocation(origin);
    await expect(page.locator('#range')).toHaveText('60 ft');
    await page.locator('#stop').click();
    await page.getByRole('button', { name: /First crossing/ }).click();
    await expect(page.locator('#remaining')).toContainText('Outside by');
});

test('shows interrupted audio and restores sound on a user gesture', async ({ page }) => {
    await instrument(page);
    await page.goto(path);
    await arm(page);
    await fix(page);
    await page.evaluate(() => window.dispatchEvent(new Event('interrupt')));
    await expect(page.locator('#status')).toHaveText('Sound off');
    await page.getByRole('button', { name: 'Restore sound' }).click();
    await expect(page.locator('#status')).toHaveText('Armed');
});
