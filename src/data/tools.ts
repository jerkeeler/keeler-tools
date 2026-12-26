export interface Tool {
    id: string;
    title: string;
    description: string;
    path: string;
    createdAt: string;
    emoji: string;
}

export const tools: Tool[] = [
    {
        id: 'the-rewaking',
        title: 'The Rewaking',
        description:
            'Hear each voice in Augusta Read Thomas’s choral setting of a poem by William Carlos Williams.',
        path: '/tools/the-rewaking',
        createdAt: '2026-12-26T11:19:04-05:00',
        emoji: '🎶',
    },
    {
        id: 'anchor-alarm',
        title: 'Anchor Alarm',
        description: 'Watch your swing radius with GPS and replay your boat’s track.',
        path: '/tools/anchor-alarm',
        createdAt: '2026-12-18T20:47:26-05:00',
        emoji: '⚓',
    },
    {
        id: 'bohemia-tides',
        title: 'Bohemia Bay Tides',
        description: 'Explore high and low tides at Bohemia Bay Yacht Harbour in Maryland.',
        path: '/tools/bohemia-tides',
        createdAt: '2026-12-18T20:05:55-05:00',
        emoji: '🌊',
    },
    {
        id: 'sun-angle-compass',
        title: 'Sun Angle Compass',
        description: "Track the sun's azimuth, elevation, and today's insolation curve.",
        path: '/tools/sun-angle-compass',
        createdAt: '2026-01-03T13:17:21-05:00',
        emoji: '☀️',
    },
    {
        id: 'random-picker',
        title: 'Random Picker',
        description: 'Enter your options and let the dice choose one at random.',
        path: '/tools/random-picker',
        createdAt: '2026-01-03T14:44:14-05:00',
        emoji: '🎲',
    },
    {
        id: 'days-until-calculator',
        title: 'Days Until Calculator',
        description: 'Count the days, weeks, and months until an important date.',
        path: '/tools/days-until-calculator',
        createdAt: '2026-01-05T10:00:00-05:00',
        emoji: '📅',
    },
    {
        id: 'mini-piano',
        title: 'Mini Piano',
        description: 'Play an 88-key piano with your keyboard or touchscreen.',
        path: '/tools/mini-piano',
        createdAt: '2026-01-21T10:00:00-05:00',
        emoji: '🎹',
    },
    {
        id: 'chromatic-tuner',
        title: 'Chromatic Tuner',
        description: 'Check your pitch in real time and see how many cents sharp or flat you are.',
        path: '/tools/chromatic-tuner',
        createdAt: '2026-01-22T10:00:00-05:00',
        emoji: '🎸',
    },
    {
        id: 'json-formatter',
        title: 'JSON Formatter',
        description: 'Format raw or minified JSON with consistent indentation.',
        path: '/tools/json-formatter',
        createdAt: '2026-02-07T10:00:00-05:00',
        emoji: '🔧',
    },
    {
        id: 'qr-code-creator',
        title: 'QR Code Creator',
        description: 'Create QR codes for URLs, WiFi, and contacts with your own logo.',
        path: '/tools/qr-code-creator',
        createdAt: '2026-02-09T10:00:00-05:00',
        emoji: '📱',
    },
];
