/** Keep the launcher alive while server files are replaced and SQLite is closed. */
import { fork } from 'node:child_process';
import * as fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installStaged, rollbackUpdate, finishUpdate, updateDirectory, atomicJSON, acquireAppLock } from './updater.mjs';

export async function launch({ root = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), startupTimeout = 30000 } = {}) {
  const release = acquireAppLock(root);
  try { return await launchLocked({ root, args, startupTimeout }); } finally { release(); }
}
async function launchLocked({ root, args, startupTimeout }) {
  const dataIndex = args.indexOf('--data-dir');
  const dataDir = path.resolve(dataIndex < 0 ? path.join(root, 'data') : args[dataIndex + 1]);
  fs.mkdirSync(dataDir, { recursive: true });
  if (rollbackUpdate(root, dataDir)) console.log('Mise à jour interrompue : version précédente et progrès restaurés.');
  let child, stopping = false, journal = null, restartPort;
  const stop = signal => { stopping = true; child?.kill(signal); };
  const interrupt = () => stop('SIGINT'), terminate = () => stop('SIGTERM');
  process.on('SIGINT', interrupt); process.on('SIGTERM', terminate);
  try {
    while (!stopping) {
      let ready = false, timedOut = false;
      const childArgs = [...args];
      const profileIndex = childArgs.indexOf('--data-dir');
      if (profileIndex >= 0) childArgs.splice(profileIndex, 2);
      childArgs.push('--data-dir', dataDir);
      if (restartPort) {
        const index = childArgs.indexOf('--port');
        if (index >= 0) childArgs.splice(index, 2);
        childArgs.push('--port', String(restartPort), '--no-browser');
      }
      child = fork(path.join(root, 'server.mjs'), childArgs, { cwd: root, windowsHide: true,
        stdio: ['inherit', 'inherit', 'inherit', 'ipc'], execArgv: [], env: { ...process.env, GYMTUTOR_SUPERVISED: '1' } });
      const timer = setTimeout(() => { timedOut = true; child.kill(); }, startupTimeout);
      child.on('message', message => {
        if (message?.type !== 'gymtutor:ready' || !Number.isInteger(message.port)) return;
        ready = true; restartPort = message.port; clearTimeout(timer);
        if (journal) { finishUpdate(dataDir, journal.version); journal = null; }
      });
      const code = await new Promise(resolve => {
        child.once('error', () => resolve(1)); child.once('exit', code => resolve(code ?? 1));
      });
      clearTimeout(timer);
      if (journal && (!ready || timedOut)) {
        rollbackUpdate(root, dataDir); journal = null;
        console.error('La nouvelle version ne démarre pas. Restauration de la version précédente et des progrès.');
        if (!stopping) continue;
      }
      if (stopping || code !== 75) return stopping ? 0 : code;
      try { journal = installStaged(root, dataDir); console.log(`Installation de GymTutor ${journal.version}…`); }
      catch {
        atomicJSON(path.join(updateDirectory(dataDir), 'result.json'), { status: 'failed', message: 'La mise à jour a échoué. Tes progrès ont été conservés.' });
        console.error('Mise à jour impossible. Redémarrage de la version précédente.');
      }
    }
    return 0;
  } finally { process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', terminate); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await launch(); }
  catch (error) { console.error(error?.message || 'GymTutor n’a pas pu démarrer. Les sauvegardes sont conservées dans data/updates/backups.'); process.exitCode = 1; }
}
