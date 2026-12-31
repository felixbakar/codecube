import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from '../scripts/build.js';
import { VERSION } from '../src/version.js';
import { commands } from '../src/game/commands.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(ROOT, file), 'utf8');

test('the version is the same everywhere', async () => {
  assert.equal(JSON.parse(await read('package.json')).version, VERSION);
  const [, newest] = (await read('CHANGELOG.md')).match(/^## (\d+\.\d+\.\d+)/m);
  assert.equal(newest, VERSION);
});

test('every import points to a file that exists', async () => {
  const files = (await readdir(path.join(ROOT, 'src'), { recursive: true })).filter((file) => file.endsWith('.js'));
  assert.ok(files.length > 20);
  for (const file of files) {
    const source = await read(path.join('src', file));
    for (const [, target] of source.matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) {
      assert.ok(existsSync(path.join(ROOT, 'src', path.dirname(file), target)), `${file} imports ${target}`);
    }
  }
});

test('the page only uses relative addresses, so it works under /codecube/', async () => {
  const html = await read('index.html');
  for (const [, address] of html.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(address, /^\.\//);
});

test('the build saves every file for offline use', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'codecube-'));
  try {
    const files = await build(out);
    const worker = await readFile(path.join(out, 'sw.js'), 'utf8');
    assert.ok(!worker.includes('__VERSION__') && !worker.includes('__FILES__'));
    for (const file of files) assert.ok(worker.includes(`"./${file}"`), file);
    for (const file of ['index.html', 'src/main.js', 'styles/map.css', 'assets/hero.webp', 'manifest.webmanifest']) assert.ok(files.includes(file), file);
    const html = await readFile(path.join(out, 'index.html'), 'utf8');
    const [, version] = html.match(/rel="modulepreload" href="\.\/src\/main\.js\?v=(\w{12})"/);
    assert.ok(worker.includes(`"${version}"`));
    const manifest = JSON.parse(await readFile(path.join(out, 'manifest.webmanifest'), 'utf8'));
    for (const { src } of manifest.icons) assert.ok(files.includes(src), src);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('the built site can not mix files from two versions', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'codecube-'));
  try {
    const files = await build(out);
    const html = await readFile(path.join(out, 'index.html'), 'utf8');
    const [, version] = html.match(/src="\.\/src\/main\.js\?v=(\w+)"/);
    assert.ok(!html.includes('rel="stylesheet"'), 'the styles are inside the page');
    assert.ok(html.includes('.code.has-colors') && !html.includes('url("../'));
    for (const file of files.filter((name) => name.endsWith('.js'))) {
      const source = await readFile(path.join(out, file), 'utf8');
      for (const [, address] of source.matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) assert.ok(address.endsWith(`.js?v=${version}`), `${file} imports ${address}`);
    }
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('every command is explained and does exactly one kind of thing', () => {
  for (const [name, command] of Object.entries(commands)) {
    assert.ok(command.help, `${name} needs help text`);
    assert.equal(Boolean(command.run) + Boolean(command.read), 1, name);
    assert.equal(command.returns === 'void', Boolean(command.run), name);
    assert.ok(command.group, `${name} needs a group`);
    assert.equal(command.names?.length ?? 0, command.params.length, `${name} needs a name for every value`);
    if (command.show) assert.ok(command.read, name);
  }
});

/** Runs the built service worker against a pretend server and returns what it saved. */
async function install(out, changeFile = (file, data) => data) {
  const saved = new Map();
  const handlers = {};
  const cache = { put: async (key, response) => { saved.set(key, response); } };
  const world = {
    self: { addEventListener: (name, handler) => { handlers[name] = handler; } },
    caches: { open: async () => cache, delete: async () => saved.clear() },
    fetch: async ({ url }) => {
      const file = url.split('?')[0].replace('./', '') || 'index.html';
      return new Response(changeFile(file, await readFile(path.join(out, file))));
    },
    Request: class { constructor(url) { this.url = url; } },
    setTimeout: (done) => done(),
    Response, Uint8Array, crypto, Promise, Object, Error,
  };
  vm.runInNewContext(await readFile(path.join(out, 'sw.js'), 'utf8'), world);
  let work;
  handlers.install({ waitUntil: (promise) => { work = promise; } });
  await work.catch(() => {});
  return saved;
}

test('an update is saved whole, or not at all when one file is still old', async () => {
  const out = await mkdtemp(path.join(os.tmpdir(), 'codecube-'));
  try {
    const files = await build(out);
    assert.equal((await install(out)).size, files.length + 1);
    assert.equal((await install(out, (file, data) => (file === 'src/ui/mapView.js' ? '// an older copy' : data))).size, 0);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});
