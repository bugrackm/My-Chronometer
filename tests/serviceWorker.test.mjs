import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const worker_source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

// Runs sw.js in a sandbox with fake worker globals and returns its event handlers.
function loadWorker()
{
    let world;
    let context;

    world = {
        handlers: {},
        cached: [],
        deleted: [],
        cache_names: ['my-chronometer-old', 'other-app'],
        skipped: false
    };
    context = {
        self: {
            location: { origin: 'https://example.test' },
            addEventListener: (name, fn) => { world.handlers[name] = fn; },
            skipWaiting: async () => { world.skipped = true; },
            clients: { claim: async () => {} }
        },
        Request: class
        {
            constructor(url, options)
            {
                this.url = url;
                this.cache = options && options.cache ? options.cache : 'default';
            }
        },
        caches: {
            open: async () => ({
                addAll: async (requests) => { world.cached = requests; },
                match: async () => undefined
            }),
            keys: async () => world.cache_names,
            delete: async (name) => { world.deleted.push(name); return (true); }
        },
        URL: URL
    };
    vm.runInNewContext(worker_source, context);
    return (world);
}

async function fireEvent(world, name)
{
    let pending;

    pending = null;
    world.handlers[name]({ waitUntil: (promise) => { pending = promise; } });
    await pending;
}

test('install fetches every precached file past the HTTP cache', async () =>
{
    let world;
    let request;

    world = loadWorker();
    await fireEvent(world, 'install');
    assert.ok(world.cached.length > 0);
    for (request of world.cached)
    {
        assert.equal(typeof request, 'object', 'precache entry must be a Request');
        assert.equal(request.cache, 'reload', request.url);
    }
    assert.equal(world.skipped, true);
});

test('activate deletes only older caches of this app', async () =>
{
    let world;

    world = loadWorker();
    await fireEvent(world, 'activate');
    assert.deepEqual(world.deleted, ['my-chronometer-old']);
});
