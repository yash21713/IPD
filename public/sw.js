const shell = 'jansathi-shell-v1';

function isAsset(url) {
  return url.origin === self.location.origin && /^\/assets\/[a-z0-9_.-]+$/i.test(url.pathname);
}

async function rememberAssets(cache, text) {
  const urls = new Set(text.match(/\/assets\/[a-z0-9_.-]+\.(?:js|css|webp|woff2)/gi) ?? []);
  await Promise.all([...urls].map(async path => {
    if (await cache.match(path)) return;
    const response = await fetch(path);
    if (!response.ok) return;
    await cache.put(path, response.clone());
    if (path.endsWith('.css')) await rememberAssets(cache, await response.text());
  }));
}

async function home(preload = false) {
  const cache = await caches.open(shell);
  const response = await fetch('/', { cache: 'no-cache' });
  if (!response.ok) throw new Error('App shell unavailable');
  if (preload) await rememberAssets(cache, await response.clone().text());
  await cache.put('/', response.clone());
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil(home(true).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith('jansathi-shell-') && name !== shell).map(name => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(home().catch(async () => (await caches.match('/')) ?? Response.error()));
    return;
  }
  if (isAsset(url)) {
    event.respondWith(caches.open(shell).then(async cache => {
      const saved = await cache.match(event.request);
      if (saved) return saved;
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    }));
  }
});
