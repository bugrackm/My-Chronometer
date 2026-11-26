// Keeps the screen on while a stopwatch runs. The system drops the lock when the
// page is hidden, so sync() is called again on every change and on return.
// Browsers without the Screen Wake Lock API are skipped silently.

export function createScreenLock(nav)
{
    let lock;
    let requesting;
    let wanted;

    lock = null;
    requesting = false;
    wanted = false;

    // The release event of an old lock can arrive after a newer lock was taken.
    function watchRelease(sentinel)
    {
        sentinel.addEventListener('release', function ()
        {
            if (lock === sentinel)
                lock = null;
        });
    }

    async function releaseQuietly(sentinel)
    {
        try
        {
            await sentinel.release();
        }
        catch (error)
        {
            // Already released by the system; nothing left to do.
            return;
        }
    }

    async function acquire()
    {
        let sentinel;

        requesting = true;
        try
        {
            sentinel = await nav.wakeLock.request('screen');
        }
        catch (error)
        {
            sentinel = null;
        }
        requesting = false;
        if (sentinel === null)
            return;
        if (!wanted)
        {
            await releaseQuietly(sentinel);
            return;
        }
        lock = sentinel;
        watchRelease(sentinel);
    }

    async function sync(should_hold)
    {
        let old_lock;

        wanted = should_hold;
        if (!nav || !nav.wakeLock)
            return;
        if (should_hold && lock === null && !requesting)
            await acquire();
        else if (!should_hold && lock !== null)
        {
            old_lock = lock;
            lock = null;
            await releaseQuietly(old_lock);
        }
    }

    function isHeld()
    {
        return (lock !== null);
    }

    return ({ sync: sync, isHeld: isHeld });
}
