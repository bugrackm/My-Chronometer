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

    function onRelease()
    {
        lock = null;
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
            sentinel.release();
            return;
        }
        lock = sentinel;
        lock.addEventListener('release', onRelease);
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
            await old_lock.release();
        }
    }

    function isHeld()
    {
        return (lock !== null);
    }

    return ({ sync: sync, isHeld: isHeld });
}
