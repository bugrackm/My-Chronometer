import test from 'node:test';
import assert from 'node:assert/strict';
import { createWatch, elapsedMs, startWatch, pauseWatch, resetWatch, formatElapsed } from '../stopwatch.js';

test('a new watch is stopped at zero', () =>
{
    let watch;

    watch = createWatch(1);
    assert.equal(watch.running, false);
    assert.equal(elapsedMs(watch, 5000), 0);
});

test('start, pause and resume add up the running parts only', () =>
{
    let watch;

    watch = createWatch(1);
    startWatch(watch, 1000);
    assert.equal(elapsedMs(watch, 4000), 3000);
    pauseWatch(watch, 4000);
    assert.equal(elapsedMs(watch, 9000), 3000);
    startWatch(watch, 10000);
    assert.equal(elapsedMs(watch, 12500), 5500);
});

test('a locked phone (a long gap between frames) still gives the right time', () =>
{
    let watch;

    watch = createWatch(1);
    startWatch(watch, 0);
    assert.equal(elapsedMs(watch, 45 * 60 * 1000), 45 * 60 * 1000);
});

test('starting a running watch or pausing a stopped one changes nothing', () =>
{
    let watch;

    watch = createWatch(1);
    startWatch(watch, 1000);
    startWatch(watch, 3000);
    assert.equal(elapsedMs(watch, 4000), 3000);
    pauseWatch(watch, 4000);
    pauseWatch(watch, 8000);
    assert.equal(elapsedMs(watch, 8000), 3000);
});

test('reset stops the watch and clears its time', () =>
{
    let watch;

    watch = createWatch(1);
    startWatch(watch, 0);
    resetWatch(watch);
    assert.equal(watch.running, false);
    assert.equal(elapsedMs(watch, 60000), 0);
});

test('watches run independently of each other', () =>
{
    let total;
    let rest;

    total = createWatch(1);
    rest = createWatch(2);
    startWatch(total, 0);
    startWatch(rest, 10000);
    pauseWatch(rest, 70000);
    resetWatch(rest);
    startWatch(rest, 100000);
    assert.equal(elapsedMs(total, 130000), 130000);
    assert.equal(elapsedMs(rest, 130000), 30000);
});

test('a clock moved backwards never gives a negative running part', () =>
{
    let watch;

    watch = createWatch(1);
    watch.accumulated_ms = 2000;
    startWatch(watch, 50000);
    assert.equal(elapsedMs(watch, 40000), 2000);
});

test('formatElapsed shows tenths under an hour and H:MM:SS from an hour on', () =>
{
    assert.equal(formatElapsed(0), '0:00.0');
    assert.equal(formatElapsed(5340), '0:05.3');
    assert.equal(formatElapsed(59999), '0:59.9');
    assert.equal(formatElapsed(60000), '1:00.0');
    assert.equal(formatElapsed(3599999), '59:59.9');
    assert.equal(formatElapsed(3600000), '1:00:00');
    assert.equal(formatElapsed(3600000 + 125000), '1:02:05');
    assert.equal(formatElapsed(-50), '0:00.0');
});
