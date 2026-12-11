// Aperçu local avec une base temporaire et des réponses IA simulées.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TutorApplication, createServer } from '../server.mjs';

let port = 8766;
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === '--port') port = Number(args[++index]);
  else throw new Error(`Option inconnue : ${args[index]}`);
}
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error('Le port doit être un entier entre 0 et 65535.');
}

const classification = {
  transcription: 'On considère f(x)=2x+1. Calculer f(3) et représenter la fonction.',
  summary: 'Fonction affine et lecture de courbe.',
  matches: [{ chapter_id: 'm-fonctions', reason: 'Le cours relie la formule, les valeurs et la droite.' }],
  needs_clarification: false,
  clarification_question: '',
};

const fetchImpl = async (url, options) => {
  const request = JSON.parse(options.body);
  const gemini = String(url).includes('googleapis');
  const jsonRequested = request.response_format?.type === 'json_object'
    || request.generationConfig?.responseMimeType === 'application/json';
  let reply;
  if (jsonRequested) {
    const system = gemini ? request.systemInstruction?.parts.map(part => part.text || '').join('\n') : request.messages[0].content;
    reply = JSON.stringify(system.startsWith('Tu vérifies si les cours GymTutor') ? { status: 'covered' } : classification);
  } else {
    const text = gemini
      ? request.contents.at(-1).parts.find(part => part.text)?.text
      : request.messages.at(-1).content;
    const message = typeof text === 'string' ? text : 'Question avec photo';
    const system = gemini ? request.systemInstruction?.parts.map(part => part.text || '').join('\n') : request.messages[0].content;
    let subject;
    try { subject = JSON.parse(system.split('Contexte pédagogique: ')[1].split('\nRésultats enregistrés: ')[0]).subject; } catch { /* Aperçu des anciens contextes. */ }
    const examples = {
      chemistry: 'Dans une réaction chimique, on conserve le nombre de chaque sorte d’atomes. Les coefficients multiplient toute la formule.\nQuel élément peux-tu compter en premier ?',
      biology: 'Une explication biologique relie ce que tu observes à un mécanisme. Commence par décrire ce qui change et ce qui reste identique.\nQuelle observation soutient ton hypothèse ?',
      'czech-literature': 'Dans un texte, le narrateur (vypravěč) est la voix qui raconte. Il ne se confond pas nécessairement avec l’auteur (autor).\nQuel indice du passage t’aide à identifier cette voix ?',
    };
    const userQuestion = message.split('\nSchéma pédagogique du chapitre :')[0];
    const graphRequested = !examples[subject] && /trac[éeer]|courbe|fonction|graphiqu|cercle|ellipse/i.test(userQuestion);
    const graphExample = [
      'Voici deux représentations locales : des fonctions, puis une courbe paramétrée.',
      '```plot',
      JSON.stringify({ title: 'Comparer deux fonctions', xRange: [-3, 3], yRange: [-4, 8],
        curves: [{ expression: 'x^2-2', label: 'f(x) = x² − 2' }, { expression: '2*x', label: 'g(x) = 2x' }],
        points: [{ x: 0, y: -2, label: 'Sommet de f' }],
        caption: 'L’axe horizontal donne x ; l’axe vertical donne l’image. La parabole et la droite se croisent deux fois.' }),
      '```',
      'Une ellipse se décrit aussi par deux coordonnées qui dépendent du même paramètre t.',
      '```plot',
      JSON.stringify({ title: 'Une courbe paramétrée', xRange: [-4, 4], yRange: [-3, 3], equalScale: true,
        curves: [{ x: '3*cos(t)', y: '2*sin(t)', tRange: [0, 6.28318530718], label: 'x(t) = 3 cos(t), y(t) = 2 sin(t)' }],
        caption: 'Quand t varie de 0 à 2π radians, le point parcourt toute l’ellipse.' }),
      '```',
      'Quelle valeur de f(x) lis-tu pour x = 0 ?',
    ].join('\n');
    reply = `Vérification locale · ${gemini ? 'Gemini' : 'OpenAI'}.\n${message.includes('Passage du cours') ? 'Passage du cours reçu.\n' : ''}${message.includes('Schéma pédagogique') ? 'État du visuel reçu.\n' : ''}${graphRequested ? graphExample : examples[subject] || 'Une autre méthode : à chaque entrée x correspond une image f(x), donc un point (x ; f(x)).\nPour f(x) = 2x + 1 et x = 3, l’image vaut 7.\nQuelle serait l’image de 4 ?'}`;
  }
  const response = gemini
    ? { candidates: [{ content: { parts: [{ text: reply }] } }] }
    : { choices: [{ message: { content: reply } }] };
  return new Response(JSON.stringify(response), {
    status: 200, headers: { 'Content-Type': 'application/json' },
  });
};

const tempRoot = path.resolve(tmpdir());
const tempPrefix = 'gymtutor-node-ui-';
const dataDir = mkdtempSync(path.join(tempRoot, tempPrefix));
let app;
let server;
let stopping = false;
let cleaned = false;
function clean() {
  if (cleaned) return;
  cleaned = true;
  try { app?.close(); }
  finally {
    const target = path.resolve(dataDir);
    if (path.dirname(target) !== tempRoot || !path.basename(target).startsWith(tempPrefix)) {
      throw new Error('Le dossier temporaire de cet aperçu ne peut pas être identifié.');
    }
    rmSync(target, { recursive: true, force: true });
  }
}
function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  server?.closeDevClients();
  if (server) server.close(() => { clean(); process.exit(exitCode); });
  else { clean(); process.exit(exitCode); }
}

try {
  app = new TutorApplication({
    dataDir, fetchImpl,
    env: { OPENAI_API_KEY: 'preview-only', GEMINI_API_KEY: 'preview-only', AI_PROVIDER: 'openai' },
  });
  server = createServer({ app, dev: true });
  server.once('error', error => {
    console.error(`Impossible de démarrer l’aperçu local sur le port ${port} (${error.code || 'erreur réseau'}).`);
    stop(1);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Vérification Node locale (IA simulée) : http://127.0.0.1:${server.address().port}`);
  });
} catch (error) {
  clean();
  throw error;
}

process.once('SIGINT', () => stop());
process.once('SIGTERM', () => stop());
process.once('exit', clean);
