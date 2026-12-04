import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
delete manifest.devDependencies;
delete manifest.scripts;
// Directus validates `source` even in runtime-only packages; the source file
// itself is not loaded by the server and stays in the source workspace.
if (typeof manifest['directus:extension']?.source !== 'string') {
  throw new Error('Missing required directus:extension.source in source manifest.');
}
const destination = resolve(root, '../../extensions', manifest.name.replace(/^directus-extension-/, ''));
mkdirSync(resolve(destination, 'dist'), { recursive: true });
writeFileSync(resolve(destination, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
copyFileSync(resolve(root, 'dist/index.js'), resolve(destination, 'dist/index.js'));
console.log(destination);
