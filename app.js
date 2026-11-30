import { addWatch, anyRunning, elapsedMs, findWatch, formatElapsed, pauseWatch, removeWatch, resetWatch, startWatch, toggleLock } from './stopwatch.js';
import { browserStorage, loadWatches, saveWatches } from './storage.js';
import { createScreenLock } from './wakeLock.js';

const list_element = document.getElementById('watchList');
const add_button = document.getElementById('addWatch');

let watches = [];
let confirm_id = null;
let frame_id = 0;
const screen_lock = createScreenLock(navigator);
const storage = browserStorage(window);

function iconHtml(name)
{
    return ('<svg class="icon"><use href="#i-' + name + '"/></svg>');
}

function disabledAttr(watch)
{
    if (watch.locked)
        return (' disabled');
    return ('');
}

function topHtml(watch, number)
{
    let html;

    html = '<div class="watchTop">';
    html += '<span class="watchNumber">#' + number;
    if (watch.locked)
        html += ' · KİLİTLİ';
    html += '</span>';
    html += '<div class="watchTools">';
    if (watch.locked)
        html += '<button class="iconButton isLocked" type="button" data-action="lock" aria-pressed="true" aria-label="Kronometre ' + number + ' kilidini aç">' + iconHtml('lock') + '</button>';
    else
        html += '<button class="iconButton" type="button" data-action="lock" aria-pressed="false" aria-label="Kronometre ' + number + ' kilitle">' + iconHtml('unlock') + '</button>';
    html += '<button class="iconButton deleteButton" type="button" data-action="ask-delete" aria-label="Kronometre ' + number + ' sil"' + disabledAttr(watch) + '>' + iconHtml('trash') + '</button>';
    html += '</div>';
    html += '</div>';
    return (html);
}

function buttonsHtml(watch, number)
{
    let html;

    if (confirm_id === watch.id)
    {
        html = '<div class="deleteConfirm">';
        html += '<span>Bu kronometre silinsin mi?</span>';
        html += '<button class="dangerButton" type="button" data-action="delete">Sil</button>';
        html += '<button class="secondaryButton" type="button" data-action="cancel">Vazgeç</button>';
        html += '</div>';
        return (html);
    }
    html = '<div class="watchButtons">';
    if (watch.running)
        html += '<button class="primaryButton" type="button" data-action="toggle">' + iconHtml('pause') + 'Durdur</button>';
    else if (watch.accumulated_ms > 0)
        html += '<button class="goButton" type="button" data-action="toggle">' + iconHtml('play') + 'Devam</button>';
    else
        html += '<button class="goButton" type="button" data-action="toggle">' + iconHtml('play') + 'Başlat</button>';
    html += '<button class="secondaryButton" type="button" data-action="reset" aria-label="Kronometre ' + number + ' sıfırla"' + disabledAttr(watch) + '>' + iconHtml('restart') + '</button>';
    html += '</div>';
    return (html);
}

function cardClass(watch)
{
    let name;

    name = 'watchCard';
    if (watch.running)
        name += ' isRunning';
    if (watch.accumulated_ms > 0)
        name += ' hasTime';
    if (watch.locked)
        name += ' isLocked';
    return (name);
}

function renderList()
{
    let html;
    let watch;
    let now;
    let i;

    now = Date.now();
    html = '';
    for (i = 0; i < watches.length; i++)
    {
        watch = watches[i];
        html += '<article class="' + cardClass(watch) + '" data-id="' + watch.id + '">';
        html += topHtml(watch, i + 1);
        html += '<div class="watchTime">' + formatElapsed(elapsedMs(watch, now)) + '</div>';
        html += buttonsHtml(watch, i + 1);
        html += '</article>';
    }
    if (watches.length === 0)
        html = '<p class="emptyNote">Kronometre yok. Aşağıdan ekleyebilirsin.</p>';
    list_element.innerHTML = html;
}

function updateTimes()
{
    let cards;
    let card;
    let watch;
    let time_element;
    let text;
    let now;
    let i;

    now = Date.now();
    cards = list_element.querySelectorAll('.watchCard.isRunning');
    for (i = 0; i < cards.length; i++)
    {
        card = cards[i];
        watch = findWatch(watches, Number(card.dataset.id));
        if (watch === null)
            continue;
        time_element = card.querySelector('.watchTime');
        text = formatElapsed(elapsedMs(watch, now));
        if (time_element.textContent !== text)
            time_element.textContent = text;
    }
}

// The frame loop runs only while a watch runs, so an idle phone does no work.
function frame()
{
    updateTimes();
    if (anyRunning(watches))
        frame_id = requestAnimationFrame(frame);
    else
        frame_id = 0;
}

function ensureTicking()
{
    if (frame_id === 0 && anyRunning(watches))
        frame_id = requestAnimationFrame(frame);
}

function syncScreenLock()
{
    screen_lock.sync(anyRunning(watches) && document.visibilityState === 'visible');
}

function changed()
{
    saveWatches(storage, watches);
    renderList();
    syncScreenLock();
    ensureTicking();
}

// iOS pauses the page in the background; on return the times are recomputed from timestamps.
function onVisibilityChange()
{
    if (document.visibilityState === 'visible')
    {
        renderList();
        ensureTicking();
    }
    syncScreenLock();
}

function handleAction(action, watch)
{
    let now;

    now = Date.now();
    if (action === 'toggle')
    {
        if (watch.running)
            pauseWatch(watch, now);
        else
            startWatch(watch, now);
    }
    else if (action === 'reset')
        resetWatch(watch);
    else if (action === 'lock')
    {
        toggleLock(watch);
        if (confirm_id === watch.id)
            confirm_id = null;
    }
    else if (action === 'ask-delete' && !watch.locked)
        confirm_id = watch.id;
    else if (action === 'cancel')
        confirm_id = null;
    else if (action === 'delete')
    {
        removeWatch(watches, watch.id);
        confirm_id = null;
    }
    changed();
}

function onListClick(event)
{
    let button;
    let card;
    let watch;

    button = event.target.closest('button[data-action]');
    if (button === null)
        return;
    card = button.closest('.watchCard');
    watch = findWatch(watches, Number(card.dataset.id));
    if (watch === null)
        return;
    handleAction(button.dataset.action, watch);
}

function onAddClick()
{
    let watch;
    let card;

    watch = addWatch(watches);
    confirm_id = null;
    changed();
    card = list_element.querySelector('[data-id="' + watch.id + '"]');
    if (card !== null)
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function registerOffline()
{
    try
    {
        if ('serviceWorker' in navigator)
            await navigator.serviceWorker.register('./sw.js');
    }
    catch (error)
    {
        // Without a service worker the app still works online.
        return;
    }

    try
    {
        if (navigator.storage && typeof navigator.storage.persist === 'function')
            await navigator.storage.persist();
    }
    catch (error)
    {
        // Persistent storage is only a request; iOS may refuse it.
        return;
    }
}

function boot()
{
    watches = loadWatches(storage);
    if (watches.length === 0)
        addWatch(watches);
    document.addEventListener('visibilitychange', onVisibilityChange);
    list_element.addEventListener('click', onListClick);
    add_button.addEventListener('click', onAddClick);
    renderList();
    syncScreenLock();
    ensureTicking();
    registerOffline();
}

boot();
