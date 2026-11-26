import test from 'node:test';
import assert from 'node:assert/strict';
import { addWatch, anyRunning, findWatch, removeWatch, startWatch } from '../stopwatch.js';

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
