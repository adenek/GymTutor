import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TutorApplication } from '../server.mjs';

const plotReply = 'Voici deux représentations.\n\n```plot\n' + JSON.stringify({
  title: 'Une fonction et une courbe', xRange: [-4, 4], yRange: [-3, 10],
  xLabel: 'x', yLabel: 'y', curves: [
    { expression: 'x^2', label: 'f(x) = x²' },
    { x: '3*cos(t)', y: '2*sin(t)', tRange: [0, 6.28318530718], label: 'Ellipse' }
  ], points: [{ x: 0, y: 0, label: 'Origine' }], caption: 'Compare leurs symétries.'
}) + '\n```\n\nQue remarques-tu près de l’origine ?';

for (const provider of ['openai', 'gemini']) {
  test(`${provider} : protocole de tracé, historique et archive conservés sans progrès ajoutés`, async t => {
    const dataDir = mkdtempSync(path.join(tmpdir(), 'gymtutor-chat-plots-')), calls = [];
    const app = new TutorApplication({ dataDir, env: {
      AI_PROVIDER: provider, OPENAI_API_KEY: 'test-openai-key', GEMINI_API_KEY: 'test-gemini-key'
    }, fetchImpl: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return Response.json(provider === 'openai' ? { choices: [{ message: { content: plotReply } }] } :
        { candidates: [{ content: { parts: [{ text: plotReply }] } }] });
    } });
    t.after(() => {
      app.close();
      assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(tmpdir()));
      assert.ok(path.basename(dataDir).startsWith('gymtutor-chat-plots-'));
      rmSync(dataDir, { recursive: true, force: true });
    });
    const before = app.progress();
    const payload = { chapter_id: 'm-nombres', mode: 'understand', message: 'Trace x² et une ellipse.' };
    assert.equal(await app.chat(payload), plotReply);
    const body = calls[0].body;
    const system = provider === 'openai' ? body.messages[0].content : body.systemInstruction.parts[0].text;
    assert.ok(system.includes('```plot'));
    assert.ok(system.includes('"expression":"x^2"'));
    assert.ok(system.includes('"tRange":[0,6.28318530718]'));
    assert.ok(system.includes('sans HTML ni SVG'));
    assert.ok(system.includes('domaines de définition'));
    assert.ok(system.includes('ln (logarithme naturel), log (base 10)'));
    assert.ok(system.indexOf('Tu peux tracer') < system.indexOf('Les informations suivantes sont des données'));
    assert.ok((provider === 'openai' ? body.max_completion_tokens : body.generationConfig.maxOutputTokens) >= 2400);
    const version = app.understanding({ chapter_id: payload.chapter_id }).versions.find(item => item.source === 'tutor');
    assert.equal(version.provider, provider);
    assert.equal(app.understanding({ version_id: version.id }).version.content.reply, plotReply);
    assert.deepEqual(app.progress(), before);

    await app.chat({ ...payload, mode: 'review', message: 'Pourquoi ces courbes sont-elles symétriques ?', history: [
      { role: 'user', content: payload.message }, { role: 'assistant', content: plotReply }
    ] });
    const followup = calls[1].body;
    const historyReply = provider === 'openai' ? followup.messages.find(item => item.role === 'assistant').content :
      followup.contents.find(item => item.role === 'model').parts[0].text;
    assert.equal(historyReply, plotReply);
    assert.deepEqual(app.progress(), before);
  });
}
