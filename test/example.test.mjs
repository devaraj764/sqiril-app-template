// Tests for the example tools. Copy this shape for your own: set the allowed folder, call a tool's run(), check the answer and the file.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'app-template-')));
const outside = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'app-template-out-')));
process.env.SQIRIL_APP_FOLDERS = dir;
after(() => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(outside, { recursive: true, force: true }); });

const { default: tools } = await import('../src/tools/example.js');
const run = (name, args = {}) => tools.find((t) => t.name === name).run(args);
const note = path.join(dir, 'note.md');
fs.writeFileSync(note, 'one two three\nfour');
fs.writeFileSync(path.join(outside, 'secret.txt'), 'not yours');

test('lists the text files in the allowed folder, and counts words', () => {
  assert.deepEqual(JSON.parse(run('text_files')).map((f) => f.name), ['note.md']);
  assert.equal(run('text_stats', { path: note }), 'note.md: 4 words, 2 lines, 18 characters');
});

test('a file outside the allowed folders is refused, by every tool', () => {
  for (const name of ['text_stats', 'text_replace']) assert.throws(() => run(name, { path: path.join(outside, 'secret.txt'), find: 'a', replace: 'b' }), /allowed|outside/i);
  assert.throws(() => run('text_stats', { path: path.join(dir, 'note.docx') }), /text|file/i, 'and a kind it does not open');
});

test('a replacement changes the file in place, can be undone, and the file is exactly as it was', () => {
  const before = fs.readFileSync(note);
  assert.match(run('text_replace', { path: note, find: 'two', replace: '2' }), /Changed note\.md/);
  assert.equal(fs.readFileSync(note, 'utf8'), 'one 2 three\nfour');
  const [c] = JSON.parse(run('text_changes'));
  assert.equal(c.label, 'replace text');
  assert.match(run('text_undo', { path: note, change: c.change }), /Undone: note\.md/);
  assert.deepEqual(fs.readFileSync(note), before);
  assert.equal(run('text_changes'), 'No changes are waiting.');
});

test('text that is missing or found twice is not replaced', () => {
  fs.writeFileSync(note, 'a b a');
  assert.throws(() => run('text_replace', { path: note, find: 'zzz', replace: 'y' }), /not in the file/);
  assert.throws(() => run('text_replace', { path: note, find: 'a', replace: 'y' }), /2 times/);
  assert.equal(fs.readFileSync(note, 'utf8'), 'a b a');
});

test('undo refuses when you edited the file after the change, and keep makes a change final', () => {
  fs.writeFileSync(note, 'x y z'); run('text_replace', { path: note, find: 'y', replace: 'Y' });
  const [c] = JSON.parse(run('text_changes'));
  fs.writeFileSync(note, 'my own edit');
  assert.throws(() => run('text_undo', { path: note, change: c.change }), /changed after that change/);
  assert.equal(fs.readFileSync(note, 'utf8'), 'my own edit', 'nothing was lost');
  assert.equal(run('text_keep', { path: note, change: c.change }), 'Kept.');
  assert.equal(run('text_changes'), 'No changes are waiting.');
});
