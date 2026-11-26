import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const repo_url = new URL('../', import.meta.url);
const worker_url = new URL('sw.js', repo_url);

export function readWorkerConfig(worker_source)
{
    let config;

    config = runInNewContext(worker_source + '\n({ CACHE_VERSION, PRECACHE });', {
        self: {
            addEventListener()
            {
            }
        }
    }, { filename: 'sw.js' });
    return (config);
}

export function hashPrecache(precache)
{
    let hash;
    let paths;
    let path;

    hash = createHash('sha256');
    paths = Array.from(precache).sort();
    for (path of paths)
    {
        if (path !== './')
            hash.update(readFileSync(new URL(path, repo_url)));
    }
    return (hash.digest('hex').slice(0, 12));
}

function stampCache()
{
    let worker_source;
    let config;
    let version;
    let stamped_source;

    worker_source = readFileSync(worker_url, 'utf8');
    config = readWorkerConfig(worker_source);
    version = hashPrecache(config.PRECACHE);
    stamped_source = worker_source.replace(/^const CACHE_VERSION = '[^']*';$/m, "const CACHE_VERSION = '" + version + "';");
    if (config.CACHE_VERSION !== version && stamped_source === worker_source)
        throw new Error('Could not update CACHE_VERSION in sw.js');
    if (stamped_source !== worker_source)
        writeFileSync(worker_url, stamped_source);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    stampCache();
