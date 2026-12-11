/* Préparation locale des photos, partagée entre l’ordinateur et le téléphone. */
(() => {
  'use strict';
  const MAX_FILE = 40 * 1024 * 1024;
  const MAX_IMAGE = 6 * 1024 * 1024;
  const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence']);

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), image = new Image();
      const release = () => URL.revokeObjectURL(url);
      image.onload = () => { release(); resolve(image); };
      image.onerror = () => {
        release();
        reject(new Error('Cette photo ne peut pas être lue. Essaie une photo JPEG ou PNG. Pour une photo HEIC, exporte-la en JPEG depuis ton téléphone.'));
      };
      image.src = url;
    });
  }
  function encode(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('La photo n’a pas pu être préparée. Essaie une autre photo.')), 'image/jpeg', quality);
    });
  }
  function readDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('La photo ne peut pas être lue.'));
      reader.onerror = reader.onabort = () => reject(new Error('La lecture de la photo a été interrompue. Réessaie.'));
      reader.readAsDataURL(blob);
    });
  }
  async function prepare(file) {
    if (!file || !file.size) throw new Error('Choisis une photo non vide.');
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || 'photo.jpg');
    if (!IMAGE_TYPES.has(type) && !(type === '' && /\.(?:jpe?g|png|webp|heic|heif)$/i.test(name))) {
      throw new Error('Choisis une photo JPEG, PNG, WebP ou HEIC.');
    }
    if (file.size > MAX_FILE) throw new Error('Cette photo est trop volumineuse. Choisis une photo de moins de 40 Mo.');
    const image = await loadImage(file);
    const width = image.naturalWidth, height = image.naturalHeight;
    if (!width || !height || width * height > 100000000) throw new Error('Cette photo est trop grande. Choisis une version plus petite.');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Ce navigateur ne peut pas préparer la photo. Essaie un autre navigateur.');
    let dimension = 2400, blob;
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const ratio = Math.min(1, dimension / Math.max(width, height));
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        blob = await encode(canvas, attempt === 0 ? 0.88 : 0.8);
        if (blob.size && blob.size < MAX_IMAGE) break;
        dimension = Math.floor(dimension * 0.75);
      }
      if (!blob?.size || blob.size >= MAX_IMAGE) throw new Error('La photo reste trop volumineuse. Essaie de cadrer uniquement l’exercice.');
      const imageUrl = await readDataUrl(blob);
      const fileName = (name.split(/[\\/]/).at(-1).replace(/\.[^.]*$/, '').slice(0, 160) || 'photo') + '.jpg';
      return { image: imageUrl, fileName };
    } finally {
      canvas.width = canvas.height = 0;
    }
  }
  globalThis.GymPhotoTools = Object.freeze({ prepare });
})();
