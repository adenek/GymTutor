import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const source = readFileSync(new URL('../static/vendor/qrcode/qrcode.js', import.meta.url), 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context);

// Matrices décodées indépendamment avec jsQR : adresse, port et fragment exacts.
const references = [
  ['http://192.168.1.15:54321/#0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    '2b7a35a828d4f80533ea0dc9f7964c34fd2c1c591341222b7f6f9d9f759144f2'],
  ['http://172.31.255.254:65535/#ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-0123456789',
    '8eb91bf52e4a5bb629fb7c37bf88a5b2c093e60882f8d8c3db36d576e57213d3'],
];

test('QR téléphone : liens LAN et secrets longs dans des matrices lisibles vérifiées', () => {
  for (const [url, expected] of references) {
    const qr = context.qrcode(0, 'M');
    qr.addData(url); qr.make();
    const size = qr.getModuleCount();
    const matrix = Array.from({ length: size }, (_, row) =>
      Array.from({ length: size }, (_, col) => qr.isDark(row, col) ? '1' : '0').join('')).join('\n');
    assert.equal(createHash('sha256').update(matrix).digest('hex'), expected);
    const svg = qr.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
    assert.match(svg, new RegExp(`viewBox="0 0 ${size * 6 + 48} ${size * 6 + 48}"`));
    assert.match(svg, /<rect[^>]+fill="white"/);
    assert.match(svg, /M24,24l6,0/); // Quatre modules blancs autour du code.
    assert.doesNotMatch(svg, /<(?:script|image|foreignObject)\b|(?:href|src)=/);
  }
});

test('QR téléphone : source distribuée avec sa licence, intégrité de la révision épinglée', () => {
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c');
  const license = readFileSync(new URL('../static/vendor/qrcode/LICENSE', import.meta.url), 'utf8');
  assert.match(license, /MIT License/);
  assert.match(license, /Copyright \(c\) 2009 Kazuhiko Arase/);
});
