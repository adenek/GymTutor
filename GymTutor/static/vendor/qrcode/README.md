# QR Code Generator

Source officielle : [kazuhikoarase/qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator).

- Fichier original : `js/dist/qrcode.js`, conservé sans modification.
- Révision : `83b7e8fe3fddd3b0368dbafd6ce56995bd25e3c8`.
- Source épinglée : https://raw.githubusercontent.com/kazuhikoarase/qrcode-generator/83b7e8fe3fddd3b0368dbafd6ce56995bd25e3c8/js/dist/qrcode.js
- Intégration : 1 décembre 2026.
- Licence MIT, fournie dans `LICENSE`.
- SHA-256 du fichier : `79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c`.

Le script expose `qrcode` dans le navigateur. GymTutor génère ses QR codes localement ; aucun lien de transfert n'est envoyé à un service externe.

Exemple :

```js
const code = qrcode(0, 'M');
code.addData(url);
code.make();
const svg = code.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
```

Les deux matrices de référence du test `tests/phone-qr.test.mjs` ont été décodées indépendamment avec [jsQR](https://github.com/cozmo/jsQR) pour vérifier que l'adresse et le fragment secret sont conservés à l'identique. Le décodeur ne fait pas partie de l'application.
