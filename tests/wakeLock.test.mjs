import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreenLock } from '../wakeLock.js';

// A fake navigator.wakeLock that counts requests and can drop the lock like iOS does.
function fakeNavigator(fail)
{
    let nav;

    nav = {
        requests: 0,
        active: null,
        wakeLock: {
            request: async (type) =>
            {
                let listeners;
                let sentinel;

                nav.requests++;
                if (fail || type !== 'screen')
                    throw new Error('NotAllowedError');
                listeners = [];
                sentinel = {
                    released: false,
                    addEventListener: (name, fn) => { listeners.push(fn); },
                    release: async () =>
                    {
                        sentinel.released = true;
                        for (const fn of listeners)
                            fn();
                    }
                };
                nav.active = sentinel;
                return (sentinel);
            }
        }
    };
    return (nav);
}

test('the lock is taken while a watch runs and let go when none runs', async () =>
{
    let nav;
    let screen_lock;

    nav = fakeNavigator(false);
    screen_lock = createScreenLock(nav);
    await screen_lock.sync(true);
    assert.equal(screen_lock.isHeld(), true);
    await screen_lock.sync(true);
    assert.equal(nav.requests, 1);
    await screen_lock.sync(false);
    assert.equal(screen_lock.isHeld(), false);
    assert.equal(nav.active.released, true);
});

test('a lock dropped by the system (page hidden) is taken again on the next sync', async () =>
{
    let nav;
    let screen_lock;

    nav = fakeNavigator(false);
    screen_lock = createScreenLock(nav);
    await screen_lock.sync(true);
    await nav.active.release();
    assert.equal(screen_lock.isHeld(), false);
    await screen_lock.sync(true);
    assert.equal(screen_lock.isHeld(), true);
    assert.equal(nav.requests, 2);
});

test('a refused request (Low Power Mode) or a missing API does not throw', async () =>
{
    let screen_lock;

    screen_lock = createScreenLock(fakeNavigator(true));
    await screen_lock.sync(true);
    assert.equal(screen_lock.isHeld(), false);
    screen_lock = createScreenLock({});
    await screen_lock.sync(true);
    assert.equal(screen_lock.isHeld(), false);
});

test('a lock granted after every watch stopped is released at once', async () =>
{
    let nav;
    let screen_lock;
    let pending;

    nav = fakeNavigator(false);
    screen_lock = createScreenLock(nav);
    pending = screen_lock.sync(true);
    await screen_lock.sync(false);
    await pending;
    assert.equal(screen_lock.isHeld(), false);
    assert.equal(nav.active.released, true);
});

// Like a real browser: the 'release' event arrives in a later task, and release() may reject.
function lateNavigator(release_fails)
{
    let nav;

    nav = {
        sentinels: [],
        wakeLock: {
            request: async () =>
            {
                let listeners;
                let sentinel;

                listeners = [];
                sentinel = {
                    released: false,
                    addEventListener: (name, fn) => { listeners.push(fn); },
                    release: async () =>
                    {
                        sentinel.released = true;
                        setTimeout(() =>
                        {
                            for (const fn of listeners)
                                fn();
                        }, 0);
                        if (release_fails)
                            throw new Error('InvalidStateError');
                    }
                };
                nav.sentinels.push(sentinel);
                return (sentinel);
            }
        }
    };
    return (nav);
}

function nextTask()
{
    return (new Promise((resolve) => { setTimeout(resolve, 5); }));
}

test('a late release event of an old lock does not drop the newer lock', async () =>
{
    let nav;
    let screen_lock;

    nav = lateNavigator(false);
    screen_lock = createScreenLock(nav);
    await screen_lock.sync(true);
    await screen_lock.sync(false);
    await screen_lock.sync(true);
    await nextTask();
    assert.equal(screen_lock.isHeld(), true);
    await screen_lock.sync(false);
    assert.equal(nav.sentinels.length, 2);
    assert.equal(nav.sentinels[1].released, true);
});

test('a release that rejects does not throw out of sync', async () =>
{
    let screen_lock;

    screen_lock = createScreenLock(lateNavigator(true));
    await screen_lock.sync(true);
    await screen_lock.sync(false);
    await nextTask();
    assert.equal(screen_lock.isHeld(), false);
});
