/* Shared lesson content and visual routing, usable offline without dependencies. */
(function (root) {
  'use strict';
  function providerName(chapter) {
    if (chapter.visual && root.GymVisuals) return 'interactive';
    if (root.GymScienceVisuals?.supports(chapter.id)) return 'science';
    if (root.GymFoundationVisuals?.supports(chapter.id)) return 'foundation';
    return null;
  }
  function provider(chapter) {
    return ({ interactive: root.GymVisuals, science: root.GymScienceVisuals,
      foundation: root.GymFoundationVisuals })[providerName(chapter)];
  }
  function createVisual(chapter, options = {}) {
    const selected = provider(chapter);
    if (!selected) return null;
    const name = providerName(chapter);
    const visual = selected.create(name === 'interactive' ? chapter.visual : chapter, { key: chapter.id, ...options });
    if (visual) {
      visual.classList.add('lesson-visual-content');
      visual.dataset.visualProvider = name;
      visual.dataset.chapter = chapter.id;
      if (name !== 'interactive') {
        const hint = document.createElement('p'); hint.className = 'visual-scroll-hint';
        hint.textContent = 'Sur petit écran, fais glisser le schéma horizontalement pour tout voir.';
        visual.insertBefore(hint, visual.querySelector('.visual-canvas'));
      }
    }
    return visual;
  }
  function describeVisual(chapter, key = chapter.id) {
    return [provider(chapter)?.describe(key), root.GymSectionDiagrams?.describe(chapter)].filter(Boolean).join('\n');
  }
  function examplesFor(chapter) {
    const seen = new Set();
    return [chapter.worked_example, ...(chapter.lesson || []).map(part => part.example)].filter(example => {
      if (!example) return false;
      const signature = JSON.stringify([example.question, example.steps, example.answer]);
      if (seen.has(signature)) return false;
      seen.add(signature); return true;
    });
  }
  root.GymLessonSupport = { providerName, createVisual, describeVisual, examplesFor };
})(globalThis);
