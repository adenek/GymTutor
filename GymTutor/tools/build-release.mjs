/** Build a publishable release without .env, SQLite, saved settings or other personal files. */
import * as fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest, parsePackage, releasePath, versionParts, httpsURL } from '../updater.mjs';

export function buildRelease({ root, output, baseURL, notes = '' }) {
  root = path.resolve(root);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  versionParts(pkg.version);
  const files = [];
  function add(name) {
    if (!releasePath(name)) return;
    const target = path.join(root, name), stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Une version ne peut contenir que des fichiers ordinaires.');
    const bytes = fs.readFileSync(target);
    files.push({ path: name, content: bytes.toString('base64'), sha256: digest(bytes) });
  }
  function walk(folder) {
    for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const name = folder + '/' + entry.name;
      if (entry.isSymbolicLink()) throw new Error('Les liens symboliques sont interdits dans une version.');
      if (entry.isDirectory()) walk(name); else add(name);
    }
  }
  for (const name of fs.readdirSync(root).sort()) if (releasePath(name)) add(name);
  walk('static'); walk('curriculum');
  const bytes = Buffer.from(JSON.stringify({ application: 'GymTutor', format: 1, version: pkg.version, files }));
  parsePackage(bytes, pkg.version);
  const filename = `gymtutor-${pkg.version}.json`;
  const manifest = { application: 'GymTutor', format: 1, version: pkg.version, min_node: '22.13.0',
    package: baseURL ? httpsURL(filename, baseURL.endsWith('/') ? baseURL : baseURL + '/') : filename,
    sha256: digest(bytes), notes };
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, filename), bytes);
  fs.writeFileSync(path.join(output, 'gymtutor-update.json'), JSON.stringify(manifest, null, 2) + '\n');
  return { manifest, files: files.length, bytes: bytes.length, output };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
  const options = { root, output: path.join(root, 'releases', JSON.parse(fs.readFileSync(path.join(root, 'package.json'))).version) };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') options.output = path.resolve(args[++i]);
    else if (args[i] === '--base-url') options.baseURL = args[++i];
    else if (args[i] === '--notes') options.notes = args[++i];
    else throw new Error('Option inconnue : ' + args[i]);
  }
  const result = buildRelease(options);
  console.log(`Version ${result.manifest.version} : ${result.files} fichiers, ${result.bytes} octets.\nÀ publier : ${result.output}`);
}
