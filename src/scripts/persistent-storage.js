async function requestPersistentStorage() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!standalone || !navigator.storage?.persist) return;

    if (await navigator.storage.persisted?.()) return;
    await navigator.storage.persist();
}

requestPersistentStorage().catch((error) => {
    console.warn('Could not request persistent storage', error);
});
