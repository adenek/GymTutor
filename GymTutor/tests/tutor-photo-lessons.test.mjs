import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../static/app.js', import.meta.url), 'utf8');
const definitions = source.slice(0, source.indexOf("\ndocument.querySelectorAll('[data-page]')"));
const saveSession = source.slice(source.indexOf('function saveSession(){'), source.indexOf("window.addEventListener('beforeunload'"));
const IMAGE = 'data:image/png;base64,photo-fixture';
const result = {
  transcription: 'Résoudre 3x + 2 = 11.', summary: 'Équation du premier degré.',
  matches: [{ chapter_id: 'm-equations', reason: 'Isoler l’inconnue.' }],
  needs_clarification: false, clarification_question: '',
};

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.dataset = {}; this.events = {}; }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.events[name] = callback; }
}
function nodes(element) { return [element, ...element.children.flatMap(nodes)]; }
function text(element) { return nodes(element).map(node => node.textContent || '').join(' '); }

function fixture({ chapter = 'general-math', provider = 'openai', match = result, chatError = false, matchError = false } = {}) {
  const calls = [], storage = new Map(), input = { focus() { input.focused = true; } };
  const context = vm.createContext({
    document: {
      getElementById: id => id === 'chat-input' ? input : new Element('main'),
      createElement: tag => new Element(tag), createTextNode: textContent => Object.assign(new Element('#text'), { textContent }),
    },
    GymLessonSupport: { describeVisual: () => 'Schéma du chapitre ouvert' },
    sessionStorage: { setItem: (key, value) => storage.set(key, value) },
    fetch: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      const failed = url === '/api/chat' ? chatError : matchError;
      return { ok: !failed, json: async () => failed ? { error: 'Service indisponible' } : url === '/api/chat' ? { reply: 'Que sais-tu de l’inconnue ?' } : match };
    },
  });
  vm.runInContext(definitions + '\n' + saveSession + `
    render = () => {};
    openChapter = chapter => { globalThis.opened = chapter.id; };
    state.config = { provider: ${JSON.stringify(provider)}, ai_available: true };
    state.subjects = [{ subject: 'math', label: 'Mathématiques', chapters: [{ id: 'm-equations', title: 'Équations', czech: 'Rovnice', exercises: [] }] },
      { subject: 'physics', label: 'Physique', chapters: [{ id: 'p-forces', title: 'Forces', czech: 'Síly', exercises: [] }] }];
    state.page = 'tutor';
    const chapter = { id: ${JSON.stringify(chapter)} };
    const local = chatState(chapter);
    local.draft = 'Aide-moi'; local.image = ${JSON.stringify(IMAGE)};
    globalThis.app = { state, local, chapter, sendTutorMessage, renderTutorLessons, saveSession };
  `, context);
  return { context, ...context.app, calls, storage, input };
}

for (const provider of ['openai', 'gemini']) for (const chapter of ['general-math', 'm-equations']) {
  test(`photo au tuteur ${provider}, ${chapter} : recherche automatique et cours ouvrable`, async () => {
    const f = fixture({ provider, chapter });
    const sending = f.sendTutorMessage(f.chapter, f.local, 'Aide-moi', { image: IMAGE });
    assert.equal(f.local.pending, true);
    assert.deepEqual(f.calls.map(call => call.url).sort(), ['/api/chat', '/api/lesson-match']);
    await f.sendTutorMessage(f.chapter, f.local, 'Envoi en double', { image: IMAGE });
    await sending;
    assert.equal(f.calls.length, 2);
    const analysis = f.calls.find(call => call.url === '/api/lesson-match');
    assert.deepEqual(analysis.body, { image: IMAGE, message: 'Aide-moi' });
    assert.ok(!analysis.body.message.includes('Schéma du chapitre'));
    assert.equal(f.local.pending, false);
    assert.equal(f.local.image, null);
    const reply = f.local.messages.at(-1), container = new Element('div');
    assert.equal(reply.content, 'Que sais-tu de l’inconnue ?');
    f.renderTutorLessons(container, reply);
    assert.match(text(container), /Équations/);
    assert.match(text(container), /Isoler l’inconnue/);
    nodes(container).find(node => node.textContent === 'Ouvrir le cours').events.click();
    assert.equal(f.context.opened, 'm-equations');
    f.saveSession();
    const saved = JSON.parse(f.storage.get('gymtutor-session-v2'));
    assert.equal(saved.chats[0][1].messages.at(-1).lessonMatch.matches[0].chapter_id, 'm-equations');
    assert.ok(!JSON.stringify(saved).includes(IMAGE));
  });
}

