// Stopwatch logic. Time is never counted with a ticking timer: a running watch
// remembers when it started, so the elapsed time stays right while the phone is
// locked or the app is closed. Every function takes `now` (ms) as a parameter.

export function createWatch(id)
{
    let watch;

    watch = {
        id: id,
        running: false,
        started_at: 0,
        accumulated_ms: 0,
        locked: false
    };
    return (watch);
}

export function elapsedMs(watch, now)
{
    let running_part;

    if (!watch.running)
        return (watch.accumulated_ms);
    running_part = now - watch.started_at;
    if (running_part < 0)
        running_part = 0;
    return (watch.accumulated_ms + running_part);
}

export function startWatch(watch, now)
{
    if (watch.running)
        return;
    watch.running = true;
    watch.started_at = now;
}

export function pauseWatch(watch, now)
{
    if (!watch.running)
        return;
    watch.accumulated_ms = elapsedMs(watch, now);
    watch.running = false;
    watch.started_at = 0;
}

// A locked watch keeps its time: reset and remove do nothing until it is unlocked.
export function toggleLock(watch)
{
    watch.locked = !watch.locked;
}

export function resetWatch(watch)
{
    if (watch.locked)
        return;
    watch.running = false;
    watch.started_at = 0;
    watch.accumulated_ms = 0;
}

function padTwo(value)
{
    if (value < 10)
        return ("0" + value);
    return (String(value));
}

// Under an hour: M:SS.d (tenths). From an hour on: H:MM:SS.
export function formatElapsed(ms)
{
    let total_tenths;
    let total_seconds;
    let hours;
    let minutes;
    let seconds;
    let tenths;

    if (ms < 0)
        ms = 0;
    total_tenths = Math.floor(ms / 100);
    total_seconds = Math.floor(total_tenths / 10);
    tenths = total_tenths % 10;
    seconds = total_seconds % 60;
    minutes = Math.floor(total_seconds / 60) % 60;
    hours = Math.floor(total_seconds / 3600);
    if (hours > 0)
        return (hours + ":" + padTwo(minutes) + ":" + padTwo(seconds));
    return (minutes + ":" + padTwo(seconds) + "." + tenths);
}

// The watch list. A new watch gets an id above every id in the list, so ids stay unique.
export function addWatch(watches)
{
    let next_id;
    let i;

    next_id = 1;
    for (i = 0; i < watches.length; i++)
    {
        if (watches[i].id >= next_id)
            next_id = watches[i].id + 1;
    }
    watches.push(createWatch(next_id));
    return (watches[watches.length - 1]);
}

export function findWatch(watches, id)
{
    let i;

    for (i = 0; i < watches.length; i++)
    {
        if (watches[i].id === id)
            return (watches[i]);
    }
    return (null);
}

export function removeWatch(watches, id)
{
    let i;

    for (i = 0; i < watches.length; i++)
    {
        if (watches[i].id === id)
        {
            if (watches[i].locked)
                return (false);
            watches.splice(i, 1);
            return (true);
        }
    }
    return (false);
}

export function anyRunning(watches)
{
    let i;

    for (i = 0; i < watches.length; i++)
    {
        if (watches[i].running)
            return (true);
    }
    return (false);
}
