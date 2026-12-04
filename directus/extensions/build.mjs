import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('.', import.meta.url));
const extensions = readdirSync(root, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name !== 'node_modules')
  .filter(entry => existsSync(resolve(root, entry.name, 'package.json')))
  .filter(entry => JSON.parse(readFileSync(resolve(root, entry.name, 'package.json'), 'utf8'))['directus:extension'])
  .map(entry => entry.name).sort();
const requested = process.argv.slice(2);
if (requested.some(name => !extensions.includes(name))) throw new Error('Unknown extension directory.');
for (const name of requested.length ? requested : extensions) {
  console.log(`Building ${name}`);
  execFileSync(process.execPath, [resolve(root, 'node_modules/@directus/extensions-sdk/cli.js'), 'build'], {
    cwd: resolve(root, name), stdio: 'inherit',
  });
}
