/**
 * Puts the site together in dist/. There is no bundler: the browser loads the
 * modules as they are. The build only adds what has to know every file:
 *   - sw.js with the files to save for offline use, and a hash of each one
 *   - modulepreload links, so the browser can fetch all modules at once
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

export async function build(out = path.join(ROOT, 'dist')) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const source of SOURCES) {
    await cp(path.join(ROOT, source), path.join(out, source), { recursive: true, filter: (file) => !file.endsWith('.md') });
  }

  const files = await listFiles(out);
  const page = path.join(out, 'index.html');
  const preload = files.filter((file) => file.startsWith('src/')).map((file) => `<link rel="modulepreload" href="./${file}">`).join('\n  ');
  const html = await readFile(page, 'utf8');
  await writeFile(page, html.replace(/<!-- modulepreload .*?-->/, preload));

  const hash = createHash('sha256');
  const hashes = {};
  for (const file of files) {
    const data = await readFile(path.join(out, file));
    hash.update(file).update(data);
    hashes[`./${file}`] = createHash('sha256').update(data).digest('hex').slice(0, 16);
  }
  hashes['./'] = hashes['./index.html'];
  const worker = await readFile(path.join(ROOT, 'scripts/sw.template.js'), 'utf8');
  await writeFile(path.join(out, 'sw.js'), worker
    .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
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
