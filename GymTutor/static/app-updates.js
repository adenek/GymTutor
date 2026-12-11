/* Local controls for downloading a trusted published release. */
(() => {
  'use strict';
  let dialog, content, status, pending = false;
  const node = (tag, text, className) => {
    const element = document.createElement(tag); if (text) element.textContent = text;
    if (className) element.className = className; return element;
  };
  const action = (label, handler, primary = false) => {
    const element = node('button', label, primary ? 'primary-button' : 'secondary-button');
    element.type = 'button'; element.disabled = pending; element.addEventListener('click', handler); return element;
  };
  async function api(endpoint, payload) {
    const response = await fetch('/api/update/' + endpoint, { method: payload === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' }, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }), signal: AbortSignal.timeout(70000) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'La mise à jour est indisponible.');
    return result;
  }
  function render(message = '', error = false) {
    content.replaceChildren();
    if (status) content.append(node('p', `Version installée : ${status.version}`));
    content.append(node('p', 'La mise à jour conserve tes progrès, tes exercices, tes réglages et tes clés API. Une sauvegarde est créée avant l’installation.'));
    if (message) {
      const notice = node('p', message, error ? 'error-message' : 'update-status');
      notice.setAttribute('role', error ? 'alert' : 'status'); content.append(notice);
    }
    if (!status) return;
    if (!status.enabled) content.append(node('p', 'Pour installer une version, démarre GymTutor avec run.bat ou npm start.', 'bottom-note'));
    if (status.last_result?.status === 'rolled_back') content.append(node('p', status.last_result.message, 'error-message'));
    if (status.available) {
      content.append(node('h3', `Version ${status.available.version} disponible`));
      if (status.available.notes) content.append(node('p', status.available.notes, 'update-notes'));
      const install = action('Installer et redémarrer', installUpdate, true); install.disabled ||= !status.enabled;
      content.append(install, node('p', 'GymTutor redémarrera automatiquement. Termine ton travail en cours avant de lancer l’installation.', 'bottom-note'));
    } else if (status.source) content.append(action('Vérifier les mises à jour', checkUpdate, true));
    const settings = node('details'); settings.open = !status.source;
    settings.append(node('summary', 'Adresse des versions'));
    const label = node('label', 'Dépôt GitHub public ou catalogue HTTPS'); label.htmlFor = 'update-source-url';
    const input = node('input'); input.type = 'url'; input.id = 'update-source-url'; input.value = status.source || '';
    input.placeholder = 'https://github.com/proprietaire/GymTutor'; input.disabled = pending; input.autocomplete = 'off'; input.spellcheck = false;
    const form = node('form');
    const save = action('Enregistrer l’adresse', () => {}); save.type = 'submit';
    form.append(label, input, node('p', 'Utilise uniquement l’adresse fournie par la personne qui publie GymTutor. Le fichier téléchargé remplacera le programme.', 'bottom-note'), save);
    form.addEventListener('submit', event => { event.preventDefault(); if (!pending) run(async () => { status = await api('source', { url: input.value }); return 'Adresse enregistrée.'; }); });
    settings.append(form); content.append(settings);
  }
  async function run(task) {
    if (pending) return; pending = true; render('Connexion au serveur de versions…');
    try { const message = await task(); pending = false; render(message); }
    catch (error) { pending = false; render(error.message, true); }
  }
  function checkUpdate() {
    return run(async () => { status = await api('check', {}); return status.available ? 'Une nouvelle version est prête à être téléchargée.' : 'GymTutor est à jour.'; });
  }
  async function installUpdate() {
    if (pending || !status?.available) return;
    const version = status.available.version, bootId = status.boot_id;
    pending = true; render('Téléchargement et vérification de la version…');
    window.dispatchEvent(new CustomEvent('gymtutor:before-reload'));
    try {
      await api('install', { version });
      render('Installation en cours. GymTutor va redémarrer ; garde cette page ouverte.');
      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        try {
          const next = await api('status');
          if (next.boot_id !== bootId && !next.installing) {
            sessionStorage.setItem('gymtutor:update-notice', JSON.stringify(next.last_result || { message: 'GymTutor a redémarré. Tes progrès ont été conservés.' }));
            location.reload(); return;
          }
        } catch { /* The local server is temporarily stopped during installation. */ }
      }
      throw new Error('Le redémarrage prend plus de temps que prévu. Relance run.bat puis recharge cette page ; la sauvegarde de tes progrès est conservée.');
    } catch (error) { pending = false; render(error.message, true); }
  }
  async function open() {
    if (!dialog) {
      dialog = node('dialog', '', 'app-update-dialog');
      const header = node('div', '', 'dialog-header'); const title = node('h2', 'Mettre à jour GymTutor'); title.id = 'app-update-title';
      const close = action('×', () => dialog.close()); close.className = 'icon-button'; close.setAttribute('aria-label', 'Fermer');
      header.append(title, close); content = node('div', '', 'app-update-content');
      dialog.append(header, content); dialog.setAttribute('aria-labelledby', title.id); document.body.append(dialog);
    }
    if (!dialog.open) dialog.showModal();
    if (pending) return;
    render('Vérification de la version installée…');
    try { status = await api('status'); render(); } catch (error) { render(error.message, true); }
  }
  globalThis.GymAppUpdates = { open };
  document.getElementById('update-button')?.addEventListener('click', open);
  try {
    const notice = JSON.parse(sessionStorage.getItem('gymtutor:update-notice'));
    sessionStorage.removeItem('gymtutor:update-notice');
    if (notice?.message) setTimeout(async () => { await open(); render(notice.message, notice.status === 'rolled_back' || notice.status === 'failed'); }, 500);
  } catch { /* A missing browser notice does not affect the update. */ }
})();