test('sans photo : aucune recherche supplémentaire', async () => {
  const f = fixture();
  await f.sendTutorMessage(f.chapter, f.local, 'Explique une équation');
  assert.deepEqual(f.calls.map(call => call.url), ['/api/chat']);
  assert.equal(f.local.messages.at(-1).lessonMatch, undefined);
});

test('photo de physique depuis les maths : ouvre le cours de la bonne matière', async () => {
  const f = fixture({ match: { ...result, matches: [{ chapter_id: 'p-forces', reason: 'Identifier les forces.' }] } });
  await f.sendTutorMessage(f.chapter, f.local, 'Aide-moi', { image: IMAGE });
  const container = new Element('div');
  f.renderTutorLessons(container, f.local.messages.at(-1), f.local);
  assert.match(text(container), /Physique/);
  nodes(container).find(node => node.textContent === 'Ouvrir le cours').events.click();
  assert.equal(f.context.opened, 'p-forces');
});

test('brouillon de leçon : une seule analyse et confirmation dans la bonne conversation', async () => {
  const draft = { id: 'draft-fixture', action: 'update', title: 'Équations', reason: 'Une étape manque.',
    objectives: ['Isoler x'], lesson: [{ title: 'Méthode', body: 'Effectuer la même opération des deux côtés.' }], vocabulary: [] };
  const f = fixture({ match: { ...result, lesson_change: draft } });
  await f.sendTutorMessage(f.chapter, f.local, 'Aide-moi', { image: IMAGE });
  const reply = f.local.messages.at(-1), container = new Element('div');
  assert.equal(f.calls.filter(call => call.url === '/api/lesson-match').length, 1);
  assert.equal(reply.lessonMatch, f.local.photoResult);
  vm.runInContext('decideLessonChange = (result, local, confirmed) => { globalThis.decision = { result, local, confirmed }; };', f.context);
  f.renderTutorLessons(container, reply, f.local);
  assert.equal(nodes(container).filter(node => node.textContent === 'Confirmer l’ajout').length, 1);
  nodes(container).find(node => node.textContent === 'Confirmer l’ajout').events.click();
  assert.equal(f.context.decision.local, f.local);
  assert.equal(f.context.decision.result, reply.lessonMatch);
  assert.equal(f.context.decision.confirmed, true);
});

test('photo ambiguë : demande de précision et identifiants inconnus écartés', async () => {
  const f = fixture({ match: { ...result, matches: [{ chapter_id: 'invented', reason: 'Inconnu' }],
    needs_clarification: true, clarification_question: 'Quel nombre figure devant x ?' } });
  await f.sendTutorMessage(f.chapter, f.local, '', { image: IMAGE });
  const container = new Element('div');
  f.renderTutorLessons(container, f.local.messages.at(-1));
  assert.match(text(container), /Quel nombre figure devant x/);
  assert.ok(!text(container).includes('Ouvrir le cours'));
  nodes(container).find(node => node.textContent === 'Ajouter une précision').events.click();
  assert.equal(f.input.focused, true);
});

test('recherche indisponible : réponse du tuteur conservée et erreur lisible', async () => {
  const f = fixture({ matchError: true });
  await f.sendTutorMessage(f.chapter, f.local, 'Aide-moi', { image: IMAGE });
  const reply = f.local.messages.at(-1), container = new Element('div');
  assert.equal(reply.content, 'Que sais-tu de l’inconnue ?');
  assert.equal(f.local.error, '');
  assert.ok(!f.local.messages[0].failed);
  f.renderTutorLessons(container, reply);
  assert.match(text(container), /La recherche de leçon n’a pas abouti/);
});

test('tuteur indisponible : leçons trouvées conservées et brouillon restauré', async () => {
  const f = fixture({ chatError: true });
  await f.sendTutorMessage(f.chapter, f.local, 'Aide-moi', { image: IMAGE });
  assert.equal(f.local.messages.at(-1).lessonMatch.matches[0].chapter_id, 'm-equations');
  assert.equal(f.local.error, 'Service indisponible');
  assert.equal(f.local.draft, 'Aide-moi');
  assert.equal(f.local.image, IMAGE);
  assert.equal(f.local.pending, false);
});
