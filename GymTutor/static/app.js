'use strict';

const state = {
  subjects: [], progress: { chapters: {}, recent: [] }, config: { provider: 'openai', ai_available: false, providers: [] }, providerPending: false,
  page: 'programme', subject: 'math', chapter: null, tab: 'lesson', cycle: 'all', query: '',
  exerciseIndex: 0, exercises: new Map(), chats: new Map(), generating: new Map(),
  learner: { goal: 'understand', pace: 'balanced', explanation: 'steps', session_minutes: 15 },
  learningPlans: new Map(), planRequests: new Map(), lessonDisclosure: new Map(), lessonFormulaCollapsed: new Map(),
  finder: { image: null, fileName: '', message: '', pending: false, reading: false, result: null, error: '' },
};
const main = document.getElementById('main');
const statusNames = { new: 'À découvrir', practising: 'En pratique', independent: 'Réussi seul', review: 'À revoir' };
const difficultyNames = { 1: 'Prendre ses repères', 2: 'Appliquer', 3: 'Aller plus loin' };
const subjectSymbols = { math: 'ƒ', physics: 'φ', chemistry: '⚗', biology: '✿', 'czech-literature': 'Č' };
let toastTimer;
let finderReadToken = 0;
let lessonObserver;
let lessonLayoutCleanup;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}
function button(text, className, action) {
  const node = el('button', className, text);
  node.type = 'button';
  node.dataset.focusKey = text;
  if (action) node.addEventListener('click', action);
  return node;
}
function photoPickerButton({ image, disabled, onComputer, onPhoto }) {
  const trigger = button(image ? 'Remplacer la photo' : '＋ Ajouter une photo', 'secondary-button photo-picker-button', () => {
    globalThis.GymPhoneTransfer.open({ onComputer, onPhoto });
  });
  trigger.disabled = disabled;
  trigger.setAttribute('aria-haspopup', 'dialog');
  return trigger;
}
function readableMath(node, value) {
  const text = value == null ? '' : String(value), renderer = globalThis.GymFormulaRenderer;
  if (!renderer) { node.textContent = text; return node; }
  const pattern = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|(?<![\p{L}\p{N}/])([−+-]?\d+(?:[,.]\d+)?)\s*\/\s*([−+-]?\d+(?:[,.]\d+)?)(?![\p{L}\p{N}/]|[,.]\d)/gu;
  let end = 0, count = 0;
  for (const match of text.matchAll(pattern)) {
    if (count >= 100) break;
    const explicit = match[1] !== undefined || match[2] !== undefined;
    const tex = explicit ? (match[1] ?? match[2]) : '\\frac{' + match[3].replace('−', '-').replace(',', '{,}') + '}{' + match[4].replace('−', '-').replace(',', '{,}') + '}';
    if (!renderer.validate(tex)) continue;
    node.append(document.createTextNode(text.slice(end, match.index)), renderer.create({ expression: match[0], tex }, { displayMode: match[2] !== undefined }));
    end = match.index + match[0].length; count++;
  }
  node.append(document.createTextNode(text.slice(end)));
  return node;
}
function paragraph(text, className = '') { return readableMath(el('p', className), text); }
function tutorContent(text) {
  return globalThis.GymChatPlots ? globalThis.GymChatPlots.renderTutorContent(text, paragraph) : paragraph(text);
}
function formulaNode(expression, tex, className, reading) {
  const known = !tex && allChapters().flatMap(chapter => chapter.formulas || []).find(formula => formula.expression === expression && formula.tex);
  const node = globalThis.GymFormulaRenderer ? globalThis.GymFormulaRenderer.create({ expression, tex: tex || known?.tex, reading }) : el('span', '', expression);
  node.classList.add(className); return node;
}
function allChapters() { return state.subjects.flatMap(s => s.chapters); }
function chapterById(id) { return allChapters().find(c => c.id === id); }
function subjectFor(chapter) { return state.subjects.find(s => s.chapters.some(c => c.id === chapter.id)); }
function currentSubject() { return state.subjects.find(s => s.subject === state.subject) || state.subjects[0]; }
function providerId() { return state.config.provider || 'openai'; }
function providerLabel() { return providerId() === 'gemini' ? 'Gemini' : 'OpenAI'; }
function chapterProgress(id) { return state.progress.chapters[id] || { attempts: 0, independent_successes: 0, status: 'new' }; }
function normalized(value) { return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function dateLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || 'Le service ne répond pas. Réessaie dans un instant.');
  return data;
}
function toast(message) {
  const node = document.getElementById('toast');
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 4200);
}
function readRoute() {
  const parts = location.hash.slice(1).split('/').map(part => { try { return decodeURIComponent(part); } catch { return ''; } });
  if (parts[0] === 'chapter' && chapterById(parts[1])) {
    state.chapter = parts[1]; state.page = 'chapter';
    state.subject = subjectFor(chapterById(parts[1])).subject;
    state.tab = ['lesson', 'practice', 'tutor'].includes(parts[2]) ? parts[2] : 'lesson';
  } else {
    state.page = ['programme', 'reviews', 'progress', 'tutor', 'find'].includes(parts[0]) ? parts[0] : 'programme';
    state.subject = state.subjects.some(s => s.subject === parts[1]) ? parts[1] : 'math';
    state.chapter = null;
  }
}
function navigate(page, subject = state.subject, chapter = null, tab = 'lesson') {
  state.page = page; state.subject = subject; state.chapter = chapter; state.tab = tab;
  state.exerciseIndex = 0;
  const hash = page === 'chapter' ? `#chapter/${encodeURIComponent(chapter)}/${tab}` : `#${page}/${subject}`;
  if (location.hash !== hash) history.pushState({}, '', hash);
  render(); main.focus({ preventScroll: true }); window.scrollTo({ top: 0 });
  if (page === 'programme' && !state.learningPlans.has(subject)) refreshLearningPlan(subject);
}
function openChapter(chapter, tab = 'lesson') { navigate('chapter', subjectFor(chapter).subject, chapter.id, tab); }
function selectTab(tab) {
  state.tab = tab;
  history.replaceState({}, '', `#chapter/${encodeURIComponent(state.chapter)}/${tab}`);
  render();
}
function renderNavigation() {
  document.querySelectorAll('[data-page]').forEach(node => {
    const selected = node.dataset.page === (['chapter', 'find'].includes(state.page) ? 'programme' : state.page);
    node.classList.toggle('active', selected);
    if (selected) node.setAttribute('aria-current', 'page'); else node.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-subject]').forEach(node => {
    const selected = node.dataset.subject === state.subject;
    node.classList.toggle('selected', selected); node.setAttribute('aria-pressed', String(selected));
  });
  document.getElementById('review-count').textContent = Object.values(state.progress.chapters).filter(p => p.status === 'review').length;
  state.subjects.forEach(subject => {
    const count = document.getElementById(`${subject.subject}-count`);
    if (count) count.textContent = `${subject.chapters.length} chapitres`;
  });
  document.getElementById('connection-dot').classList.toggle('online', state.config.ai_available);
  document.getElementById('connection-label').textContent = state.config.ai_available ? 'Tuteur IA configuré' : 'Connecter le tuteur IA';
}
function render() {
  const active = main.contains(document.activeElement) ? document.activeElement : null;
  const focus = active && { id: active.id, key: active.dataset.focusKey, start: active.selectionStart, end: active.selectionEnd };
  lessonObserver?.disconnect();
  lessonLayoutCleanup?.(); lessonLayoutCleanup = null;
  renderNavigation(); main.replaceChildren();
  document.body.dataset.view = state.page;
  main.dataset.view = state.page;
  if (state.page === 'chapter') renderChapter();
  else if (state.page === 'find') renderFinder();
  else if (state.page === 'tutor') renderGeneralTutor();
  else if (state.page === 'progress') renderProgress();
  else if (state.page === 'reviews') renderReviews();
  else renderProgramme();
  document.title = state.page === 'find' ? 'Trouver un cours · GymTutor' : state.chapter ? `${chapterById(state.chapter)?.title || 'Chapitre'} · GymTutor` : 'GymTutor · Ton atelier d’apprentissage';
  const mobile = el('div', 'mobile-settings');
  mobile.append(button('Références du programme', 'text-button', showSources), button(state.config.ai_available ? 'Tuteur configuré' : 'Connecter le tuteur IA', 'text-button', showConfig), button('Mettre à jour', 'text-button', () => globalThis.GymAppUpdates?.open()));
  main.append(mobile);
  if (focus) {
    const target = focus.id ? document.getElementById(focus.id) : [...main.querySelectorAll('[data-focus-key]')].find(node => node.dataset.focusKey === focus.key);
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      if (typeof focus.start === 'number' && target.type !== 'radio') target.setSelectionRange?.(focus.start, focus.end);
    }
  }
  const motionView = state.page === 'chapter' ? `chapter:${state.chapter}` : `${state.page}:${state.subject}`;
  globalThis.GymTextMotion?.refresh(main, motionView);
}
function heroArt() {
  const box = el('div', 'hero-art'); box.setAttribute('aria-hidden', 'true');
  ['yellow', 'cyan', 'coral', 'pink', 'green'].forEach(color => box.append(el('span', `hero-shape shape-${color}`)));
  return box;
}
function renderStats(chapters) {
  const stats = el('div', 'stats');
  const attempted = chapters.filter(c => chapterProgress(c.id).attempts > 0).length;
  const independent = chapters.reduce((total, c) => total + (chapterProgress(c.id).independent_successes || 0), 0);
  [[chapters.length, 'chapitres à explorer', '▦'], [attempted, 'chapitres travaillés', '✓'], [independent, 'exercices réussis seul', '✧']].forEach(([value,label,glyph]) => {
    const card = el('div', 'stat'); const copy = el('div');
    const icon = el('div', 'stat-icon', glyph); icon.setAttribute('aria-hidden', 'true');
    copy.append(el('strong', '', value), el('span', '', label)); card.append(icon, copy); stats.append(card);
  }); return stats;
}
function renderProgramme() {
  const subject = currentSubject();
  const hero = el('section', 'hero'); const copy = el('div', 'hero-copy');
  const headlines = {
    math: ['Les maths,', 'à ta manière.'], physics: ['La physique,', 'à ta manière.'],
    chemistry: ['La chimie,', 'à ta manière.'], biology: ['Le vivant,', 'à découvrir.'],
    'czech-literature': ['Les mots,', 'tout un monde.'],
  };
  const mark = el('div', 'hero-mark', '✳'); mark.setAttribute('aria-hidden', 'true');
  const heading = el('h1');
  (headlines[subject.subject] || [subject.label]).forEach(line => heading.append(el('span', '', line)));
  copy.append(mark, paragraph(`GYMNÁZIUM · ${subject.label}`, 'eyebrow'), heading,
    paragraph('Comprendre, essayer, et voir les choses autrement. Des cours en français, les mots tchèques et un parcours à ton rythme.', 'hero-description'));
  const heroActions = el('div', 'button-row');
  heroActions.append(button('Aide sur un exercice', 'primary-button', () => navigate('tutor')), button('Cours depuis une photo', 'secondary-button', () => navigate('find')));
  copy.append(heroActions);
  hero.append(heroArt(), copy); main.append(hero, renderStats(subject.chapters), renderLearningPlan(subject.subject));
  const section = el('section'); section.setAttribute('aria-label', 'Chapitres du programme');
  const top = el('div', 'section-top'); const headings = el('div');
  headings.append(paragraph('À CHAQUE CURIOSITÉ, SON CHAPITRE', 'eyebrow'), el('h2', '', 'Explore le programme.'));
  const search = el('label', 'search'); const searchIcon = el('span', '', '⌕'); searchIcon.setAttribute('aria-hidden', 'true');
  const input = el('input'); input.type = 'search'; input.placeholder = 'Rechercher une notion…'; input.setAttribute('aria-label', 'Rechercher un chapitre en français ou en tchèque'); input.value = state.query;
  search.append(searchIcon, input); top.append(headings, search); section.append(top);
  const filters = el('div', 'filters');
  const catalogue = el('div'); const resultCount = el('span', 'result-count'); resultCount.setAttribute('aria-live', 'polite');
  [['all', 'Tout le programme'], ['lower', 'Fondations'], ['upper', 'Approfondissement']].forEach(([value, text]) => {
    const filter = button(text, `filter${state.cycle === value ? ' selected' : ''}`, () => {
      state.cycle = value;
      filters.querySelectorAll('button').forEach(b => { const active = b.dataset.cycle === value; b.classList.toggle('selected', active); b.setAttribute('aria-pressed', String(active)); });
      renderCatalogue(catalogue, resultCount);
    }); filter.dataset.cycle = value; filter.setAttribute('aria-pressed', String(state.cycle === value)); filters.append(filter);
  });
  filters.append(resultCount); section.append(filters, catalogue);
  input.addEventListener('input', () => { state.query = input.value; renderCatalogue(catalogue, resultCount); });
  main.append(section); renderCatalogue(catalogue, resultCount);
}
async function refreshLearningPlan(subject = state.subject) {
  const token = Symbol(); state.planRequests.set(subject, token);
  try {
    const plan = await api(`/api/learning-plan?subject=${encodeURIComponent(subject)}`);
    if (state.planRequests.get(subject) !== token) return;
    state.learningPlans.set(subject, plan); state.learner = plan.profile;
  } catch (error) {
    if (state.planRequests.get(subject) !== token) return;
    state.learningPlans.set(subject, { error: error.message });
  }
  if (state.page === 'programme' && state.subject === subject) render();
}
function renderLearningPlan(subject) {
  const section = el('section', 'learning-plan'); section.setAttribute('aria-label', 'Ton parcours conseillé');
  const header = el('div', 'section-top'); const title = el('div');
  title.append(el('h2', '', 'Ton prochain pas'), paragraph('Un parcours qui évolue avec tes réponses.'));
  header.append(title, button('Personnaliser', 'secondary-button', showLearnerSettings)); section.append(header);
  const plan = state.learningPlans.get(subject);
  if (!plan) { section.append(paragraph('Préparation de ton parcours…', 'input-help')); return section; }
  if (plan.error) { section.append(paragraph(plan.error, 'error-message'), button('Réessayer le parcours', 'text-button', () => refreshLearningPlan(subject))); return section; }
  const cards = el('div', 'learning-recommendations');
  const names = { repair: 'Reprendre un point difficile', review: 'Réactiver tes acquis', consolidate: 'Consolider', discover: 'Découvrir' };
  for (const [index, recommendation] of plan.recommendations.entries()) {
    const chapter = chapterById(recommendation.chapter_id); if (!chapter) continue;
    const card = el('article', `learning-card${index === 0 ? ' next' : ''}`);
    card.append(paragraph(`${index === 0 ? 'POUR COMMENCER · ' : ''}${names[recommendation.kind] || 'S’entraîner'}`, 'eyebrow'), el('h3', '', recommendation.title), paragraph(recommendation.reason, 'learning-reason'));
    const actions = el('div', 'button-row');
    const start = button(index === 0 ? 'Commencer' : 'Choisir', index === 0 ? 'primary-button' : 'secondary-button', () => startRecommended(recommendation));
    start.setAttribute('aria-label', `${index === 0 ? 'Commencer' : 'Choisir'} : ${recommendation.title}`);
    actions.append(start, button('Voir le cours', 'text-button', () => openChapter(chapter)));
    card.append(paragraph(`${recommendation.estimated_minutes || 5} min · ${difficultyNames[recommendation.difficulty] || 'Prendre ses repères'}`, 'input-help'), actions);
    if (recommendation.prerequisites?.length) {
      const prerequisites = el('details', 'learning-prerequisites'); prerequisites.append(el('summary', '', 'Les bases utiles'));
      recommendation.prerequisites.forEach(item => { const prerequisite = chapterById(item.chapter_id); if (prerequisite) prerequisites.append(button(item.title, 'text-button', () => openChapter(prerequisite))); }); card.append(prerequisites);
    }
    cards.append(card);
  }
  section.append(cards, paragraph('Suggestions fondées sur tes exercices enregistrés. Tu peux toujours choisir un autre chapitre.', 'plan-note'));
  return section;
}
async function startRecommended(recommendation) {
  const chapter = chapterById(recommendation.chapter_id); if (!chapter) return;
  if (recommendation.action === 'lesson') { openChapter(chapter); return; }
  openChapter(chapter, 'practice');
  const index = chapter.exercises.findIndex(item => item.id === recommendation.exercise_id);
  if (index >= 0) { state.exerciseIndex = index; render(); }
  else await generateExercise(chapter, recommendation.difficulty);
}
function showLearnerSettings() {
  const form = el('form', 'learner-form');
  form.append(paragraph('Choisis ce qui t’aide aujourd’hui. Tu peux changer ces préférences à tout moment.', 'input-help'));
  const options = [
    ['goal', 'Mon objectif', [['understand', 'Comprendre une notion'], ['practice', 'M’entraîner'], ['exam', 'Préparer un contrôle']]],
    ['pace', 'Le rythme', [['guided', 'Accompagné · petites étapes'], ['balanced', 'Équilibré'], ['challenge', 'Défi · plus d’autonomie']]],
    ['explanation', 'Pour les explications', [['concrete', 'Un exemple concret'], ['steps', 'Une étape à la fois'], ['visual', 'Un schéma ou une représentation']]],
    ['session_minutes', 'Mon temps disponible', [[10, '10 minutes'], [15, '15 minutes'], [20, '20 minutes'], [30, '30 minutes']]],
  ];
  const fields = {};
  for (const [key, title, choices] of options) {
    const label = el('label', 'form-label', title); label.htmlFor = `learner-${key}`;
    const select = el('select', 'lesson-section-select'); select.id = label.htmlFor;
    for (const [value, text] of choices) { const option = el('option', '', text); option.value = value; option.selected = String(state.learner[key]) === String(value); select.append(option); }
    fields[key] = select; form.append(label, select);
  }
  const errorBox = el('div', 'error-message'); errorBox.hidden = true; errorBox.setAttribute('role', 'alert');
  const save = button('Enregistrer mes préférences', 'primary-button'); save.type = 'submit'; form.append(errorBox, save);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (save.disabled) return; save.disabled = true; errorBox.hidden = true;
    const profile = Object.fromEntries(Object.entries(fields).map(([key, select]) => [key, key === 'session_minutes' ? Number(select.value) : select.value]));
    try {
      const data = await api('/api/learner', { method: 'POST', body: JSON.stringify(profile) }); state.learner = data.profile;
      state.learningPlans.clear(); document.getElementById('info-dialog').close();
      await Promise.all(state.subjects.map(subject => refreshLearningPlan(subject.subject))); toast('Ton parcours et le tuteur tiennent compte de tes préférences.');
    } catch (error) { errorBox.textContent = error.message; errorBox.hidden = false; }
    finally { save.disabled = false; }
  });
  showDialog('Mon apprentissage', form);
}
function clearFinderResult() {
  state.finder.changeError = '';
  state.finder.result = null;
  state.finder.error = '';
}
function normalizeFinderResult(data) {
  const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
  const matches = [], seen = new Set();
  for (const match of Array.isArray(data?.matches) ? data.matches : []) {
    if (!match || typeof match.chapter_id !== 'string' || seen.has(match.chapter_id) || !chapterById(match.chapter_id)) continue;
    seen.add(match.chapter_id);
    matches.push({ chapter_id: match.chapter_id, reason: text(match.reason, 400) });
    if (matches.length === 3) break;
  }
  return {
    transcription: text(data?.transcription, 12000),
    summary: text(data?.summary, 500),
    matches,
    needs_clarification: data?.needs_clarification === true,
    clarification_question: text(data?.clarification_question, 700),
    lesson_change: data?.lesson_change && typeof data.lesson_change.id === 'string' ? data.lesson_change : null,
  };
}
async function decideLessonChange(result, local, confirmed) {
  if (local.changePending || local.pending || !result.lesson_change) return;
  local.changePending = true; local.pending = true; local.changeError = ''; render();
  try {
    const response = await api('/api/lesson-change', { method: 'POST', body: JSON.stringify({
      proposal_id: result.lesson_change.id, confirmed,
    }) });
    if (response.saved) {
      const [curriculum, progress] = await Promise.all([api('/api/curriculum'), api('/api/progress')]);
      state.subjects = curriculum.subjects; state.progress = progress; state.learningPlans.clear();
      result.saved_chapter_id = response.chapter_id;
      toast('Le cours a été enregistré.');
    }
    result.lesson_change = null;
  } catch (error) { local.changeError = error.message; }
  finally { local.changePending = false; local.pending = false; render(); }
}
function renderLessonChange(container, result, local) {
  if (result.saved_chapter_id) {
    const saved = el('div', 'panel finder-lesson-change'); saved.setAttribute('role', 'status');
    saved.append(paragraph('Le cours est enregistré.'), button('Ouvrir le cours enregistré', 'primary-button', () => {
      const chapter = chapterById(result.saved_chapter_id); if (chapter) openChapter(chapter);
    })); container.append(saved); return;
  }
  const draft = result.lesson_change; if (!draft) return;
  const card = el('section', 'panel finder-lesson-change'); card.setAttribute('aria-label', 'Confirmer un ajout au cours');
  card.append(el('h2', '', draft.action === 'create' ? 'Créer cette leçon ?' : 'Compléter cette leçon ?'),
    el('h3', '', draft.title), paragraph(draft.reason),
    paragraph('Brouillon proposé par l’IA. Vérifie le contenu ci-dessous : il sera enregistré seulement après ta confirmation.'));
  const preview = el('details', 'lesson-change-preview'); preview.append(el('summary', '', 'Lire le contenu proposé'));
  if (draft.action === 'create') {
    preview.append(paragraph(draft.czech, 'czech-title'), paragraph(draft.summary),
      paragraph(`${state.subjects.find(subject => subject.subject === draft.subject)?.label || draft.subject} · ${draft.domain} · ${draft.cycle === 'upper' ? 'Approfondissement' : 'Fondations'}`));
  }
  const objectives = el('ul'); draft.objectives.forEach(item => objectives.append(el('li', '', item)));
  preview.append(el('h4', '', 'Objectifs'), objectives);
  draft.lesson.forEach(part => { preview.append(el('h4', '', part.title), paragraph(part.body)); });
  draft.lesson.filter(part => part.example).forEach(part => preview.append(workedExample(part.example)));
  if (draft.vocabulary.length) {
    preview.append(el('h4', '', 'Lexique FR / CZ'));
    draft.vocabulary.forEach(word => preview.append(paragraph(`${word.fr} — ${word.cs}`)));
  }
  card.append(preview);
  const actions = el('div', 'button-row');
  const accept = button(local.changePending ? 'Enregistrement…' : draft.action === 'create' ? 'Confirmer la création' : 'Confirmer l’ajout',
    'primary-button', () => { void decideLessonChange(result, local, true); });
  const decline = button('Non, garder les cours actuels', 'secondary-button', () => { void decideLessonChange(result, local, false); });
  accept.disabled = decline.disabled = Boolean(local.changePending || local.pending);
  actions.append(accept, decline); card.append(actions);
  if (local.changeError) { const error = paragraph(local.changeError, 'error-message'); error.setAttribute('role', 'alert'); card.append(error); }
  container.append(card);
}
async function readFinderPhoto(file) {
  const finder = state.finder;
  if (!file || finder.pending || finder.reading) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    finder.error = 'Choisis une image JPEG, PNG ou WebP.';
    if (state.page === 'find') render();
    return;
  }
  if (!file.size || file.size >= 6 * 1024 * 1024) {
    finder.error = 'Choisis une photo non vide de moins de 6 Mo.';
    if (state.page === 'find') render();
    return;
  }
  const token = ++finderReadToken;
  finder.reading = true; finder.image = null; finder.fileName = ''; clearFinderResult();
  if (state.page === 'find') render();
  try {
    const image = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Cette photo ne peut pas être lue.'));
      reader.onerror = () => reject(new Error('Cette photo ne peut pas être lue. Essaie un autre fichier.'));
      reader.onabort = () => reject(new Error('La lecture de la photo a été interrompue.'));
      reader.readAsDataURL(file);
    });
    if (token !== finderReadToken) return;
    finder.image = image; finder.fileName = file.name || 'Photo de l’exercice';
  } catch (error) {
    if (token === finderReadToken) finder.error = error.message || 'Cette photo ne peut pas être lue.';
  } finally {
    if (token === finderReadToken) {
      finder.reading = false;
      if (state.page === 'find') render();
    }
  }
}
async function findLesson() {
  const finder = state.finder;
  if (finder.pending || finder.reading || state.providerPending) return;
  if (!state.config.ai_available) { showConfig(); return; }
  if (!finder.image) { finder.error = 'Ajoute une photo de ton exercice.'; render(); return; }
  const selectedProvider = providerId();
  const payload = { image: finder.image, message: finder.message.trim() };
  finder.pending = true; clearFinderResult();
  if (state.page === 'find') render();
  try {
    const result = await api('/api/lesson-match', { method: 'POST', body: JSON.stringify(payload) });
    if (providerId() === selectedProvider) finder.result = normalizeFinderResult(result);
  } catch (error) {
    finder.error = error instanceof TypeError || /failed to fetch|networkerror|load failed|fetch failed/i.test(error.message || '')
      ? 'La connexion a été interrompue. Vérifie que GymTutor est ouvert, puis réessaie.'
      : error.message || 'La recherche n’a pas abouti. Réessaie avec une photo plus nette.';
  } finally {
    finder.pending = false;
    if (state.page === 'find') render();
  }
}
function renderFinder() {
  const finder = state.finder;
  const page = el('section', 'finder-page');
  page.append(button('Le programme', 'back-button', () => navigate('programme')));
  const heading = el('div', 'finder-heading'); heading.append(el('h1', '', 'Trouver un cours'));
  const toolbar = el('div', 'tutor-toolbar finder-provider');
  const provider = button(providerLabel(), 'provider-pill', showConfig);
  provider.setAttribute('aria-label', `Fournisseur : ${providerLabel()}`);
  const change = button('Changer', 'text-button', showConfig);
  provider.disabled = change.disabled = finder.pending || state.providerPending;
  toolbar.append(provider, change); heading.append(toolbar); page.append(heading);
  if (!state.config.ai_available) {
    const banner = el('div', 'offline-banner finder-offline');
    banner.append(el('h3', '', `Clé ${providerLabel()} manquante`), button(`Configurer ${providerLabel()}`, 'secondary-button', showConfig));
    page.append(banner);
  }
  const layout = el('div', `finder-layout${finder.result ? ' has-result' : ''}`);
  const form = el('form', 'panel finder-form'); form.setAttribute('aria-label', 'Rechercher une leçon depuis une photo');
  const file = el('input'); file.type = 'file'; file.id = 'finder-image'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true; file.disabled = finder.pending || finder.reading;
  file.addEventListener('change', () => { void readFinderPhoto(file.files?.[0]); });
  const imageLabel = el('h2', '', 'Photo de l’exercice'); form.append(imageLabel, file);
  if (finder.image) {
    const preview = el('figure', 'finder-preview');
    const image = el('img'); image.src = finder.image; image.alt = 'Photo de l’exercice à analyser';
    const name = el('figcaption', '', finder.fileName); name.title = finder.fileName;
    preview.append(image, name); form.append(preview);
  } else {
    const placeholder = el('div', 'finder-photo-empty');
    placeholder.append(paragraph(finder.reading ? 'Lecture de la photo…' : 'JPEG, PNG ou WebP · moins de 6 Mo'));
    form.append(placeholder);
  }
  const photoActions = el('div', 'button-row finder-photo-actions');
  const choose = photoPickerButton({ image: finder.image, disabled: finder.pending || finder.reading,
    onComputer: () => file.click(), onPhoto: photo => {
      ++finderReadToken; finder.image = photo.image; finder.fileName = photo.fileName;
      finder.reading = false; clearFinderResult(); render(); toast('Photo reçue. Tu peux lancer la recherche.');
    } });
  photoActions.append(choose);
  if (finder.image) {
    const remove = button('Retirer', 'text-button', () => {
      ++finderReadToken; finder.image = null; finder.fileName = ''; finder.reading = false; clearFinderResult(); render();
    });
    remove.disabled = finder.pending; photoActions.append(remove);
  }
  form.append(photoActions);
  const label = el('label', 'form-label', 'Précision (facultatif)'); label.htmlFor = 'finder-message';
  const input = el('textarea', 'finder-message'); input.id = 'finder-message'; input.rows = 3; input.maxLength = 2000;
  input.placeholder = 'Ex. : je cherche le cours pour la question 2.'; input.value = finder.message; input.disabled = finder.pending;
  input.addEventListener('input', () => { finder.message = input.value; }); form.append(label, input);
  const submitRow = el('div', 'button-row finder-submit');
  const submit = button(finder.pending ? 'Recherche en cours…' : 'Trouver la leçon', 'primary-button'); submit.type = 'submit';
  submit.disabled = finder.pending || finder.reading || state.providerPending || !finder.image || !state.config.ai_available;
  submitRow.append(submit); form.append(submitRow);
  if (finder.pending) {
    const pending = paragraph('Lecture de l’exercice et recherche des cours…', 'finder-pending'); pending.setAttribute('role', 'status'); form.append(pending);
  }
  if (finder.error) { const error = el('div', 'error-message', finder.error); error.setAttribute('role', 'alert'); form.append(error); }
  form.addEventListener('submit', event => { event.preventDefault(); void findLesson(); });
  layout.append(form);
  if (finder.result) {
    const results = el('section', 'finder-results'); results.setAttribute('aria-label', 'Leçons trouvées'); results.setAttribute('aria-live', 'polite');
    renderFinderResults(results, finder.result, () => choose.click(), () => { input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    layout.append(results);
  }
  page.append(layout); main.append(page);
}
function renderFinderResults(container, result, replacePhoto, clarify, local = state.finder) {
  renderLessonChange(container, result, local);
  if (result.needs_clarification) {
    const clarification = el('section', 'finder-clarification');
    clarification.append(el('h2', '', 'À préciser'), paragraph(result.clarification_question || 'Quelle partie de l’exercice veux-tu travailler ?'), button('Ajouter une précision', 'text-button', clarify));
    container.append(clarification);
  }
  const matches = result.matches.filter(match => chapterById(match.chapter_id)).slice(0, 3);
  if (matches.length) {
    container.append(el('h2', '', matches.length === 1 ? 'Leçon à consulter' : 'Leçons à consulter'));
    if (result.summary) container.append(paragraph(result.summary, 'finder-summary'));
    const list = el('div', 'finder-match-list');
    matches.forEach((match, index) => {
      const chapter = chapterById(match.chapter_id), card = el('article', 'panel finder-match');
      card.append(el('span', 'finder-subject', subjectFor(chapter).label), el('h3', '', chapter.title));
      const czech = paragraph(chapter.czech, 'czech-title'); czech.lang = 'cs'; card.append(czech);
      if (match.reason) card.append(paragraph(match.reason, 'finder-match-reason'));
      card.append(button('Ouvrir le cours', index === 0 ? 'primary-button' : 'secondary-button', () => openChapter(chapter)));
      list.append(card);
    }); container.append(list);
  } else if (!result.needs_clarification && !result.lesson_change && !result.saved_chapter_id) {
    const empty = el('section', 'panel finder-no-match');
    empty.append(el('h2', '', 'Aucune leçon identifiée'), paragraph('Essaie une photo plus nette et cadrée sur un seul exercice, ou précise la question à étudier.'));
    const actions = el('div', 'button-row'); actions.append(button('Remplacer la photo', 'secondary-button', replacePhoto), button('Ajouter une précision', 'text-button', clarify));
    empty.append(actions); container.append(empty);
  }
  if (result.transcription) {
    const details = el('details', 'finder-transcription'); details.open = result.needs_clarification;
    details.append(el('summary', '', 'Énoncé lu'), paragraph(result.transcription)); container.append(details);
  }
}
function renderCatalogue(container, counter) {
  container.replaceChildren(); const query = normalized(state.query.trim());
  const chapters = currentSubject().chapters.filter(c => (state.cycle === 'all' || c.cycle === state.cycle) && (!query || normalized([c.title,c.czech,c.domain,c.summary,...c.vocabulary.flatMap(v => [v.fr,v.cs])].join(' ')).includes(query)));
  counter.textContent = `${chapters.length} chapitre${chapters.length > 1 ? 's' : ''}`;
  if (!chapters.length) {
    const empty = emptyState('Aucun chapitre trouvé', 'Essaie un autre mot, en français ou en tchèque, ou affiche tout le programme.', '⌕');
    empty.append(button('Effacer les filtres', 'secondary-button', () => { state.query = ''; state.cycle = 'all'; render(); })); container.append(empty); return;
  }
  const domains = [...new Set(chapters.map(c => c.domain))];
  domains.forEach(domain => {
    container.append(el('h3', 'domain-title', domain)); const grid = el('div', 'chapter-grid');
    chapters.filter(c => c.domain === domain).forEach(chapter => grid.append(chapterCard(chapter)));
    container.append(grid);
  });
}
function chapterCard(chapter) {
  const card = button('', 'chapter-card', () => openChapter(chapter));
  const top = el('div', 'card-top');
  card.dataset.cardSubject = subjectFor(chapter).subject;
  top.append(el('span', `cycle-badge${chapter.cycle === 'upper' ? ' upper' : ''}`, chapter.cycle === 'upper' ? 'APPROFONDISSEMENT' : 'FONDATIONS'), el('span', 'card-glyph', subjectSymbols[subjectFor(chapter).subject] || '▦'));
  const bottom = el('div', 'card-bottom'); const progress = chapterProgress(chapter.id);
  bottom.append(el('span', `status-pill ${progress.status}`, statusNames[progress.status] || 'À découvrir'), el('span', 'exercise-count', `${chapter.exercises.length} exercices`));
  card.title = chapter.summary;
  card.append(top, el('h3', '', chapter.title), paragraph(chapter.czech, 'czech-title'), bottom);
  return card;
}
function renderChapter() {
  const chapter = chapterById(state.chapter); if (!chapter) { navigate('programme'); return; }
  main.append(button('‹  Le programme', 'back-button', () => navigate('programme')));
  const heading = el('div', 'chapter-heading chapter-cover');
  const art = el('div', 'chapter-cover-art'); art.setAttribute('aria-hidden', 'true');
  art.innerHTML = globalThis.GymChapterCovers.render(chapter, subjectFor(chapter).subject);
  const headingCopy = el('div', 'chapter-heading-copy');
  headingCopy.append(el('span', `cycle-badge${chapter.cycle === 'upper' ? ' upper' : ''}`, `${chapter.cycle === 'upper' ? 'APPROFONDISSEMENT' : 'FONDATIONS'} · ${chapter.domain}`), el('h1', '', chapter.title), paragraph(chapter.czech, 'czech-title'));
  const exampleCount = globalThis.GymLessonSupport.examplesFor(chapter).length;
  headingCopy.append(paragraph(`${chapter.lesson.length} idées à explorer · ${exampleCount} exemple${exampleCount > 1 ? 's' : ''} guidé${exampleCount > 1 ? 's' : ''} · ${chapter.exercises.length} exercices pour essayer`, 'chapter-meta'));
  heading.append(art, headingCopy);
  main.append(heading);
  const tabs = el('div', 'chapter-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Travailler ce chapitre');
  [['lesson', 'Comprendre'], ['practice', 'S’entraîner'], ['tutor', 'Le tuteur']].forEach(([value, text]) => {
    const tab = button(text, `chapter-tab${state.tab === value ? ' selected' : ''}`, () => selectTab(value));
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-selected', String(state.tab === value)); tab.tabIndex = state.tab === value ? 0 : -1; tab.id = `tab-${value}`; tab.setAttribute('aria-controls', 'chapter-content');
    tab.addEventListener('keydown', event => {
      const order = ['lesson', 'practice', 'tutor']; const index = order.indexOf(value); let next;
      if (event.key === 'ArrowRight') next = order[(index + 1) % order.length];
      else if (event.key === 'ArrowLeft') next = order[(index + order.length - 1) % order.length];
      else if (event.key === 'Home') next = order[0];
      else if (event.key === 'End') next = order[order.length - 1];
      if (next) { event.preventDefault(); selectTab(next); document.getElementById(`tab-${next}`).focus(); }
    }); tabs.append(tab);
  }); main.append(tabs);
  const content = el('section'); content.id = 'chapter-content'; content.setAttribute('role', 'tabpanel'); content.setAttribute('aria-labelledby', `tab-${state.tab}`);
  content.tabIndex = -1;
  if (state.tab === 'practice') renderPractice(chapter, content);
  else if (state.tab === 'tutor') renderTutor(chapter, content);
  else renderLesson(chapter, content);
  main.append(content);
}
function renderLesson(chapter, container) {
  const layout = el('div', 'lesson-layout lesson-studio'); const body = el('div', 'lesson-document');
  const modelSection = globalThis.GymSectionDiagrams.modelSectionFor(chapter);
  const formulaDock = chapter.formulas?.length ? formulaMemoReference(chapter.formulas, {
    collapsed: state.lessonFormulaCollapsed.get(chapter.id) || false,
    onToggle: collapsed => state.lessonFormulaCollapsed.set(chapter.id, collapsed),
  }) : null;
  if (formulaDock) { formulaDock.id = 'lesson-formulas'; formulaDock.tabIndex = -1; }
  const overview = el('section', 'lesson-overview lesson-introduction'); overview.id = 'lesson-overview'; overview.tabIndex = -1;
  if (chapter.takeaway) { const takeaway = el('div', 'lesson-takeaway'); takeaway.append(el('strong', '', 'L’essentiel'), paragraph(chapter.takeaway)); overview.append(takeaway); }
  if (chapter.intro) overview.append(paragraph(chapter.intro, 'lesson-intro'));
  if (chapter.source === 'photo') overview.append(paragraph('Leçon proposée par l’IA depuis un exercice et enregistrée avec ta confirmation.', 'photo-lesson-source'));
  const objectives = el('details', 'lesson-objectives'); const list = el('ul'); chapter.objectives.forEach(text => list.append(el('li', '', text))); objectives.append(el('summary', '', 'Ce que tu vas apprendre'), list); overview.append(objectives);
  body.append(overview);
  const destinations = [['lesson-overview', 'L’essentiel'],
    ...chapter.lesson.map((part, index) => [`lesson-step-${index}`, part.title]),
    ['lesson-example', 'L’exemple guidé'],
    ['lesson-tutor', 'Une question ?']];
  const navigationButtons = [];
  function setCurrentSection(id) {
    navigationButtons.forEach(node => {
      if (node.dataset.lessonTarget === id || (id.startsWith('lesson-step-') && node.dataset.lessonTarget === 'lesson-course')) node.setAttribute('aria-current', 'location');
      else node.removeAttribute('aria-current');
    });
  }
  function jumpToLesson(id) {
    const target = document.getElementById(id); if (!target) return;
    if (id === 'lesson-formulas') { target.open = true; target.querySelector('summary').focus({ preventScroll: true }); return; }
    const step = target.closest('details.lesson-step'); if (step) step.open = true;
    const focusTarget = target.matches('details.lesson-step') ? target.querySelector('summary') : target;
    focusTarget.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start', behavior: 'instant' });
    setCurrentSection(id);
  }
  function lessonMap(className) {
    const nav = el('nav', `lesson-shortcuts ${className}`); nav.setAttribute('aria-label', 'Dans cette leçon');
    destinations.forEach(([id, label]) => {
      const link = button(label, 'lesson-jump', () => jumpToLesson(id));
      link.dataset.focusKey = `${className}:${id}`;
      link.dataset.lessonTarget = id; navigationButtons.push(link); nav.append(link);
    }); return nav;
  }
  const readingTools = el('div', 'lesson-reading-tools');
  if (formulaDock) { readingTools.append(formulaDock); container.append(readingTools); }
  const course = el('section', 'lesson-course'); course.id = 'lesson-course'; course.tabIndex = -1;
  function sectionHeading(kicker, title) {
    const header = el('div', 'lesson-section-heading'); const text = el('div');
    text.append(paragraph(kicker, 'eyebrow'), el('h2', 'lesson-part-heading', title)); header.append(text); return header;
  }
  const courseHeading = sectionHeading('LE COURS', 'Une idée à la fois.');
  const opened = state.lessonDisclosure.get(chapter.id) || new Set([0]); state.lessonDisclosure.set(chapter.id, opened);
  const expand = button(opened.size === chapter.lesson.length ? 'Tout replier' : 'Tout déplier', 'text-button lesson-expand', () => {
    if (opened.size === chapter.lesson.length) opened.clear(); else chapter.lesson.forEach((_, index) => opened.add(index));
    render();
  }); courseHeading.append(expand); course.append(courseHeading);
  expand.id = 'lesson-expand';
  chapter.lesson.forEach((part, index) => {
    const step = el('details', 'lesson-step'); step.id = `lesson-step-${index}`; step.open = opened.has(index);
    const summary = el('summary', 'lesson-step-summary'); summary.id = `lesson-step-summary-${index}`; summary.append(el('span', 'lesson-step-number', index + 1), el('span', 'lesson-step-title', part.title)); step.append(summary);
    step.addEventListener('toggle', () => {
      if (!step.isConnected) return;
      if (step.open) opened.add(index); else opened.delete(index);
      expand.textContent = opened.size === chapter.lesson.length ? 'Tout replier' : 'Tout déplier';
    });
    const block = el('section', 'lesson-block');
    if (part.source === 'photo') block.append(paragraph('Ajout proposé par l’IA, confirmé par toi.', 'photo-lesson-source'));
    const explain = button('Réexpliquer', 'lesson-reexplain', () => beginExplanation(chapter, part, 'rephrase'));
    explain.id = `lesson-reexplain-${index}`;
    explain.setAttribute('aria-label', `Réexpliquer : ${part.title}`);
    const sentences = part.body.split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Ý])/u);
    for (let i = 0; i < sentences.length; i += 2) block.append(paragraph(sentences.slice(i, i + 2).join(' ')));
    block.append(...globalThis.GymSectionDiagrams.createFor(chapter, part));
    const relatedFormulas = (part.formula_refs || []).map(label => chapter.formulas?.find(formula => formula.label === label)).filter(Boolean);
    const matchingFormula = relatedFormulas.find(formula => formula.expression === part.formula);
    const inlineFormulas = part.formula ? [{
      expression: part.formula, tex: part.formula_tex,
      label: matchingFormula?.label || 'Dans cette étape',
      conditions: matchingFormula?.conditions, reading: matchingFormula?.reading,
    }] : relatedFormulas;
    if (inlineFormulas.length) {
      const inline = el('div', 'lesson-inline-formulas');
      inlineFormulas.forEach(formula => {
        const card = el('div', 'lesson-inline-formula');
        card.append(el('strong', 'lesson-inline-formula-name', formula.label), formulaNode(formula.expression, formula.tex, 'lesson-equation', formula.reading));
        if (formula.conditions) card.append(paragraph(formula.conditions, 'formula-conditions'));
        inline.append(card);
      }); block.append(inline);
    }
    if (part.symbols?.length) { const symbols = el('details', 'lesson-extra'); symbols.append(el('summary', '', 'Symboles et unités'), symbolLegend(part.symbols)); block.append(symbols); }
    if (part.formula_refs?.length) {
      const reference = button('Détails des formules et des symboles', 'text-button lesson-formula-link', () => {
        formulaDock?.showFormula(part.formula_refs[0]);
      }); reference.setAttribute('aria-label', `Voir les formules : ${part.title}`); block.append(reference);
    }
    if (part.pitfall) { const pitfall = el('div', 'lesson-pitfall'); pitfall.append(el('strong', '', 'À distinguer'), paragraph(part.pitfall)); block.append(pitfall); }
    if (part.title === modelSection) {
      const visual = globalThis.GymLessonSupport.createVisual(chapter);
      const model = el('div', 'lesson-section-model'); model.id = 'lesson-visual'; model.tabIndex = -1;
      model.append(visual || paragraph('Le schéma n’a pas pu être chargé. Recharge la page pour réessayer.', 'error-message'));
      block.append(model);
    }
    const footer = el('div', 'lesson-step-footer');
    const nextId = index + 1 < chapter.lesson.length ? `lesson-step-${index + 1}` : 'lesson-example';
    footer.append(explain, button(index + 1 < chapter.lesson.length ? 'Continuer' : 'Voir l’exemple', 'secondary-button', () => jumpToLesson(nextId))); block.append(footer);
    step.append(block); course.append(step);
  });
  body.append(course);
  const examples = el('section', 'lesson-example-section'); examples.id = 'lesson-example'; examples.tabIndex = -1;
  examples.append(sectionHeading('LA MISE EN PRATIQUE', 'Un exemple, pas à pas.'));
  globalThis.GymLessonSupport.examplesFor(chapter).forEach(example => examples.append(workedExample(example, { showTitle: false, guided: true })));
  body.append(examples);
  const practice = el('section', 'lesson-practice-callout'); const practiceCopy = el('div');
  practiceCopy.append(paragraph('À TOI DE JOUER', 'eyebrow'), el('h2', '', 'Essaie par toi-même.'), paragraph('Une courte question pour commencer. Les indices et le corrigé restent là si tu en as besoin.'));
  practice.append(practiceCopy, button('Passer aux exercices', 'primary-button', () => {
    selectTab('practice');
    const target = document.getElementById('chapter-content');
    target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start', behavior: 'instant' });
  })); body.append(practice);
  const aside = el('aside', 'lesson-aside lesson-rail'); aside.setAttribute('aria-label', 'Repères de la leçon');
  const references = el('div', 'lesson-rail-references');
  aside.append(references);
  const map = el('div', 'lesson-map'); map.append(paragraph('DANS CETTE LEÇON', 'eyebrow'), lessonMap('lesson-desktop-map')); references.append(map);
  const vocab = el('details', 'panel vocabulary lesson-reference');
  vocab.append(el('summary', '', 'Lexique FR / CZ'));
  chapter.vocabulary.forEach(word => { const item = el('div', 'vocab-item'); const cs = el('span', '', word.cs); cs.lang = 'cs'; item.append(el('strong', '', word.fr), cs); vocab.append(item); }); references.append(vocab);
  const prerequisites = chapter.prerequisites.map(chapterById).filter(Boolean);
  if (prerequisites.length) { const pre = el('details', 'panel prerequisites lesson-reference'); pre.append(el('summary', '', 'Utile avant de commencer')); prerequisites.forEach(c => pre.append(button(c.title, '', () => openChapter(c)))); references.append(pre); }
  const railFooter = el('div', 'lesson-rail-footer'); railFooter.append(button('Historique de Comprendre', 'text-button', () => showUnderstandingHistory(chapter))); references.append(railFooter);
  layout.append(body, aside); container.append(layout);
  if (formulaDock) {
    let toolsWidth = 0;
    const observer = new ResizeObserver(() => {
      const width = Math.round(readingTools.getBoundingClientRect().width);
      const cards = [...readingTools.querySelectorAll('.formula-memo-card')];
      if (width !== toolsWidth) { cards.forEach(card => card.classList.remove('formula-memo-wide')); toolsWidth = width; }
      const grid = readingTools.querySelector('.formula-memo-grid');
      if (formulaDock.open && getComputedStyle(grid).gridTemplateColumns.split(' ').length > 1) {
        cards.forEach(card => { if (card.scrollWidth > card.clientWidth + 1) card.classList.add('formula-memo-wide'); });
      }
      container.style.setProperty('--lesson-tools-height', `${Math.ceil(readingTools.getBoundingClientRect().height)}px`);
    }); observer.observe(readingTools);
    lessonLayoutCleanup = () => observer.disconnect();
  }
  const tutor = el('section', 'lesson-tutor'); tutor.id = 'lesson-tutor'; tutor.tabIndex = -1;
  const tutorHeader = el('div', 'section-top'); tutorHeader.append(el('h2', '', 'Comprendre avec le tuteur'));
  const sectionSelect = el('select', 'lesson-section-select'); sectionSelect.setAttribute('aria-label', 'Passage à expliquer');
  const local = chatState(chapter); const whole = el('option', '', 'Tout le chapitre'); whole.value = ''; sectionSelect.append(whole);
  chapter.lesson.forEach(part => { const option = el('option', '', part.title); option.value = part.title; option.selected = local.section === part.title; sectionSelect.append(option); });
  sectionSelect.addEventListener('change', () => { local.section = sectionSelect.value; }); tutorHeader.append(sectionSelect); tutor.append(tutorHeader);
  const tools = el('div', 'lesson-tools');
  [['rephrase', 'Expliquer autrement'], ['example', 'Un exemple simple'], ['steps', 'Étape par étape'], ['check', 'Me tester']].forEach(([approach, label]) => {
    const action = button(label, 'secondary-button', () => beginExplanation(chapter, chapter.lesson.find(part => part.title === local.section), approach)); action.disabled = local.pending; tools.append(action);
  }); tutor.append(tools); renderTutor(chapter, tutor, false, true);
  container.append(tutor);
  setCurrentSection('lesson-overview');
  requestAnimationFrame(() => {
    if (!layout.isConnected || typeof IntersectionObserver === 'undefined') return;
    const sections = destinations.filter(([id]) => id !== 'lesson-formulas').map(([id]) => document.getElementById(id)).filter(Boolean);
    const visible = new Set();
    lessonObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target); });
      const current = sections.find(section => visible.has(section));
      if (current) setCurrentSection(current.id);
    }, { rootMargin: '-8% 0px -55% 0px', threshold: 0 });
    sections.forEach(section => lessonObserver.observe(section));
  });
}
function symbolLegend(symbols) {
  const list = el('dl', 'formula-symbols');
  symbols.forEach(symbol => { const row = el('div'); const term = el('dt'); term.append(symbol.tex ? formulaNode(symbol.symbol, symbol.tex, 'symbol-expression') : document.createTextNode(symbol.symbol)); row.append(term, el('dd', '', symbol.meaning)); list.append(row); });
  return list;
}
function formulaMemoReference(formulas, { collapsed = false, onToggle } = {}) {
  const section = el('details', 'lesson-formula-dock'); section.setAttribute('aria-label', 'Formules à connaître'); section.open = !collapsed;
  const summary = el('summary', 'formula-memo-summary');
  const action = el('span', 'formula-memo-action', collapsed ? 'Déplier' : 'Replier');
  summary.append(el('h2', '', 'Formules à connaître'), el('span', 'formula-memo-count', `${formulas.length} formule${formulas.length > 1 ? 's' : ''}`), action);
  section.append(summary);
  section.addEventListener('toggle', () => {
    action.textContent = section.open ? 'Replier' : 'Déplier'; onToggle?.(!section.open);
  });
  const grid = el('div', 'formula-memo-grid');
  grid.style.setProperty('--formula-count', Math.min(4, formulas.length));
  function showFormula(label) {
    const formula = formulas.find(item => item.label === label); if (!formula) return;
    const content = el('div', 'formula-memo-details');
    content.append(formulaNode(formula.expression, formula.tex, 'formula-expression', formula.reading));
    if (formula.conditions) content.append(paragraph(formula.conditions, 'formula-conditions'));
    if (formula.symbols?.length) content.append(symbolLegend(formula.symbols));
    showDialog(formula.label, content);
  }
  formulas.forEach(formula => {
    const card = button('', 'formula-memo-card', () => showFormula(formula.label));
    card.dataset.formulaLabel = formula.label; card.dataset.focusKey = `formula:${formula.label}`;
    card.title = 'Voir les conditions, symboles et unités';
    card.setAttribute('aria-label', `${formula.label} : ${formula.expression}. Voir les conditions, symboles et unités`);
    card.append(el('strong', 'formula-memo-name', formula.label), globalThis.GymFormulaMemo.create(formula));
    grid.append(card);
  });
  section.append(grid); section.showFormula = showFormula; return section;
}
function formulaReference(formulas) {
  const section = el('section', 'formula-reference'); section.setAttribute('aria-label', 'Formules à connaître');
  section.append(el('h2', '', 'Formules à connaître'));
  const cards = el('div', 'formula-cards');
  const toggle = button('Afficher tous les symboles et unités', 'text-button formula-toggle', () => {
    const entries = [...cards.querySelectorAll('details')]; const open = entries.some(card => !card.open);
    entries.forEach(card => { card.open = open; });
    toggle.textContent = open ? 'Replier les symboles et unités' : 'Afficher tous les symboles et unités';
    toggle.setAttribute('aria-expanded', String(open));
  }); toggle.setAttribute('aria-expanded', 'false'); section.append(toggle);
  formulas.forEach(formula => {
    const card = el('details', 'formula-card');
    card.dataset.formulaLabel = formula.label;
    const summary = el('summary', 'formula-summary');
    summary.title = 'Conditions et symboles';
    summary.append(el('span', 'formula-name', formula.label), formulaNode(formula.expression, formula.tex, 'formula-expression', formula.reading));
    if (formula.conditions) summary.append(el('span', 'formula-conditions', formula.conditions));
    const details = el('div', 'formula-details');
    if (formula.symbols?.length) details.append(symbolLegend(formula.symbols));
    card.append(summary, details);
    card.addEventListener('toggle', () => {
      const allOpen = [...cards.querySelectorAll('details')].every(item => item.open);
      toggle.textContent = allOpen ? 'Replier les symboles et unités' : 'Afficher tous les symboles et unités';
      toggle.setAttribute('aria-expanded', String(allOpen));
    });
    cards.append(card);
  }); section.append(cards);
  return section;
}
function workedExample(example, { showTitle = true, guided = false } = {}) {
  const block = el('section', 'worked-example');
  if (showTitle) block.append(el('h3', '', 'Exemple résolu'));
  if (guided) block.append(paragraph('L’ÉNONCÉ', 'example-kicker'));
  block.append(paragraph(example.question, 'worked-example-question'));
  if (guided) block.append(paragraph('LE RAISONNEMENT', 'example-kicker'));
  const answer = el('div', 'answer-box');
  if (guided) answer.append(el('strong', 'example-answer-label', 'Le résultat'), paragraph(example.answer));
  else readableMath(answer, example.answer);
  block.append(stepsList(example.steps), answer);
  return block;
}
async function showUnderstandingHistory(chapter) {
  const content = el('div'); content.append(paragraph('Chargement…'));
  showDialog('Historique de Comprendre', content);
  try {
    const data = await api(`/api/understanding?chapter_id=${encodeURIComponent(chapter.id)}`);
    content.replaceChildren();
    if (!data.versions?.length) { content.append(paragraph('Aucune version enregistrée.')); return; }
    const label = el('label', 'form-label', 'Version enregistrée'); label.htmlFor = 'understanding-version';
    const select = el('select', 'lesson-section-select'); select.id = 'understanding-version';
    const detail = el('div', 'understanding-version-detail');
    function addOptions(versions) {
      versions.forEach(version => {
        const when = new Date(version.created_at).toLocaleString('fr-FR', { dateStyle:'short', timeStyle:'short', timeZone:'Europe/Prague' });
        const source = version.source === 'course' ? 'Cours' : version.provider === 'gemini' ? 'Gemini' : 'OpenAI';
        const option = el('option', '', `${when} · ${source} · ${version.title}`); option.value = version.id; select.append(option);
      });
    }
    addOptions(data.versions); content.append(label, select, detail);
    async function loadVersion() {
      detail.replaceChildren(paragraph('Chargement…'));
      try {
        const result = await api(`/api/understanding?chapter_id=${encodeURIComponent(chapter.id)}&version_id=${encodeURIComponent(select.value)}`);
        const version = result.version; detail.replaceChildren();
        if (version.source === 'course') {
          const course = version.content.course;
          if (course.intro) detail.append(paragraph(course.intro));
          if (course.formulas?.length) detail.append(formulaReference(course.formulas));
          course.lesson.forEach(part => {
            const section = el('section', 'lesson-block'); section.append(el('h3', '', part.title), paragraph(part.body));
            if (part.formula) section.append(formulaNode(part.formula, part.formula_tex, 'lesson-equation'));
            if (part.symbols?.length) section.append(symbolLegend(part.symbols));
            if(part.pitfall)section.append(paragraph(part.pitfall,'lesson-pitfall'));
            detail.append(section);
          });
          globalThis.GymLessonSupport.examplesFor(course).forEach(example => detail.append(workedExample(example)));
          const visual = globalThis.GymLessonSupport.createVisual(course, { key: `history-${version.id}` }); if (visual) detail.append(visual);
          if(course.takeaway)detail.append(paragraph(course.takeaway,'lesson-takeaway'));
          if(course.vocabulary?.length){detail.append(el('h3','','Lexique FR / CZ'));const list=el('dl','formula-symbols');course.vocabulary.forEach(word=>{const row=el('div');row.append(el('dt','',word.fr),el('dd','',word.cs));list.append(row);});detail.append(list);}
        } else {
          const explanation = tutorContent(version.content.reply); explanation.classList.add('saved-explanation'); detail.append(explanation);
          const request = el('details'); request.append(el('summary', '', 'Question enregistrée'), paragraph(version.content.request)); detail.append(request);
          detail.append(button('Continuer avec cette explication', 'primary-button', async () => {
            try {
              if (version.provider && version.provider !== providerId()) {
                if (state.finder.pending) { toast('Attends la fin de la recherche avant de changer de fournisseur.'); return; }
                state.config = await api('/api/provider', { method:'POST', body:JSON.stringify({provider:version.provider}) });
                clearFinderResult();
              }
              const local = chatState(chapter);
              local.messages = [{role:'user',content:version.content.section ? `Reprenons « ${version.content.section} ».` : version.content.request,requestContent:version.content.request}, {role:'assistant',content:version.content.reply}];
              local.section = version.content.section || ''; local.mode = 'understand';
              document.getElementById('info-dialog').close(); state.tab='lesson'; render();
              requestAnimationFrame(()=>document.getElementById('lesson-tutor')?.scrollIntoView({behavior:'smooth'}));
            } catch(error) { toast(error.message); }
          }));
        }
      } catch(error) { detail.replaceChildren(paragraph(error.message, 'error-message')); }
    }
    select.addEventListener('change', loadVersion);
    if (data.next_cursor) {
      let cursor=data.next_cursor;
      const more=button('Versions plus anciennes','text-button',async()=>{
        more.disabled=true;
        try { const page=await api(`/api/understanding?chapter_id=${encodeURIComponent(chapter.id)}&cursor=${encodeURIComponent(cursor)}`);addOptions(page.versions);cursor=page.next_cursor;if(!cursor)more.remove(); }
        catch(error){toast(error.message);}finally{more.disabled=false;}
      }); content.append(more);
    }
    await loadVersion();
  } catch(error) { content.replaceChildren(paragraph(error.message, 'error-message')); }
}
function stepsList(steps) { const list = el('ol', 'steps'); steps.forEach(step => list.append(readableMath(el('li'), step))); return list; }
function exerciseState(exercise) {
  if (!state.exercises.has(exercise.id)) {
    let hints = 0;
    try { const saved = JSON.parse(localStorage.getItem(`gymtutor-hints:${exercise.id}`)); if (saved && Date.now() - saved.time < 24 * 60 * 60 * 1000 && Number.isInteger(saved.count)) hints = Math.max(0, Math.min(saved.count, exercise.hints.length)); } catch { /* Stockage facultatif en navigation privée. */ }
    let hintsAt = 0;
    try { const saved = JSON.parse(localStorage.getItem(`gymtutor-hints:${exercise.id}`)); if (hints) hintsAt = saved.time; } catch { /* Stockage facultatif. */ }
    state.exercises.set(exercise.id, { answer: '', hints, hintsAt, result: null, pending: false, error: '' });
  }
  const local = state.exercises.get(exercise.id);
  if (local.hints && !Number.isFinite(local.hintsAt)) {
    try { const saved = JSON.parse(localStorage.getItem(`gymtutor-hints:${exercise.id}`)); if (Number.isFinite(saved?.time)) local.hintsAt = saved.time; } catch { /* Ancienne session sans date. */ }
  }
  if (local.hints && (!Number.isFinite(local.hintsAt) || Date.now() - local.hintsAt >= 86400000)) { local.hints = 0; local.hintsAt = 0; }
  return local;
}
function renderPractice(chapter, container) {
  if (!chapter.exercises.length) {
    const empty = emptyState('Travailler cette nouvelle notion', 'Cette leçon contient un exemple guidé. Le tuteur peut aussi t’accompagner sur ton exercice.');
    empty.append(button('Voir l’exemple guidé', 'secondary-button', () => selectTab('lesson')),
      button('Demander au tuteur', 'primary-button', () => selectTab('tutor')));
    container.append(empty); return;
  }
  if (subjectFor(chapter).subject === 'czech-literature') {
    container.append(paragraph('Ces questions vérifient tes repères et ton raisonnement. Pour une analyse rédigée, explique ton interprétation au tuteur en citant les indices du texte.', 'subject-practice-note'));
  }
  const layout = el('div', 'exercise-layout'); const picker = el('div', 'exercise-picker');
  const exercise = chapter.exercises[state.exerciseIndex] || chapter.exercises[0]; const local = exerciseState(exercise);
  const finished = Boolean(local.result && (local.result.correct || local.result.revealed || local.result.expected_answer !== undefined));
  const generation = state.generating.get(chapter.id) || {pending:false,error:''}; state.generating.set(chapter.id,generation);
  [1,2,3].forEach(level => {
    const group = chapter.exercises.filter(item => item.difficulty === level);
    const pick = button('', `exercise-pick${exercise.difficulty === level ? ' selected' : ''}`, () => {
      if(exercise.difficulty===level)return;
      const next=group.find(item=>!exerciseState(item).result)||group[0];state.exerciseIndex=chapter.exercises.indexOf(next);render();
    });
    pick.id = `exercise-level-${level}`;
    pick.setAttribute('aria-pressed', String(exercise.difficulty === level)); pick.disabled=generation.pending;
    pick.append(el('strong', '', difficultyNames[level]), el('span', '', `${group.length} exercice${group.length>1?'s':''}`));
    picker.append(pick);
  });
  const fresh=button(generation.pending?'Préparation…':'Nouvel exercice','secondary-button',()=>generateExercise(chapter,exercise.difficulty));fresh.disabled=generation.pending||local.pending;picker.append(fresh);
  if(generation.error){const error=el('div','error-message',generation.error);error.setAttribute('role','alert');picker.append(error);}
  const panel = el('div', 'panel'); const form = el('form');
  const savedExercises=chapter.exercises.filter(item=>item.difficulty===exercise.difficulty);
  if(savedExercises.length>1){
    const label=el('label','form-label','Exercices de ce niveau');label.htmlFor='saved-exercise';
    const select=el('select','lesson-section-select');select.id='saved-exercise';select.disabled=generation.pending||local.pending;
    savedExercises.forEach((item,index)=>{const option=el('option','',item.generated?`Exercice ${index+1}`:'Exercice de départ');option.value=item.id;option.selected=item.id===exercise.id;select.append(option);});
    select.addEventListener('change',()=>{state.exerciseIndex=chapter.exercises.findIndex(item=>item.id===select.value);render();});panel.append(label,select);
  }
  form.append(paragraph(difficultyNames[exercise.difficulty] || 'S’entraîner', 'eyebrow'), paragraph(exercise.question, 'exercise-question'));
  const label = el('label', 'form-label', 'Ta réponse'); label.htmlFor = 'exercise-answer'; form.append(label);
  if (exercise.kind === 'choice') {
    const group = el('div'); group.setAttribute('role', 'radiogroup'); group.setAttribute('aria-label', 'Ta réponse');
    exercise.choices.forEach((choice, index) => {
      const row = el('label', 'choice'); const input = el('input'); input.type = 'radio'; input.name = 'answer'; input.value = choice; input.id = `choice-${index}`; input.checked = local.answer === choice;
      input.disabled = finished || local.pending;
      input.addEventListener('change', () => { local.answer = choice; }); row.append(input, el('span', '', choice)); group.append(row);
    }); form.append(group); label.removeAttribute('for');
  } else {
    const row = el('div', 'answer-input-row'); const input = el('input', 'answer-input'); input.id = 'exercise-answer'; input.name = 'answer'; input.type = 'text'; input.inputMode = 'decimal'; input.autocomplete = 'off'; input.placeholder = 'Écris ton résultat'; input.value = local.answer; input.required = true;
    input.disabled = finished || local.pending;
    input.addEventListener('input', () => { local.answer = input.value; }); row.append(input); if (exercise.unit) row.append(el('span', 'unit-label', exercise.unit));
    form.append(row, paragraph('Nombre ou fraction, sans l’unité.', 'input-help'));
  }
  const actions = el('div', 'button-row');
  const submit = button(local.pending ? 'Vérification…' : 'Vérifier ma réponse', 'primary-button'); submit.id = 'exercise-submit'; submit.type = 'submit'; submit.disabled = finished || local.pending || generation.pending;
  const hint = button(local.hints ? 'Un autre indice' : 'Un indice', 'secondary-button', async () => {
    if (local.pending) return; local.pending = true; local.error = ''; render();
    try {
      const data = await api('/api/exercise/hint', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, exercise_id: exercise.id }) });
      local.hints = data.hints_used;
      local.hintsAt = Date.now();
      try { localStorage.setItem(`gymtutor-hints:${exercise.id}`, JSON.stringify({ count: local.hints, time: local.hintsAt })); } catch { /* Stockage facultatif. */ }
    } catch (error) { local.error = error.message; }
    finally { local.pending = false; if (state.chapter === chapter.id && state.tab === 'practice') { render(); document.getElementById('exercise-hint')?.focus({ preventScroll: true }); } }
  }); hint.id = 'exercise-hint'; hint.disabled = local.hints >= exercise.hints.length || finished || local.pending || generation.pending;
  actions.append(submit, hint); form.append(actions);
  if (local.hints) { const box = el('div', 'hint-box'); exercise.hints.slice(0, local.hints).forEach((text, index) => box.append(paragraph(`Indice ${index + 1} : ${text}`))); form.append(box); }
  if (local.error) { const error = el('div', 'error-message', local.error); error.setAttribute('role', 'alert'); form.append(error); }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (local.pending || finished) return;
    if (!local.answer.trim()) { local.error = 'Écris ou sélectionne une réponse avant de vérifier.'; render(); return; }
    local.pending = true; local.error = ''; render();
    try {
      local.result = await api('/api/exercise', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, exercise_id: exercise.id, answer: local.answer, hints_used: local.hints, progressive: true }) });
      if (local.result.progress) state.progress = local.result.progress;
      refreshLearningPlan(subjectFor(chapter).subject);
    } catch (error) { local.error = error.message; }
    finally { local.pending = false; if (state.chapter === chapter.id && state.tab === 'practice') { render(); document.getElementById(local.error ? 'exercise-answer' : 'exercise-feedback')?.focus({ preventScroll: true }); } }
  });
  panel.append(form);
  if (local.result) {
    const feedback = el('div', `feedback${local.result.correct ? ' correct' : ''}`); feedback.setAttribute('role', 'status');
    feedback.id = 'exercise-feedback'; feedback.tabIndex = -1;
    const autonomy = local.result.independent !== undefined ? local.result.independent : local.hints === 0;
    feedback.append(el('h3', '', local.result.correct ? 'Oui, c’est juste.' : finished ? 'Regardons la démarche.' : 'Pas encore. Tu peux réessayer.'), paragraph(local.result.feedback || (local.result.correct ? (autonomy ? 'Réponse réussie sans indice.' : 'Réponse réussie avec aide ou après une correction récente. Essaie un nouvel exercice pour vérifier sans aide.') : finished ? `Réponse attendue : ${local.result.expected_answer}` : 'Vérifie les données, les signes et les unités. Change ta réponse, ou demande un indice.')));
    if (local.result.solution) feedback.append(stepsList(local.result.solution));
    if (!local.result.correct && finished && local.result.expected_answer !== undefined) feedback.append(paragraph(`Réponse attendue : ${local.result.expected_answer}`));
    const row=el('div','button-row');
    if (!finished) {
      row.append(button('Réessayer', 'primary-button', () => { local.result = null; render(); document.getElementById('exercise-answer')?.focus(); if (exercise.kind === 'choice') document.getElementById('choice-0')?.focus(); }));
      const reveal = button('Voir le corrigé', 'text-button', async () => {
        if (local.pending) return; local.pending = true; local.error = ''; render();
        try {
          local.result = await api('/api/exercise/reveal', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, exercise_id: exercise.id }) });
          if (local.result.progress) state.progress = local.result.progress;
          refreshLearningPlan(subjectFor(chapter).subject);
        } catch (error) { local.error = error.message; }
        finally { local.pending = false; if (state.chapter === chapter.id && state.tab === 'practice') { render(); document.getElementById('exercise-feedback')?.focus({ preventScroll: true }); } }
      }); reveal.disabled = local.pending; row.append(reveal);
      const help = button('Aide du tuteur', 'secondary-button', () => {
        const chat = chatState(chapter); chat.mode = 'exercise';
        chat.exerciseId = exercise.id;
        chat.draft = `Je bloque sur cet exercice : ${exercise.question}\nMa réponse : ${local.answer}\nAide-moi à trouver mon erreur avec une seule question, sans donner le résultat.`;
        selectTab('tutor'); document.getElementById('chat-input')?.focus();
      }); help.disabled = local.pending; row.append(help);
    } else {
      const more=button('Autre exercice de ce niveau','primary-button',()=>generateExercise(chapter,exercise.difficulty));more.disabled=generation.pending;row.append(more);
      if(local.result.correct && autonomy && exercise.difficulty<3)row.append(button('Niveau suivant','secondary-button',()=>{state.exerciseIndex=chapter.exercises.findIndex(item=>item.difficulty===exercise.difficulty+1);render();}));
      else if(!local.result.correct && exercise.difficulty>1) row.append(button('Reprendre plus simplement','secondary-button',()=>generateExercise(chapter,exercise.difficulty-1)));
      row.append(button('Mon prochain pas','text-button',()=>navigate('programme')));
    }
    feedback.append(row);
    panel.append(feedback);
  }
  layout.append(picker, panel); container.append(layout);
}
async function generateExercise(chapter,difficulty) {
  const generation=state.generating.get(chapter.id)||{pending:false,error:''};if(generation.pending)return;
  generation.pending=true;generation.error='';state.generating.set(chapter.id,generation);render();
  try{
    const result=await api('/api/exercises/generate',{method:'POST',body:JSON.stringify({chapter_id:chapter.id,difficulty})});
    if(!chapter.exercises.some(item=>item.id===result.exercise.id))chapter.exercises.push(result.exercise);
    if(result.progress)state.progress=result.progress;
    refreshLearningPlan(subjectFor(chapter).subject);
    if(state.chapter===chapter.id)state.exerciseIndex=chapter.exercises.findIndex(item=>item.id===result.exercise.id);
  }catch(error){generation.error=error.message;}
  finally{generation.pending=false;if(state.chapter===chapter.id&&state.tab==='practice'){render();document.getElementById('exercise-answer')?.focus({preventScroll:true});if(chapter.exercises[state.exerciseIndex]?.kind==='choice')document.getElementById('choice-0')?.focus({preventScroll:true});}}
}
function chatState(chapter) {
  const key = `${providerId()}:${chapter.id}`;
  if (!state.chats.has(key)) state.chats.set(key, { messages: [], mode: 'understand', section: '', draft: '', image: null, pending: false, error: '' });
  return state.chats.get(key);
}
async function sendTutorMessage(chapter, local, message, { image = null, displayText = message, quick = false, mode = local.mode, approach = 'question' } = {}) {
  if (local.pending) return;
  const selectedProvider = providerId();
  const previous = local.messages.filter(m => !m.failed).map(m => ({ role: m.role, content: m.requestContent || m.content })).slice(-16);
  const sent = { role: 'user', content: displayText, requestContent: message, image };
  local.messages.push(sent); local.pending = true; local.error = '';
  let photoAnalysis = Promise.resolve();
  if (image) {
    local.photoResult = null; local.photoError = ''; local.changeError = '';
    photoAnalysis = api('/api/lesson-match', { method: 'POST', body: JSON.stringify({ image, message: displayText.slice(0, 4000) }) })
      .then(result => { local.photoResult = normalizeFinderResult(result); })
      .catch(error => { local.photoError = error.message; });
  }
  if (!quick) { local.draft = ''; local.image = null; }
  render();
  try {
    const visual=globalThis.GymLessonSupport.describeVisual(chapter);
    const [response, lessons] = await Promise.allSettled([
      api('/api/chat', { method: 'POST', body: JSON.stringify({ chapter_id: chapter.id, ...(mode === 'exercise' && local.exerciseId ? { exercise_id: local.exerciseId } : {}), mode, message:message+(visual?`\nSchéma pédagogique du chapitre : ${visual}`:''), history: previous, section:local.section||'',approach,display_text:displayText, ...(image ? { image } : {}) }) }),
      ...(image ? [photoAnalysis.then(() => {
        if (local.photoError) throw new Error(local.photoError);
        return local.photoResult;
      })] : []),
    ]);
    const reply = { role: 'assistant', content: response.status === 'fulfilled' ? response.value.reply : '' };
    if (lessons?.status === 'fulfilled') reply.lessonMatch = lessons.value;
    if (lessons?.status === 'rejected') reply.lessonMatchError = 'La recherche de leçon n’a pas abouti. Réessaie dans « Cours depuis une photo ».';
    if (reply.content || reply.lessonMatch || reply.lessonMatchError) local.messages.push(reply);
    if (response.status === 'rejected') throw response.reason;
  } catch (error) {
    sent.failed = true; local.error = error.message;
    if (!quick) { local.draft = displayText; local.image = image; }
  } finally {
    await photoAnalysis;
    local.pending = false;
    const onChapter = state.chapter === chapter.id;
    const onGeneral = state.page === 'tutor' && chapter.id === `general-${state.subject}`;
    if (providerId() === selectedProvider && (onChapter || onGeneral)) render();
  }
}
function renderTutorLessons(container, message, local = message) {
  if (!message.lessonMatch && !message.lessonMatchError) return;
  const results = el('section', 'finder-results tutor-lessons'); results.setAttribute('aria-label', 'Leçons suggérées pour la photo');
  if (message.lessonMatch) renderFinderResults(results, message.lessonMatch,
    () => navigate('find'), () => document.getElementById('chat-input')?.focus(), local);
  else results.append(paragraph(message.lessonMatchError, 'input-help'), button('Cours depuis une photo', 'text-button', () => navigate('find')));
  container.append(results);
}
function beginExplanation(chapter, section, approach) {
  const local = chatState(chapter); if (local.pending) return;
  local.exerciseId = null;
  local.section = section?.title || ''; local.mode = 'understand';
  const target = section ? `« ${section.title} »` : `le chapitre « ${chapter.title} »`;
  const instructions = {
    rephrase: `Explique autrement ${target}. Change réellement de représentation ou de méthode, avec un nouvel exemple, plutôt que de reformuler les mêmes phrases.`,
    example: `Explique ${target} avec un exemple plus simple et concret. Définis les symboles et détaille les calculs utiles.`,
    steps: `Reprends ${target} étape par étape, en commençant par les prérequis utiles. Une idée à la fois.`,
    check: `Pose-moi une seule question courte pour vérifier si j’ai compris ${target}. Attends ma réponse avant de donner la solution.`,
  };
  const labels = { rephrase: `Explique autrement ${target}.`, example: `Un exemple simple pour ${target}.`, steps: `Reprenons ${target} étape par étape.`, check: `Vérifie ma compréhension de ${target}.` };
  const message = instructions[approach] + (approach === 'check' ? '' : ' Termine par une courte question pour vérifier ma compréhension et attends ma réponse.') + (section ? `\nPassage du cours à expliquer : ${sectionContext(section)}` : '');
  if (state.config.ai_available) void sendTutorMessage(chapter, local, message, { displayText: labels[approach], quick: true, mode: 'understand',approach });
  else render();
  requestAnimationFrame(() => document.getElementById('lesson-tutor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}
function sectionContext(section){return [section.body,section.formula?`Formule : ${section.formula}`:'',...(section.symbols||[]).map(item=>`${item.symbol} : ${item.meaning}`)].filter(Boolean).join('\n');}
function renderGeneralTutor() {
  const subject = currentSubject();
  main.append(paragraph(subject.label.toLocaleUpperCase('fr-FR'), 'eyebrow'), el('h1', '', 'Le tuteur'));
  const container = el('section'); container.setAttribute('aria-label', 'Tuteur de la matière');
  renderTutor({ id: `general-${subject.subject}`, title: subject.label }, container, true); main.append(container);
}
function renderTutor(chapter, container, general = false, embedded = false) {
  const local = chatState(chapter);
  const literature = (general ? state.subject : subjectFor(chapter)?.subject) === 'czech-literature';
  const toolbar = el('div', 'tutor-toolbar'); const provider = button(providerLabel(), 'provider-pill', showConfig);
  provider.setAttribute('aria-label', `Fournisseur : ${providerLabel()}`); toolbar.append(provider, button('Changer', 'text-button', showConfig)); container.append(toolbar);
  if (!state.config.ai_available) {
    const banner = el('div', 'offline-banner');
    banner.append(el('h3', '', `Clé ${providerLabel()} manquante`), button('Configurer le tuteur', 'secondary-button', showConfig)); container.append(banner);
    const row = el('div', 'button-row');
    if (general) row.append(button('Choisir un chapitre', 'primary-button', () => navigate('programme')));
    else if (!embedded) row.append(button('Revoir le cours', 'secondary-button', () => selectTab('lesson')), button('Faire un exercice', 'primary-button', () => selectTab('practice')));
    if (!embedded) container.append(row); return;
  }
  const layout = el('div', `chat-layout${embedded ? ' embedded-chat' : ''}`); const panel = el('div', 'panel chat-panel'); const history = el('div', 'chat-history'); history.setAttribute('role', 'log'); history.setAttribute('aria-label', 'Conversation avec le tuteur'); history.setAttribute('aria-live', 'polite');
  if (!local.messages.length) history.append(paragraph(embedded ? 'Choisis une explication ci-dessus, ou pose ta question.' : literature ? 'Ajoute un extrait, propose ton interprétation ou demande un repère sur une œuvre. Le tuteur t’aide à justifier ta lecture.' : 'Pose ta question, demande le tracé d’une fonction ou ajoute une photo de ton exercice.', 'inline-empty'));
  local.messages.forEach(message => {
    const node = el('div', `chat-message${message.role === 'user' ? ' user' : ''}`); node.append(el('span', 'message-author', message.role === 'user' ? 'TOI' : 'LE TUTEUR'), message.role === 'assistant' ? tutorContent(message.content) : paragraph(message.content));
    if (message.role === 'assistant') renderTutorLessons(node, message, local);
    if (message.image) { const img = el('img'); img.src = message.image; img.alt = 'Photo de l’exercice envoyé'; node.append(img); } history.append(node);
  });
  if (local.pending) history.append(el('div', 'chat-message', 'Le tuteur prépare sa réponse…'));
  panel.append(history);
  const form = el('form', 'chat-form'); const label = el('label', 'form-label', 'Ta question'); label.htmlFor = 'chat-input';
  const input = el('textarea'); input.id = 'chat-input'; input.placeholder = literature ? 'Quel passage ou quelle interprétation veux-tu travailler ?' : 'Qu’est-ce qui bloque ?'; input.value = local.draft; input.disabled = local.pending; input.maxLength = 12000; input.addEventListener('input', () => { local.draft = input.value; });
  form.append(label, input);
  if (local.image) {
    const preview = el('div', 'image-preview'); const img = el('img'); img.src = local.image; img.alt = 'Photo prête à envoyer';
    preview.append(img, button('Retirer la photo', '', () => { local.image = null; render(); })); form.append(preview);
  }
  const row = el('div', 'button-row');
  const file = el('input'); file.id = 'chat-image'; file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true; file.disabled = local.pending;
  file.addEventListener('change', async () => {
    const image = file.files[0]; if (!image) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) { toast('Choisis une image JPEG, PNG ou WebP.'); return; }
    if (image.size > 6 * 1024 * 1024) { toast('Choisis une photo de moins de 6 Mo.'); return; }
    try { local.image = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Cette photo ne peut pas être lue.')); reader.readAsDataURL(image); }); render(); }
    catch (error) { toast(error.message); }
  });
  const fileLabel = photoPickerButton({ image: local.image, disabled: local.pending,
    onComputer: () => file.click(), onPhoto: photo => {
      local.image = photo.image; local.error = ''; render(); toast('Photo reçue. Tu peux envoyer ta question.');
    } });
  const send = button(local.pending ? 'Envoi…' : 'Envoyer', 'primary-button'); send.type = 'submit'; send.disabled = local.pending; row.append(fileLabel, file, send); form.append(row);
  if (local.error) { const error = el('div', 'error-message', local.error); error.setAttribute('role', 'alert'); form.append(error); }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (local.pending) return; const message = local.draft.trim();
    if (!message && !local.image) { local.error = 'Ajoute une question ou une photo.'; render(); return; }
    const displayText = message || 'Peux-tu m’aider à comprendre cet exercice ?';
    const section = embedded && chapter.lesson.find(part => part.title === local.section);
    const requestText = displayText + (section ? `\nMa question porte sur « ${section.title} ». Passage du cours : ${sectionContext(section)}` : '');
    await sendTutorMessage(chapter, local, requestText, { displayText, image: local.image, mode: embedded ? 'understand' : local.mode });
  }); panel.append(form);
  layout.append(panel);
  if (!embedded) {
    const aside = el('aside', 'panel tutor-side'); aside.append(el('h3', '', 'Mode')); const modes = el('div', 'mode-group');
    [['understand', 'Comprendre'], ['exercise', 'Un exercice'], ['review', 'Réviser']].forEach(([mode,text]) => {
      const b = button(text, `mode-button${local.mode === mode ? ' selected' : ''}`, () => { local.mode = mode; if (mode !== 'exercise') local.exerciseId = null; render(); }); b.setAttribute('aria-pressed', String(local.mode === mode)); b.disabled = local.pending; modes.append(b);
    }); aside.append(modes); layout.append(aside);
  }
  container.append(layout); requestAnimationFrame(() => {
    const latest = history.lastElementChild;
    if (latest?.querySelector('.chat-plot')) {
      history.scrollTop += latest.getBoundingClientRect().top - history.getBoundingClientRect().top - 20;
    } else history.scrollTop = history.scrollHeight;
  });
}
function emptyState(title, text, icon = '✓') {
  const empty = el('div', 'empty-state'); const glyph = el('span', 'empty-icon', icon); glyph.setAttribute('aria-hidden', 'true'); empty.append(glyph, el('h2', '', title), paragraph(text)); return empty;
}
function renderReviews() {
  main.append(el('h1', '', 'À revoir'));
  const chapters = allChapters().filter(c => chapterProgress(c.id).status === 'review');
  if (!chapters.length) { const empty = emptyState('Pas de révision prévue', 'Les rappels apparaissent après tes premières réussites.'); empty.append(button('Voir les chapitres', 'primary-button', () => navigate('programme'))); main.append(empty); return; }
  const list = el('div', 'review-list'); chapters.forEach(c => list.append(chapterCard(c))); main.append(list);
}
function renderProgress() {
  main.append(el('h1', '', 'Mes progrès'), renderStats(allChapters()));
  main.append(paragraph('Réussi seul : 3 exercices distincts, sans indice. Révision après 3 jours.', 'progress-note'));
  const chapters = allChapters().filter(c => chapterProgress(c.id).attempts > 0);
  if (!chapters.length) { const empty = emptyState('Pas encore de résultats', 'Commence par un exercice.', '✧'); empty.append(button('Choisir un chapitre', 'primary-button', () => navigate('programme'))); main.append(empty); return; }
  const wrap = el('div', 'progress-table-wrap'); const table = el('table', 'progress-table'); const head = el('thead'); const headRow = el('tr');
  ['Chapitre', 'Suivi', 'Réussites seul', 'Dernière tentative', 'Révision'].forEach(text => { const th = el('th', '', text); th.scope = 'col'; headRow.append(th); }); head.append(headRow); const body = el('tbody');
  chapters.sort((a,b) => String(chapterProgress(b.id).last_attempt).localeCompare(String(chapterProgress(a.id).last_attempt))).forEach(chapter => {
    const progress = chapterProgress(chapter.id); const row = el('tr'); const name = el('td'); name.append(button(chapter.title, 'chapter-link', () => openChapter(chapter, 'practice')));
    const status = el('td'); status.append(el('span', `status-pill ${progress.status}`, statusNames[progress.status]));
    row.append(name, status, el('td', '', `${progress.independent_successes || 0} / ${chapter.exercises.length}`), el('td', '', dateLabel(progress.last_attempt)), el('td', '', progress.status === 'review' ? 'À revoir' : dateLabel(progress.review_due))); body.append(row);
  }); table.append(head, body); wrap.append(table); main.append(wrap);
  const row = el('div', 'button-row'); row.append(button('Sauvegarder mes résultats', 'secondary-button', async () => {
    try { const data = await api('/api/export'); const blob = new Blob([JSON.stringify(data,null,2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = el('a'); anchor.href = url; anchor.download = `gymtutor-progres-${new Date().toLocaleDateString('fr-CA')}.json`; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Sauvegarde téléchargée.'); } catch (error) { toast(error.message); }
  })); main.append(row, paragraph('Progrès, exercices et versions de Comprendre sont sauvegardés sur cet ordinateur.', 'bottom-note'));
}
function showDialog(title, content) { document.getElementById('dialog-title').textContent = title; document.getElementById('dialog-content').replaceChildren(content); document.getElementById('info-dialog').showModal(); }
function showConfig() {
  const content = el('div'); renderProviderSettings(content); showDialog('Réglages du tuteur', content);
}
function renderProviderSettings(content, errorMessage = '') {
  content.replaceChildren(); const options = el('div', 'provider-options');
  const providers = state.config.providers?.length ? state.config.providers : [{ id: 'openai', label: 'OpenAI', configured: state.config.ai_available, model: state.config.model }, { id: 'gemini', label: 'Gemini', configured: false, model: '' }];
  const chatPending = [...state.chats.values()].some(chat => chat.pending);
  providers.forEach(provider => {
    const selected = provider.id === providerId();
    const option = button('', `provider-option${selected ? ' selected' : ''}`, async () => {
      if (selected || state.providerPending || state.finder.pending) return;
      state.providerPending = true; renderProviderSettings(content);
      try {
        const previousProvider = providerId();
        state.config = await api('/api/provider', { method: 'POST', body: JSON.stringify({ provider: provider.id }) });
        if (providerId() !== previousProvider) clearFinderResult();
      }
      catch (error) { errorMessage = error.message; }
      finally {
        state.providerPending = false;
        render();
        renderProviderSettings(content, errorMessage);
        content.querySelector('[aria-pressed="true"]')?.focus();
      }
    });
    option.setAttribute('aria-pressed', String(selected)); option.disabled = state.providerPending || chatPending || state.finder.pending;
    option.append(el('strong', '', provider.label), el('span', 'provider-status', provider.configured ? 'Clé configurée' : 'Clé à ajouter')); options.append(option);
  }); content.append(options);
  const selected = providers.find(provider => provider.id === providerId()) || providers[0];
  const detail = el('div', 'provider-detail');
  if (!selected.configured) {
    detail.append(paragraph('Dans le dossier GymTutor, copie .env.example en .env et renseigne :'));
    const pre = el('pre'); pre.append(el('code', '', `${selected.id === 'gemini' ? 'GEMINI_API_KEY' : 'OPENAI_API_KEY'}=ta_nouvelle_cle`)); detail.append(pre, paragraph('Enregistre puis relance GymTutor.'));
  }
  if (selected.model) detail.append(paragraph(`Modèle : ${selected.model}`, 'provider-status'));
  detail.append(paragraph('Les questions et photos sont envoyées au fournisseur choisi. L’usage dépend de sa facturation API.', 'provider-status'));
  if (chatPending) detail.append(paragraph('Attends la réponse avant de changer de fournisseur.', 'provider-status'));
  if (state.finder.pending) detail.append(paragraph('Attends la fin de la recherche avant de changer de fournisseur.', 'provider-status'));
  if (errorMessage) { const error = el('div', 'error-message', errorMessage); error.setAttribute('role', 'alert'); detail.append(error); }
  content.append(detail);
}
function showSources() {
  const subject = currentSubject();
  if (!subject) { toast('Le programme est en cours de chargement.'); return; }
  const content = el('div'); content.append(paragraph('RVP ZV : fondations. RVP G : approfondissement.'));
  const sources = new Map(); subject.sources.forEach(source => sources.set(source.url, source));
  const list = el('ul', 'source-list'); sources.forEach(source => { if (!/^https:\/\//i.test(source.url)) return; const li = el('li'); const link = el('a', '', source.label); link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; li.append(link); list.append(li); }); content.append(list);
  showDialog(`Références · ${subject.label}`, content);
}
document.querySelectorAll('[data-page]').forEach(node => node.addEventListener('click', () => navigate(node.dataset.page)));
document.querySelectorAll('[data-subject]').forEach(node => node.addEventListener('click', () => { state.query = ''; navigate(['tutor', 'find'].includes(state.page) ? state.page : 'programme', node.dataset.subject); }));
document.getElementById('sources-button').addEventListener('click', showSources);
document.getElementById('config-button').addEventListener('click', showConfig);
document.getElementById('learner-button').addEventListener('click', showLearnerSettings);
document.getElementById('close-dialog').addEventListener('click', () => document.getElementById('info-dialog').close());
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
document.getElementById('info-dialog').addEventListener('click', event => { if (event.target === document.getElementById('info-dialog')) { const rect = event.target.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close(); } });
window.addEventListener('hashchange', () => { if (state.subjects.length) { readRoute(); state.exerciseIndex = 0; render(); } });
function saveSession(){
  if(!state.subjects.length)return;
  try{
    const chapter=chapterById(state.chapter);
    const exercises=[...state.exercises].map(([key,value])=>[key,{answer:value.answer,hints:value.hints,hintsAt:value.hintsAt,result:value.result?{correct:value.result.correct,independent:value.result.independent,solution:value.result.solution,expected_answer:value.result.expected_answer,feedback:value.result.feedback,revealed:value.result.revealed}:null,pending:false,error:''}]);
    const chats=[...state.chats].map(([key,value])=>[key,{...value,image:null,pending:false,error:'',messages:value.messages.slice(-16).map(({image,...message})=>message)}]);
    sessionStorage.setItem('gymtutor-session-v2',JSON.stringify({exerciseId:chapter?.exercises[state.exerciseIndex]?.id,exercises,chats}));
  }catch{/* La sauvegarde des progrès et versions reste assurée par le serveur. */}
}
window.addEventListener('beforeunload',saveSession);
window.addEventListener('gymtutor:before-reload',saveSession);
async function initialize() {
  try {
    const [curriculum, progress, config] = await Promise.all([api('/api/curriculum'), api('/api/progress'), api('/api/config')]);
    state.subjects = curriculum.subjects;
    if (!state.subjects?.length) throw new Error('Le programme n’a pas pu être chargé. Vérifie la présence des fichiers dans le dossier curriculum.');
    state.progress = progress; state.config = config; readRoute();
    try{const saved=JSON.parse(sessionStorage.getItem('gymtutor-session-v2'));if(saved){state.exercises=new Map(saved.exercises||[]);state.chats=new Map(saved.chats||[]);const chapter=chapterById(state.chapter);const index=chapter?.exercises.findIndex(item=>item.id===saved.exerciseId);if(index>=0)state.exerciseIndex=index;}}catch{/* Une session absente n'empêche pas de travailler. */}
    render();
    await Promise.all(state.subjects.map(subject => refreshLearningPlan(subject.subject)));
  } catch (error) {
    main.replaceChildren(); const box = el('div', 'error-page'); box.append(el('h1', '', 'L’atelier n’est pas encore prêt'), paragraph(error.message), button('Réessayer', 'primary-button', initialize)); main.append(box);
  }
}
initialize();
