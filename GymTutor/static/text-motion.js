/* Progressive text entrances. Reading content stays visible without motion support. */
(function (root) {
  'use strict';
  const selector = '.hero-copy h1, .hero-description, .chapter-heading h1, main > h1, .section-top h2, .lesson-part-heading, .lesson-practice-callout h2';
  const duration = 620;
  const entries = new Map(), animations = new Set(), activeTargets = new Set();
  let currentView, observer, preference, skipView = false;

  function stop() {
    observer?.disconnect();
    observer = null;
    animations.forEach(animation => animation.cancel());
    animations.clear();
    activeTargets.forEach(target => { target.dataset.textMotion = 'complete'; });
    activeTargets.clear();
  }
  function splitWords(target) {
    const doc = target.ownerDocument, view = doc.defaultView;
    const walker = doc.createTreeWalker(target, view.NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    const words = [];
    textNodes.forEach(node => {
      if (!node.textContent.trim()) return;
      const fragment = doc.createDocumentFragment();
      node.textContent.split(/(\s+)/u).forEach(part => {
        if (!part || /^\s+$/u.test(part)) fragment.append(doc.createTextNode(part));
        else {
          const word = doc.createElement('span'); word.className = 'text-motion-word'; word.textContent = part;
          words.push(word); fragment.append(word);
        }
      });
      node.replaceWith(fragment);
    });
    return words;
  }
  function reveal(target, entry, view) {
    if (!target.isConnected || skipView || preference.matches || target.dataset.textMotion) return;
    const subtitle = target.matches('.hero-description');
    const interval = subtitle ? 18 : 42, lead = subtitle ? 120 : target.matches('h1') ? 65 : 0;
    if (entry.startedAt === null) entry.startedAt = view.performance.now();
    const elapsed = view.performance.now() - entry.startedAt;
    if (entry.complete) { target.dataset.textMotion = 'complete'; return; }
    const words = splitWords(target);
    if (!words.length) return;
    const total = lead + Math.min((words.length - 1) * interval, 340) + duration;
    if (elapsed >= total) { entry.complete = true; target.dataset.textMotion = 'complete'; return; }
    target.dataset.textMotion = 'running'; activeTargets.add(target);
    let remaining = words.length;
    words.forEach((word, index) => {
      const animation = word.animate([
        { opacity:0, transform:`translateY(.25em) rotate(${subtitle ? 2 : 6}deg)` },
        { opacity:1, transform:'translateY(0) rotate(0deg)' },
      ], {
        duration, delay:lead + Math.min(index * interval, 340),
        easing:'cubic-bezier(.16,1,.3,1)', fill:'both',
      });
      // Rebuilt UI resumes the same entrance after asynchronous plan updates.
      animation.currentTime = elapsed;
      animations.add(animation);
      animation.onfinish = () => {
        animation.cancel(); animations.delete(animation);
        if (--remaining === 0) {
          entry.complete = true; target.dataset.textMotion = 'complete'; activeTargets.delete(target);
        }
      };
    });
  }
  function refresh(container, viewKey) {
    stop();
    const view = container.ownerDocument.defaultView;
    if (typeof view.Element.prototype.animate !== 'function' || typeof view.matchMedia !== 'function') return;
    if (!preference) {
      preference = view.matchMedia('(prefers-reduced-motion: reduce)');
      preference.addEventListener?.('change', event => {
        if (event.matches) { skipView = true; entries.forEach(entry => { entry.complete = true; }); stop(); }
      });
    }
    if (currentView !== viewKey) { currentView = viewKey; entries.clear(); skipView = preference.matches; }
    if (preference.matches) skipView = true;
    if (skipView) return;
    const occurrences = new Map(), pending = new Map();
    if (typeof view.IntersectionObserver === 'function') {
      observer = new view.IntersectionObserver(changes => {
        changes.forEach(change => {
          if (!change.isIntersecting) return;
          const entry = pending.get(change.target);
          if (entry) reveal(change.target, entry, view);
          observer?.unobserve(change.target);
        });
      }, { rootMargin:'0px 0px 24px 0px', threshold:0 });
    }
    container.querySelectorAll(selector).forEach(target => {
      if (target.closest('[contenteditable], [aria-hidden="true"]') || target.querySelector('.human-formula, .katex, input, textarea, select')) return;
      const text = `${target.tagName}:${target.textContent}`, count = occurrences.get(text) || 0;
      occurrences.set(text, count + 1);
      const key = `${text}:${count}`;
      if (!entries.has(key)) entries.set(key, { startedAt:null, complete:false });
      const entry = entries.get(key);
      if (entry.complete) { target.dataset.textMotion = 'complete'; return; }
      const rect = target.getBoundingClientRect();
      if (entry.startedAt !== null || !observer || (rect.top < view.innerHeight + 24 && rect.bottom > 0)) reveal(target, entry, view);
      else { pending.set(target, entry); observer.observe(target); }
    });
  }
  root.GymTextMotion = { refresh };
})(globalThis);
