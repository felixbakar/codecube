import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
    assert.ok(html.includes('rel="modulepreload" href="./src/main.js"'));
    const manifest = JSON.parse(await readFile(path.join(out, 'manifest.webmanifest'), 'utf8'));
    for (const { src } of manifest.icons) assert.ok(files.includes(src), src);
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
    if (command.show) assert.ok(command.read, name);
  }
});
