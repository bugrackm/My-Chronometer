import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { hashPrecache, readWorkerConfig } from '../tools/stamp-cache.mjs';

const repo_url = new URL('../', import.meta.url);
const site_url = new URL('https://example.test/My-Chronometer/');
const worker_source = readFileSync(new URL('sw.js', repo_url), 'utf8');
const { CACHE_VERSION, PRECACHE } = readWorkerConfig(worker_source);

function assertPrecached(path, source_path)
{
    let source_url;
    let asset_url;
    let entry;

    source_url = new URL(source_path, site_url);
    asset_url = new URL(path, source_url);
    for (entry of PRECACHE)
    {
        if (new URL(entry, site_url).href === asset_url.href)
            return;
    }
    assert.fail(source_path + ' references an uncached file: ' + path);
}

test('every precache file exists', () =>
{
    let path;

    for (path of PRECACHE)
    {
        if (path !== './')
            assert.ok(statSync(new URL(path, repo_url)).isFile(), path);
    }
});

test('local HTML assets are precached', () =>
{
    let html;
    let match;
    let path;

    html = readFileSync(new URL('index.html', repo_url), 'utf8');
    html = html.replace(/<!--[\s\S]*?-->/g, '');
    for (match of html.matchAll(/\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi))
    {
        path = match[1] ?? match[2] ?? match[3];
        if (!/^(?:#|\/\/|[a-z][a-z\d+.-]*:)/i.test(path))
            assertPrecached(path, 'index.html');
    }
});

test('relative imports in precached JavaScript are precached', () =>
{
    let path;
    let source;
    let match;

    for (path of PRECACHE)
    {
        if (!path.endsWith('.js'))
            continue;
        source = readFileSync(new URL(path, repo_url), 'utf8');
        for (match of source.matchAll(/^\s*import\s+(?:[^'";]*?\bfrom\s*)?['"](\.\.?\/[^'"]+)['"]/gm))
            assertPrecached(match[1], path);
    }
});

test('manifest icons exist and are precached', () =>
{
    let manifest;
    let icon;

    manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', repo_url), 'utf8'));
    for (icon of manifest.icons)
    {
        assertPrecached(icon.src, 'manifest.webmanifest');
        assert.ok(statSync(new URL(icon.src, repo_url)).isFile(), icon.src);
    }
});

test('the cache version matches the precache files', () =>
{
    assert.equal(CACHE_VERSION, hashPrecache(PRECACHE), 'Run node tools/stamp-cache.mjs');
});
