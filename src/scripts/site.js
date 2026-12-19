async function requestPersistentStorage() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!standalone || !navigator.storage?.persist) return;

    if (await navigator.storage.persisted?.()) return;
    await navigator.storage.persist();
}

requestPersistentStorage().catch((error) => {
    console.warn('Could not request persistent storage', error);
});

if (location.origin === 'https://tools.keeler.dev' && navigator.onLine) {
    const tracker = document.createElement('script');
    tracker.src = 'https://plausible.io/js/pa-okMc6bM5PAU143FpapTLS.js';
    tracker.onload = () => window.plausible?.init?.();
    document.head.append(tracker);
}
