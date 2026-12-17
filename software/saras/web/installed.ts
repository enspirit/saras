// saras as an application installed on a device: the worker that lets a browser install it and open it
// without a connection (./worker.ts), and what the page tells it. Decision 0096.

/** What this page loaded: itself, and every file it asked for. The worker keeps those of the interface only. */
const loaded = (): string[] => ['/', ...performance.getEntriesByType('resource').map((entry) => entry.name)];

/** Tells the worker in charge what the page loaded: it keeps what it has not. */
const tell = (): void => navigator.serviceWorker.controller?.postMessage({ keep: loaded() });

/**
 * Starts the worker, where the browser has one, and tells it what the page loaded before it was there,
 * so that the device keeps the interface as it is now; and tells the one that takes over, when a new version comes.
 * A browser without one, or an address that is not secure, shows saras as before.
 */
export function keepInterface(): void {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('controllerchange', tell);
  void navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(tell).catch(() => {});
}
