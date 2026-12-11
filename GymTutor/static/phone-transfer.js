/* Transfert vers le brouillon qui a ouvert le dialogue, sans lancer l’analyse. */
(() => {
  'use strict';
  let active = null;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function action(text, className, handler) {
    const element = node('button', className, text);
    element.type = 'button'; element.addEventListener('click', handler);
    return element;
  }
  async function request(url, options = {}) {
    const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json' } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || 'GymTutor ne répond pas. Vérifie que le serveur est ouvert.');
      error.status = response.status; throw error;
    }
    return data;
  }

  function open({ onPhoto, onComputer }) {
    if (active) { active.focus(); return; }
    const previousFocus = document.activeElement;
    const dialog = node('dialog', 'phone-transfer-dialog');
    active = dialog;
    const title = node('h2', '', 'Ajouter une photo'); title.id = 'phone-transfer-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const header = node('div', 'dialog-header');
    const close = action('×', 'icon-button', () => dialog.close());
    close.setAttribute('aria-label', 'Fermer'); header.append(title, close);
    const intro = node('p', 'photo-source-intro', 'Choisis une photo sur ton téléphone ou sur cet ordinateur.');
    const sources = node('div', 'photo-source-options');
    const phone = node('section', 'photo-source-card photo-source-phone');
    const phoneTitle = node('h3', '', 'Depuis mon téléphone'); phoneTitle.id = 'photo-source-phone-title';
    phone.setAttribute('aria-labelledby', phoneTitle.id);
    phone.append(phoneTitle, node('p', 'photo-source-description', 'Scanne ce QR code avec ton téléphone, connecté au même Wi-Fi que cet ordinateur.'));
    const content = node('div', 'phone-transfer-content');
    const status = node('p', 'phone-transfer-status', 'Préparation du lien…');
    status.setAttribute('role', 'status');
    const expiry = node('p', 'phone-transfer-expiry');
    const errorBox = node('p', 'error-message'); errorBox.hidden = true; errorBox.setAttribute('role', 'alert');
    const retry = action('Créer un nouveau lien', 'secondary-button', () => { void start(); }); retry.hidden = true;
    phone.append(content, status, expiry, errorBox, retry);
    const separator = node('span', 'photo-source-separator', 'ou'); separator.setAttribute('aria-hidden', 'true');
    const computer = node('section', 'photo-source-card photo-source-computer');
    const computerTitle = node('h3', '', 'Depuis cet ordinateur'); computerTitle.id = 'photo-source-computer-title';
    computer.setAttribute('aria-labelledby', computerTitle.id);
    const chooseFile = action('Choisir un fichier', 'primary-button', () => {
      finish(); dialog.close(); onComputer();
    });
    computer.append(computerTitle, node('p', 'photo-source-description', 'Sélectionne une photo déjà enregistrée sur cet ordinateur.'), chooseFile, node('p', 'photo-source-formats', 'JPEG, PNG ou WebP · moins de 6 Mo'));
    sources.append(phone, separator, computer);
    const footer = node('p', 'phone-transfer-note', 'La photo sera ajoutée à ton brouillon. Tu pourras la vérifier avant de l’envoyer.');
    dialog.append(header, intro, sources, footer);
    document.body.append(dialog); dialog.showModal();
    let closed = false, session = null, pollTimer, clockTimer, generation = 0;

    const forget = id => {
      if (id) void fetch('/api/phone-transfer/' + encodeURIComponent(id), { method: 'DELETE', keepalive: true }).catch(() => {});
    };
    const stopTimers = () => { clearTimeout(pollTimer); clearInterval(clockTimer); };
    const leave = () => dialog.close();
    function finish() {
      if (closed) return;
      closed = true; generation++; stopTimers(); forget(session?.id); session = null;
      window.removeEventListener('pagehide', leave); window.removeEventListener('popstate', leave); window.removeEventListener('hashchange', leave);
    }
    dialog.addEventListener('close', () => {
      finish();
      if (active === dialog) active = null;
      dialog.remove();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    }, { once: true });
    window.addEventListener('pagehide', leave);
    window.addEventListener('popstate', leave); window.addEventListener('hashchange', leave);
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });

    function fail(message) {
      stopTimers(); forget(session?.id); session = null;
      content.replaceChildren(); expiry.textContent = ''; status.textContent = '';
      errorBox.textContent = message; errorBox.hidden = false; retry.hidden = false;
    }
    function showLink(link) {
      const qr = globalThis.qrcode(0, 'M'); qr.addData(link.url); qr.make();
      const image = node('img', 'phone-transfer-qr');
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qr.createSvgTag({ cellSize: 6, margin: 24, scalable: true }));
      image.alt = 'QR code à scanner avec ton téléphone'; image.width = image.height = 260;
      const manual = node('details', 'phone-transfer-help');
      manual.append(node('summary', '', 'Ouvrir le lien autrement'));
      const input = node('input', 'phone-transfer-link'); input.type = 'text'; input.readOnly = true; input.value = link.url;
      input.setAttribute('aria-label', 'Lien de transfert temporaire'); input.addEventListener('click', () => input.select());
      const copy = action('Copier le lien', 'text-button', async () => {
        try { await navigator.clipboard.writeText(input.value); copy.textContent = 'Lien copié'; }
        catch { input.focus(); input.select(); copy.textContent = 'Sélectionné : Ctrl+C pour copier'; }
      });
      manual.append(input, copy);
      const tip = node('p', '', 'Si la page ne s’ouvre pas, vérifie le Wi-Fi. Si Windows le demande, autorise Node.js sur les réseaux privés.');
      manual.append(tip);
      return { image, manual };
    }
    async function start() {
      const current = ++generation;
      stopTimers(); forget(session?.id); session = null;
      content.replaceChildren(); errorBox.hidden = retry.hidden = true;
      expiry.textContent = ''; status.textContent = 'Préparation du lien…';
      try {
        const created = await request('/api/phone-transfer', { method: 'POST', body: '{}' });
        if (closed || current !== generation) { forget(created.id); return; }
        session = created;
        if (!created.links?.length) throw new Error('Aucun réseau disponible. Connecte cet ordinateur au Wi-Fi, puis réessaie.');
        const display = node('div', 'phone-transfer-display');
        function chooseLink(link) {
          const { image, manual } = showLink(link); display.replaceChildren(image, manual);
        }
        chooseLink(created.links[0]);
        if (created.links.length > 1) {
          const label = node('label', 'form-label', 'Réseau de l’ordinateur'); label.htmlFor = 'phone-transfer-network';
          const select = node('select', 'phone-transfer-network'); select.id = label.htmlFor;
          created.links.forEach((link, index) => {
            const option = node('option', '', link.label); option.value = String(index); select.append(option);
          });
          select.addEventListener('change', () => chooseLink(created.links[Number(select.value)]));
          content.append(label, select);
        }
        content.append(display);
        status.textContent = 'En attente de ta photo…';
        function tick() {
          const remaining = Math.max(0, Math.ceil((created.expiresAt - Date.now()) / 1000));
          expiry.textContent = `Lien valable encore ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
          if (!remaining) fail('Ce lien a expiré. Crée un nouveau lien pour envoyer ta photo.');
        }
        tick(); if (!session) return;
        clockTimer = setInterval(tick, 1000);
        async function poll() {
          if (closed || current !== generation || !session) return;
          try {
            const data = await request('/api/phone-transfer/' + encodeURIComponent(created.id));
            if (closed || current !== generation || !session) return;
            if (data.status === 'received' && data.image) {
              onPhoto({ image: data.image, fileName: data.fileName || 'Photo du téléphone' });
              dialog.close(); return;
            }
            status.textContent = 'En attente de ta photo…'; errorBox.hidden = true;
          } catch (error) {
            if (closed || current !== generation || !session) return;
            if ([404, 410].includes(error.status)) { fail('Ce lien n’est plus disponible. Crée un nouveau lien.'); return; }
            status.textContent = 'Reconnexion à GymTutor…';
            errorBox.textContent = error.message; errorBox.hidden = false;
          }
          if (!closed && current === generation && session) pollTimer = setTimeout(poll, 1200);
        }
        void poll();
      } catch (error) {
        if (!closed && current === generation) fail(error.message);
      }
    }
    void start();
  }
  globalThis.GymPhoneTransfer = { open };
})();
