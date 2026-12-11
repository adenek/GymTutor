(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let token = location.hash.slice(1);
  // Le secret reste en mémoire : ni historique, ni stockage du navigateur.
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* Aucun stockage supplémentaire si l’historique est indisponible. */ }
  let prepared = null, selection = 0, reading = false, sending = false, finished = false, unusable = false;
  const controls = [$('take-photo'), $('choose-photo'), $('camera'), $('gallery')];
  function render() {
    controls.forEach(control => { control.disabled = reading || sending || finished || unusable; });
    $('send-photo').disabled = reading || sending || !prepared || unusable;
    $('send-photo').hidden = !prepared || finished;
    $('send-photo').textContent = sending ? 'Envoi en cours…' : 'Envoyer à l’ordinateur';
    $('pick-actions').hidden = finished || unusable;
    $('preview').hidden = !prepared || finished;
    $('empty-photo').hidden = Boolean(prepared) || finished || unusable;
    $('success').hidden = !finished;
    $('take-photo').textContent = prepared ? 'Reprendre une photo' : 'Prendre une photo';
    $('choose-photo').textContent = prepared ? 'Choisir une autre photo' : 'Choisir dans la galerie';
  }
  function error(message) { $('error').textContent = message; $('error').hidden = false; }
  function clearError() { $('error').hidden = true; $('error').textContent = ''; }
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(token)) {
    token = ''; unusable = true;
    error('Ce lien est incomplet. Sur l’ordinateur, clique sur « Ajouter une photo » ou « Remplacer la photo », puis scanne le QR code affiché dans « Depuis mon téléphone ».');
  }
  $('take-photo').addEventListener('click', () => $('camera').click());
  $('choose-photo').addEventListener('click', () => $('gallery').click());
  async function selectPhoto(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file || sending || finished || unusable) return;
    const current = ++selection;
    reading = true; clearError(); $('status').textContent = 'Préparation de la photo…'; render();
    try {
      const photo = await globalThis.GymPhotoTools.prepare(file);
      if (current !== selection) return;
      prepared = photo;
      $('photo').src = photo.image; $('file-name').textContent = photo.fileName;
      $('status').textContent = 'Vérifie que l’énoncé est bien lisible, puis envoie la photo.';
    } catch (issue) {
      if (current !== selection) return;
      error(issue.message || 'La photo n’a pas pu être préparée. Essaie une autre photo.');
      $('status').textContent = '';
    } finally {
      if (current === selection) { reading = false; render(); }
    }
  }
  $('camera').addEventListener('change', () => { void selectPhoto($('camera')); });
  $('gallery').addEventListener('change', () => { void selectPhoto($('gallery')); });
  $('send-photo').addEventListener('click', async () => {
    if (!prepared || reading || sending || finished || unusable) return;
    sending = true; clearError(); $('status').textContent = 'Garde cette page ouverte pendant l’envoi.'; render();
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch('/upload', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + token },
        body:JSON.stringify(prepared), signal:controller.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if ([401,403,404,410].includes(response.status)) {
          unusable = true;
          throw new Error('Ce lien n’est plus disponible. Sur l’ordinateur, clique sur « Ajouter une photo » ou « Remplacer la photo », puis scanne le QR code affiché dans « Depuis mon téléphone ».');
        }
        if (response.status === 409) {
          unusable = true;
          throw new Error('Une photo a déjà été envoyée avec ce lien. Vérifie l’ordinateur ; pour en envoyer une autre, ouvre un nouveau QR code.');
        }
        throw new Error(result.error || 'L’envoi n’a pas abouti. Réessaie.');
      }
      if (result.ok !== true) throw new Error('L’envoi n’a pas été confirmé. Vérifie l’ordinateur avant de réessayer.');
      finished = true; prepared = null; token = '';
      $('photo').removeAttribute('src'); $('status').textContent = ''; $('intro').hidden = true; $('connection-help').hidden = true;
      render(); $('success').focus();
    } catch (issue) {
      error(issue instanceof TypeError || issue.name === 'AbortError'
        ? 'L’envoi a été interrompu. Vérifie que GymTutor est ouvert et que les deux appareils sont sur le même Wi-Fi, puis réessaie. Si la photo apparaît déjà sur l’ordinateur, tu peux fermer cette page.'
        : issue.message || 'L’envoi n’a pas abouti. Réessaie.');
      $('status').textContent = '';
    } finally {
      clearTimeout(timeout); sending = false; render();
    }
  });
  render();
})();
