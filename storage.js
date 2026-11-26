// Saves the watch list in localStorage. A running watch is stored with its start
// timestamp, so after the app is closed and opened again it is still running and
// shows the right time.

export const STORAGE_KEY = 'my-chronometer.watches.v1';

function isWholeNumber(value)
{
    return (typeof value === 'number' && Number.isInteger(value));
}

function isTime(value)
{
    return (typeof value === 'number' && Number.isFinite(value) && value >= 0);
}

// Keeps only well-formed watches with unique ids; anything else is dropped.
export function parseWatches(text)
{
    let data;
    let watches;
    let item;
    let seen_ids;
    let i;

    watches = [];
    if (typeof text !== 'string')
        return (watches);
    try
    {
        data = JSON.parse(text);
    }
    catch (error)
    {
        return (watches);
    }
    if (!Array.isArray(data))
        return (watches);
    seen_ids = new Set();
    for (i = 0; i < data.length; i++)
    {
        item = data[i];
        if (item === null || typeof item !== 'object')
            continue;
        if (!isWholeNumber(item.id) || item.id < 1 || seen_ids.has(item.id))
            continue;
        if (typeof item.running !== 'boolean' || !isTime(item.started_at) || !isTime(item.accumulated_ms))
            continue;
        seen_ids.add(item.id);
        watches.push({
            id: item.id,
            running: item.running,
            started_at: item.started_at,
            accumulated_ms: item.accumulated_ms
        });
    }
    return (watches);
}

export function loadWatches(storage)
{
    let text;

    try
    {
        text = storage.getItem(STORAGE_KEY);
    }
    catch (error)
    {
        return ([]);
    }
    return (parseWatches(text));
}

// Returns false when the browser refuses to store (private mode, full disk).
export function saveWatches(storage, watches)
{
    try
    {
        storage.setItem(STORAGE_KEY, JSON.stringify(watches));
    }
    catch (error)
    {
        return (false);
    }
    return (true);
}
