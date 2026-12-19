import { defineMiddleware } from 'astro:middleware';
import siteScript from './scripts/site.js?raw';

const script = `<script type="module">${siteScript}</script>`;

// Standalone HTML tools bypass Layout.astro and must work without fetching scripts.
export const onRequest = defineMiddleware(async (_, next) => {
    const response = await next();
    if (!response.body || !response.headers.get('content-type')?.startsWith('text/html')) {
        return response;
    }

    const html = await response.text();
    const page = new Response(
        html.replace(/<\/head>/i, () => script + '</head>'),
        response
    );
    page.headers.delete('content-length');
    return page;
});
