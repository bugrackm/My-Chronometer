const CACHE_VERSION = '3005686ed94d';
const CACHE_PREFIX = 'my-chronometer-';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const PRECACHE = [
    './',
    'index.html',
    'style.css',
    'app.js',
    'stopwatch.js',
    'storage.js',
    'wakeLock.js',
    'manifest.webmanifest',
    'icons/icon-180.png',
    'icons/icon-192.png',
    'icons/icon-512.png'
];

// cache: 'reload' skips the HTTP cache (GitHub Pages: max-age=600), so a new
// version is never filled with the previous release's files.
async function installCache()
{
    let cache;
    let requests;
    let i;

    cache = await caches.open(CACHE_NAME);
    requests = [];
    for (i = 0; i < PRECACHE.length; i++)
        requests.push(new Request(PRECACHE[i], { cache: 'reload' }));
    await cache.addAll(requests);
    await self.skipWaiting();
}

async function activateCache()
{
    let cache_names;
    let cache_name;

    cache_names = await caches.keys();
    for (cache_name of cache_names)
    {
        if (cache_name.startsWith(CACHE_PREFIX) && cache_name !== CACHE_NAME)
            await caches.delete(cache_name);
    }
    await self.clients.claim();
}

async function respondFromCache(request)
{
    let cache;
    let response;

    cache = await caches.open(CACHE_NAME);
    if (request.mode === 'navigate')
        response = await cache.match('index.html', { ignoreSearch: true });
    else
        response = await cache.match(request);
    if (response)
        return (response);
    return (fetch(request));
}

self.addEventListener('install', (event) =>
{
    event.waitUntil(installCache());
});

self.addEventListener('activate', (event) =>
{
    event.waitUntil(activateCache());
});

self.addEventListener('fetch', (event) =>
{
    let request;

    request = event.request;
    if (request.method === 'GET' && new URL(request.url).origin === self.location.origin)
        event.respondWith(respondFromCache(request));
});
