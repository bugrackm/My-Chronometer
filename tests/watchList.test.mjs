import test from 'node:test';
import assert from 'node:assert/strict';
import { addWatch, anyRunning, elapsedMs, findWatch, pauseWatch, removeWatch, resetWatch, startWatch, toggleLock } from '../stopwatch.js';

test('addWatch gives each new watch an id above every id in the list', () =>
{
    let watches;

    watches = [];
    addWatch(watches);
    addWatch(watches);
    addWatch(watches);
    removeWatch(watches, 2);
    assert.equal(addWatch(watches).id, 4);
    assert.equal(watches[0].id, 1);
    assert.equal(watches[1].id, 3);
    assert.equal(watches[2].id, 4);
});

test('findWatch and removeWatch work by id and report a missing id', () =>
{
    let watches;

    watches = [];
    addWatch(watches);
    addWatch(watches);
    assert.equal(findWatch(watches, 2).id, 2);
    assert.equal(findWatch(watches, 9), null);
    assert.equal(removeWatch(watches, 9), false);
    assert.equal(removeWatch(watches, 1), true);
    assert.equal(watches.length, 1);
});

test('anyRunning is true only while some watch runs', () =>
{
    let watches;

    watches = [];
    assert.equal(anyRunning(watches), false);
    addWatch(watches);
    addWatch(watches);
    assert.equal(anyRunning(watches), false);
    startWatch(watches[1], 0);
    assert.equal(anyRunning(watches), true);
});

test('a locked watch cannot be reset or removed, but still starts and pauses', () =>
{
    let watches;
    let watch;

    watches = [];
    watch = addWatch(watches);
    assert.equal(watch.locked, false);
    startWatch(watch, 0);
    toggleLock(watch);
    assert.equal(watch.locked, true);
    resetWatch(watch);
    assert.equal(elapsedMs(watch, 5000), 5000);
    assert.equal(removeWatch(watches, watch.id), false);
    assert.equal(watches.length, 1);
    pauseWatch(watch, 6000);
    assert.equal(elapsedMs(watch, 9000), 6000);
    toggleLock(watch);
    resetWatch(watch);
    assert.equal(elapsedMs(watch, 9000), 0);
    assert.equal(removeWatch(watches, watch.id), true);
});
