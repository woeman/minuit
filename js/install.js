// Registers the service worker that makes Minuit installable and playable offline (see sw.js).
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  try {
    await navigator.serviceWorker.register('sw.js');
    const { active } = await navigator.serviceWorker.ready;
    await document.fonts.ready;
    active.postMessage({ keep: [location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(r => r.name)] });
  } catch (err) { console.warn('service worker', err); }
});
