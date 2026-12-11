/** Recommendations use observed work, never a fixed label for a student's ability. */
export const DEFAULT_PROFILE = Object.freeze({
  goal: 'understand', pace: 'balanced', explanation: 'steps', session_minutes: 15,
});

export const PROFILE_OPTIONS = Object.freeze({
  goal: ['understand', 'practice', 'exam'], pace: ['guided', 'balanced', 'challenge'],
  explanation: ['concrete', 'steps', 'visual'], session_minutes: [10, 15, 20, 30],
});

export function validProfile(profile) {
  return profile && typeof profile === 'object' && !Array.isArray(profile)
    && Object.keys(profile).every(key => Object.hasOwn(PROFILE_OPTIONS, key))
    && Object.entries(PROFILE_OPTIONS).every(([key, values]) => values.includes(profile[key]));
}

export function buildLearningPlan({ subjects, progress, attempts, support = [], profile, subject, now }) {
  const chapters = subjects.flatMap(group => group.chapters.map(chapter => ({ ...chapter, subject: group.subject })));
  const byId = new Map(chapters.map(chapter => [chapter.id, chapter]));
  const freshExercise = (chapter, difficulty) => {
    const attempted = new Set(attempts.filter(row => row.chapter_id === chapter.id).map(row => row.exercise_id));
    const assisted = new Set(support.filter(row => row.chapter_id === chapter.id
      && (row.hints_used || row.revealed_at || row.tutor_help_at) && now.getTime() - Date.parse(row.updated_at) < 86400000)
      .map(row => row.exercise_id));
    const usedEvidence = new Set(chapter.exercises.filter(item => attempted.has(item.id) || assisted.has(item.id))
      .map(item => item.evidence_id || item.id));
    return chapter.exercises.find(item => item.difficulty === difficulty && !usedEvidence.has(item.evidence_id || item.id));
  };
  const candidates = chapters.filter(chapter => !subject || chapter.subject === subject).map((chapter, index) => {
    const observed = attempts.filter(row => row.chapter_id === chapter.id);
    const evidence = new Map(chapter.exercises.map(exercise => [exercise.id, exercise.evidence_id || exercise.id]));
    const latest = observed.at(-1), status = progress.chapters[chapter.id] || {};
    const recent = observed.slice(-6);
    const successfulEvidence = new Set();
    for (const row of recent) {
      const id = evidence.get(row.exercise_id) || row.exercise_id;
      if (!row.correct) successfulEvidence.delete(id);
      else if (row.independent) successfulEvidence.add(id);
    }
    const lastExercise = chapter.exercises.find(exercise => exercise.id === latest?.exercise_id);
    const prerequisites = (chapter.prerequisites || []).map(id => byId.get(id)).filter(Boolean)
      .map(({ id, title }) => ({ chapter_id: id, title }));
    const untestedPrerequisites = prerequisites.filter(item => !progress.chapters[item.chapter_id]?.attempts);
    let kind = 'discover', score = 40, difficulty = 1;
    let reason = profile.goal === 'understand'
      ? 'Lis l’essentiel, puis essaie une courte question pour repérer ce que tu sais déjà.'
      : 'Commence par une courte question pour repérer ce que tu sais déjà.';
    if (status.status === 'review') {
      kind = 'review'; score = 90;
      reason = 'La révision est arrivée : essaie une nouvelle question sans aide pour vérifier ce qui reste en mémoire.';
    } else if (latest && !latest.correct) {
      kind = 'repair'; score = 100;
      difficulty = Math.max(1, (lastExercise?.difficulty || 1) - 1);
      reason = 'Ta dernière réponse était incorrecte. Reprenons une étape plus simple avant de continuer.';
    } else if (latest?.correct && !latest.independent) {
      kind = 'consolidate'; score = 80; difficulty = lastExercise?.difficulty || 1;
      reason = 'Ta dernière réussite était accompagnée ou portait sur une question déjà corrigée. Essaie une nouvelle question au même niveau sans aide.';
    } else if (latest) {
      kind = 'consolidate'; score = status.status === 'independent' ? 15 : 65;
      const distinctSuccesses = successfulEvidence.size;
      difficulty = Math.min(3, (lastExercise?.difficulty || 1) + (distinctSuccesses >= 2 && profile.pace !== 'guided' ? 1 : 0));
      reason = distinctSuccesses >= 2 && difficulty > (lastExercise?.difficulty || 1)
        ? 'Plusieurs questions différentes ont été réussies sans aide. Essaie une difficulté un peu plus élevée.'
        : 'Poursuis avec une question différente pour consolider ta démarche.';
    } else if (untestedPrerequisites.length) {
      score = 25;
      reason = 'Une découverte est possible ; vérifie d’abord les prérequis proposés si tu en as besoin.';
    }
    if (profile.pace === 'guided' && kind !== 'review') difficulty = Math.min(difficulty, 2);
    if (profile.goal === 'exam' && kind === 'review') score += 5;
    const exercise = freshExercise(chapter, difficulty);
    return { chapter_id: chapter.id, title: chapter.title, subject: chapter.subject,
      reason, kind, difficulty, exercise_id: exercise?.id || null, prerequisites,
      estimated_minutes: 5, action: !chapter.exercises.length || (profile.goal === 'understand' && kind === 'discover') ? 'lesson' : 'practice',
      observed_attempts: observed.length, score, index };
  });
  for (const candidate of candidates.filter(item => item.kind === 'repair')) {
    const chapter = byId.get(candidate.chapter_id);
    const latest = attempts.filter(row => row.chapter_id === candidate.chapter_id).slice(-2);
    const lastExercise = chapter.exercises.find(item => item.id === latest.at(-1)?.exercise_id);
    if (latest.length !== 2 || latest.some(row => row.correct) || (lastExercise?.difficulty || 1) !== 1) continue;
    const prerequisite = candidate.prerequisites.map(item => candidates.find(other => other.chapter_id === item.chapter_id))
      .find(item => item && !['independent', 'review'].includes(progress.chapters[item.chapter_id]?.status));
    if (!prerequisite) continue;
    prerequisite.kind = 'repair'; prerequisite.score = Math.max(prerequisite.score, 110);
    prerequisite.difficulty = 1; prerequisite.action = 'practice';
    prerequisite.reason = `Plusieurs essais restent difficiles dans « ${chapter.title} ». Vérifions ce prérequis avec une courte question, sans supposer où se trouve le blocage.`;
    prerequisite.exercise_id = freshExercise(byId.get(prerequisite.chapter_id), 1)?.id || null;
  }
  const limit = Math.max(1, Math.min(4, Math.floor(profile.session_minutes / 5)));
  const recommendations = candidates.sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit).map(({ score, index, ...recommendation }) => recommendation);
  return { profile: { ...profile }, recommendations, generated_at: now.toISOString() };
}
