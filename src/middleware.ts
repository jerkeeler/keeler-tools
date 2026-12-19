import { defineMiddleware } from 'astro:middleware';
import storageScript from './scripts/persistent-storage.js?raw';

// Standalone HTML tools bypass Layout.astro and must work without fetching scripts.
export const onRequest = defineMiddleware(async (_, next) => {
    const response = await next();
    if (!response.body || !response.headers.get('content-type')?.startsWith('text/html')) {
        return response;
    }

    const html = await response.text();
    const script = `<script type="module">${storageScript}</script>`;
    const page = new Response(
        html.replace(/<\/head>/i, () => script + '</head>'),
        response
    );
    page.headers.delete('content-length');
    return page;
});
