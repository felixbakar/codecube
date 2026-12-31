/**
 * Puts the site together in dist/. There is no bundler: the browser loads the
 * modules as they are. The build only adds what has to know every file:
 *   - sw.js with the files to save for offline use, and a hash of each one
 *   - modulepreload links, so the browser can fetch all modules at once
 *   - ?v=… on the address of every module and the styles inside index.html, so a
 *     browser can never mix files from two versions
 */
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = ['index.html', 'manifest.webmanifest', 'src', 'styles', 'assets'];

async function listFiles(folder, base = folder) {
  const entries = await readdir(folder, { withFileTypes: true });
  const lists = await Promise.all(entries.map((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  }));
  return lists.flat().sort();
}

const digest = (data) => createHash('sha256').update(data).digest('hex');

/** One number for the whole site. It changes when any file does. */
async function versionOf(folder, files) {
  const hash = createHash('sha256');
  for (const file of files) hash.update(file).update(await readFile(path.join(folder, file)));
  return hash.digest('hex').slice(0, 12);
}

export async function build(out = path.join(ROOT, 'dist')) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const source of SOURCES) {
    await cp(path.join(ROOT, source), path.join(out, source), { recursive: true, filter: (file) => !file.endsWith('.md') });
  }

  const files = await listFiles(out);
  const version = await versionOf(out, files);
  for (const file of files.filter((name) => name.endsWith('.js'))) {
    const source = await readFile(path.join(out, file), 'utf8');
    await writeFile(path.join(out, file), source.replace(/((?:from|import)\s+'\.[^']+\.js)'/g, `$1?v=${version}'`));
  }

  const page = path.join(out, 'index.html');
  const preload = files.filter((file) => file.startsWith('src/')).map((file) => `<link rel="modulepreload" href="./${file}?v=${version}">`).join('\n  ');
  let html = (await readFile(page, 'utf8'))
    .replace(/<!-- modulepreload .*?-->/, preload)
    .replace('src="./src/main.js"', `src="./src/main.js?v=${version}"`);
  for (const [link, address] of html.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)">/g)) {
    const css = await readFile(path.join(out, address), 'utf8');
    html = html.replace(link, () => `<style>\n${css.replaceAll('url("../', 'url("./')}</style>`);
  }
  await writeFile(page, html);

  const hashes = {};
  for (const file of files) hashes[`./${file}`] = digest(await readFile(path.join(out, file))).slice(0, 16);
  hashes['./'] = hashes['./index.html'];
  const worker = await readFile(path.join(ROOT, 'scripts/sw.template.js'), 'utf8');
  await writeFile(path.join(out, 'sw.js'), worker
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace("'__FILES__'", JSON.stringify(hashes, null, 2)));

  // GitHub Pages shows this for unknown addresses. Send people to the start page.
  await writeFile(path.join(out, '404.html'), '<!doctype html><meta charset="utf-8"><title>CodeCube</title><meta http-equiv="refresh" content="0; url=/codecube/"><a href="/codecube/">CodeCube</a>\n');
  await writeFile(path.join(out, '.nojekyll'), '');
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = await build();
  console.log(`Built dist/ with ${files.length} files.`);
}
