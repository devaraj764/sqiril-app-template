// Example tools: change these into your app's. Each tool is { name, description, inputSchema, readOnly, run(args) -> text }.
// `app.json` lists the same tools (name, a plain sentence, and whether it changes files): the install screen shows that list, and `npm run build` checks the two agree.
//
// The rules the shared code (src/sdk) keeps for you:
//   - a path is used only if it is inside a folder the person allowed (input() and resolveInside() check, with links resolved first);
//   - a file is changed only through changes.saveFile(), which replaces it in one step and keeps the old version, so the change can be undone or kept;
//   - a tool that changes files is marked readOnly: false, so Sqiril asks the person before the Copilot calls it.
import fs from 'node:fs';
import path from 'node:path';
import { allowed, changes, input, kb, resolveInside } from '../sdk/index.js';

const TEXT = /\.(txt|md)$/i;
const SKIP = new Set(['node_modules', '.git', 'Sqiril undo', 'Deleted by Sqiril']);
const LIST_MAX = 200, DEPTH = 4;
const prop = { type: 'string', description: 'The full path of the .txt or .md file.' };

function walk(dir, depth, out) {
  if (depth > DEPTH || out.length > 5000) return;
  let entries; try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth + 1, out);
    else if (TEXT.test(e.name)) { try { out.push({ path: p, size: fs.statSync(p).size, mtimeMs: fs.statSync(p).mtimeMs }); } catch { /* gone */ } }
  }
}

const read = (p) => { const f = input(p, TEXT, 'text (.txt or .md) file'); return { f, text: fs.readFileSync(f, 'utf8') }; };

export default [
  {
    name: 'text_files', readOnly: true,
    description: 'List the .txt and .md files in the folders the person allowed for this app, newest first (up to 200), as JSON.',
    inputSchema: { type: 'object', properties: {} },
    run() {
      const all = []; for (const r of allowed()) walk(r, 0, all);
      all.sort((a, b) => b.mtimeMs - a.mtimeMs);
      return JSON.stringify(all.slice(0, LIST_MAX).map((f) => ({ ...f, name: path.basename(f.path), size_text: kb(f.size) })));
    },
  },
  {
    name: 'text_stats', readOnly: true,
    description: 'Count the words, lines and characters of a .txt or .md file.',
    inputSchema: { type: 'object', properties: { path: prop }, required: ['path'] },
    run({ path: p }) {
      const { f, text } = read(p);
      const words = (text.match(/\S+/g) || []).length;
      return `${path.basename(f)}: ${words} words, ${text.split('\n').length} lines, ${text.length} characters`;
    },
  },
  {
    name: 'text_replace', readOnly: false,
    description: 'Replace one piece of text in a .txt or .md file with another. The text to find must appear exactly once. The file is changed in place and the old version is kept, so the person can undo it.',
    inputSchema: { type: 'object', properties: { path: prop, find: { type: 'string', description: 'The text to find. It must appear exactly once.' }, replace: { type: 'string', description: 'The text to put there.' } }, required: ['path', 'find', 'replace'] },
    run({ path: p, find, replace }) {
      const { f, text } = read(p);
      if (typeof find !== 'string' || !find) throw new Error('Say which text to find.');
      const n = text.split(find).length - 1;
      if (n === 0) throw new Error('That text is not in the file.');
      if (n > 1) throw new Error(`That text appears ${n} times; give a longer piece so it is found once.`);
      const r = changes.saveFile(f, Buffer.from(text.replace(find, () => String(replace)), 'utf8'), { label: 'replace text' });
      return `Changed ${path.basename(f)}. This is change ${r.turn}: text_undo puts the file back as it was.`;
    },
  },
  {
    name: 'text_changes', readOnly: true,
    description: "List the Copilot's changes to text files in the allowed folders that the person has not kept or undone, newest first.",
    inputSchema: { type: 'object', properties: {} },
    run() {
      const out = [];
      for (const r of allowed()) for (const t of changes.turns(r)) if (t.source === 'copilot' && !t.kept) out.push({ change: t.id, at: t.at, label: t.label, files: t.files.map((x) => x.path) });
      return out.length ? JSON.stringify(out) : 'No changes are waiting.';
    },
  },
  {
    name: 'text_undo', readOnly: false,
    description: 'Undo one change (an id from text_changes): the file goes back as it was. It refuses if the file was edited after that change, unless force is true.',
    inputSchema: { type: 'object', properties: { path: prop, change: { type: 'string', description: 'The id of the change.' }, force: { type: 'boolean' } }, required: ['path', 'change'] },
    run({ path: p, change, force }) { const r = changes.undo(resolveInside(p), String(change), { force: force === true }); return `Undone: ${r.restored.map((x) => path.basename(x)).join(', ')}.`; },
  },
  {
    name: 'text_keep', readOnly: false,
    description: 'Keep one change for good (an id from text_changes). The old version is deleted, so it can no longer be undone.',
    inputSchema: { type: 'object', properties: { path: prop, change: { type: 'string', description: 'The id of the change.' } }, required: ['path', 'change'] },
    run({ path: p, change }) { changes.keep(resolveInside(p), String(change)); return 'Kept.'; },
  },
];
