// Makes a clone of this template your own app: node scripts/init.mjs <id> "<Name>" <github-owner>/<repo>
//   node scripts/init.mjs invoices "Invoices" you/sqiril-invoices
// It sets the id, name and homepage in app.json and the name in package.json, and tells you what to do next. Run it once, then delete this file if you like.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [id, name, repo] = process.argv.slice(2);
if (!id || !name || !repo) { console.error('Usage: node scripts/init.mjs <id> "<Name>" <github-owner>/<repo>\n  e.g. node scripts/init.mjs invoices "Invoices" you/sqiril-invoices'); process.exit(1); }
if (!/^[a-z][a-z0-9-]{1,30}$/.test(id)) { console.error('The id is 2 to 31 characters: lowercase letters, digits and dashes, starting with a letter.'); process.exit(1); }
if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { console.error('Give the repo as owner/name, for example you/sqiril-invoices.'); process.exit(1); }
if (!name.trim() || name.length > 40) { console.error('The name is 1 to 40 characters.'); process.exit(1); }

const edit = (file, fn) => { const p = path.join(ROOT, file), j = JSON.parse(fs.readFileSync(p, 'utf8')); fn(j); fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n'); };
edit('app.json', (a) => { a.id = id; a.name = name.trim(); a.homepage = `https://github.com/${repo}`; });
edit('package.json', (p) => { p.name = `sqiril-${id}`; });
fs.writeFileSync(path.join(ROOT, 'README.md'), `# ${name.trim()}\n\nAn app for [Sqiril Copilot](https://github.com/devaraj764/SqirilCopilot).\n\n- \`npm install\`, then \`npm run check\` builds it and runs the tests.\n- \`npm run build\` writes \`dist/\` (the app folder) and \`release/\` (the zip and its apps-list entry).\n- To try it: in Sqiril, Apps, Install from a folder, choose \`dist/\`.\n- To publish: push a tag like \`v0.1.0\` (it must match \`version\` in app.json). The release workflow builds it, attaches the zip and sends it to the Sqiril apps list.\n`);
console.log(`Done: ${name.trim()} (${id}) at https://github.com/${repo}\nNext:\n  1. Replace icon.svg, and write the description and "about" in app.json.\n  2. Change the tools in src/tools/example.js and list them in app.json (npm run build checks the two agree).\n  3. npm install && npm run check\n  4. Try it from Sqiril: Apps, Install from a folder, choose dist/`);
