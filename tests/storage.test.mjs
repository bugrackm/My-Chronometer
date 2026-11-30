import test from 'node:test';
import assert from 'node:assert/strict';
import { addWatch, elapsedMs, pauseWatch, startWatch } from '../stopwatch.js';
import { STORAGE_KEY, browserStorage, loadWatches, parseWatches, saveWatches } from '../storage.js';

function fakeStorage()
{
    let items;

    items = new Map();
    return ({
        getItem: (key) => (items.has(key) ? items.get(key) : null),
        setItem: (key, value) => { items.set(key, String(value)); }
    });
}

test('saved watches load back the same', () =>
{
    let storage;
    let watches;

    storage = fakeStorage();
    watches = [];
    addWatch(watches);
    addWatch(watches);
    startWatch(watches[0], 1000);
    startWatch(watches[1], 2000);
    pauseWatch(watches[1], 5000);
    assert.equal(saveWatches(storage, watches), true);
    assert.deepEqual(loadWatches(storage), watches);
});

test('a watch saved while running keeps running with the right time after reopening', () =>
{
    let storage;
    let watches;
    let loaded;

    storage = fakeStorage();
    watches = [];
    addWatch(watches);
    startWatch(watches[0], 10000);
    saveWatches(storage, watches);
    loaded = loadWatches(storage);
    assert.equal(loaded[0].running, true);
    assert.equal(elapsedMs(loaded[0], 10000 + 20 * 60 * 1000), 20 * 60 * 1000);
});

test('nothing saved, broken JSON or a non-list gives an empty list', () =>
{
    let storage;

    storage = fakeStorage();
    assert.deepEqual(loadWatches(storage), []);
    storage.setItem(STORAGE_KEY, '{not json');
    assert.deepEqual(loadWatches(storage), []);
    assert.deepEqual(parseWatches('{"id": 1}'), []);
    assert.deepEqual(parseWatches(null), []);
});

test('malformed watches and duplicate ids are dropped, good ones kept', () =>
{
    let text;
    let watches;

    text = JSON.stringify([
        { id: 1, running: false, started_at: 0, accumulated_ms: 500 },
        { id: 1, running: false, started_at: 0, accumulated_ms: 900 },
        { id: 2, running: 'yes', started_at: 0, accumulated_ms: 0 },
        { id: 3, running: false, started_at: 0, accumulated_ms: -4 },
        { id: 0, running: false, started_at: 0, accumulated_ms: 0 },
        { id: 4.5, running: false, started_at: 0, accumulated_ms: 0 },
        null,
        { id: 6, running: true, started_at: 0, accumulated_ms: 0 },
        { id: 2 ** 53, running: false, started_at: 0, accumulated_ms: 0 },
        { id: 5, running: true, started_at: 1700000000000, accumulated_ms: 0, extra: 'x' }
    ]);
    watches = parseWatches(text);
    assert.deepEqual(watches, [
        { id: 1, running: false, started_at: 0, accumulated_ms: 500, locked: false },
        { id: 5, running: true, started_at: 1700000000000, accumulated_ms: 0, locked: false }
    ]);
});

test('a storage that throws does not crash loading or saving', () =>
{
    let broken;

    broken = {
        getItem: () => { throw new Error('denied'); },
        setItem: () => { throw new Error('quota'); }
    };
    assert.deepEqual(loadWatches(broken), []);
    assert.equal(saveWatches(broken, []), false);
});

test('blocked storage (reading localStorage throws) gives no storage instead of a crash', () =>
{
    let blocked_window;

    blocked_window = {};
    Object.defineProperty(blocked_window, 'localStorage', { get: () => { throw new Error('SecurityError'); } });
    assert.equal(browserStorage(blocked_window), null);
    assert.deepEqual(loadWatches(null), []);
    assert.equal(saveWatches(null, []), false);
    assert.equal(browserStorage({ localStorage: fakeStorage() }) !== null, true);
});

test('the lock is saved, and watches saved before locks existed load unlocked', () =>
{
    let storage;
    let watches;
    let old_text;

    storage = fakeStorage();
    watches = [];
    addWatch(watches);
    watches[0].locked = true;
    saveWatches(storage, watches);
    assert.equal(loadWatches(storage)[0].locked, true);
    old_text = JSON.stringify([{ id: 1, running: false, started_at: 0, accumulated_ms: 700 }]);
    assert.equal(parseWatches(old_text)[0].locked, false);
    assert.equal(parseWatches(old_text)[0].accumulated_ms, 700);
});
