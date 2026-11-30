# Chronometer+

A simple web app for running as many stopwatches at the same time as you need,
for example one for the whole workout and one for the rest between sets.

Live: https://bugrackm.github.io/My-Chronometer/

## Features

- Any number of independent stopwatches: start, pause, resume, reset, delete.
- Lock a stopwatch so it cannot be reset or deleted by accident; it still starts and pauses.
- Times come from start timestamps, so they stay right while the phone is locked
  or the app is closed; running stopwatches keep running after a restart.
- The screen stays on while a stopwatch runs (Screen Wake Lock, iOS 18.4+).
- Works offline after the first visit (service worker).
- Light and dark look follow the system setting.

## Install on iPhone

Open Chronometer+ in Safari, tap Share, then choose Add to Home Screen.
Launch Chronometer+ from its Home Screen icon once while online so it can
download the files it needs. After that, it works offline.

## Files

```text
├── index.html           # page and icon sprite
├── style.css            # look (light and dark)
├── app.js               # interface
├── stopwatch.js         # stopwatch logic
├── storage.js           # saving to localStorage
├── wakeLock.js          # keeping the screen on
├── sw.js                # offline cache
├── manifest.webmanifest # home screen app settings
├── icons/               # app icons (icon.svg is the source)
├── tools/               # stamp-cache.mjs
└── tests/               # Node test suite
```

## Tests

The tests use Node's built-in test runner (Node 18 or newer) and need no dependencies:

```sh
node --test "tests/*.test.mjs"
```

## Releasing

After changing any app file, run `node tools/stamp-cache.mjs` to refresh the
service worker's cache version. The offline tests fail if the version is stale.

## License

MIT, see [LICENSE](LICENSE). Line icons are adapted from Feather (MIT).
