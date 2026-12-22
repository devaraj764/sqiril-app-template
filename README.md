# Sqiril app template

A starting point for an app for [Sqiril Copilot](https://github.com/devaraj764/SqirilCopilot). Clone it, change the tools, and publish. Everything an app needs is in this one repo, so an app builds and releases on its own, with nothing to link to or install from anywhere else.

## Start your own app

```bash
git clone https://github.com/devaraj764/sqiril-app-template sqiril-invoices
cd sqiril-invoices
rm -rf .git && git init -b main           # your own history
node scripts/init.mjs invoices "Invoices" you/sqiril-invoices
npm install
npm run check                             # builds dist/ and release/, runs the tests
```

Then in Sqiril: **Apps → Install from a folder →** choose `dist/`.

## What is here

| Path | What it is |
|---|---|
| `app.json` | The manifest: id, name, version, what the app is for, the tools it offers (the install screen lists them, with whether each one changes files), the folders it asks for and the screen, if it has one |
| `src/tools/example.js` | The example tools (read a text file, replace text with undo). Change these into yours |
| `src/server.js` | Starts the tools; Sqiril runs this over stdin and stdout |
| `src/sdk/` | The shared code, copied in: only the folders the person allowed, safe saving with undo, picking files, the tool server and the screen's link to the window. **Part of your app: read it, and change it if you need to** |
| `ui-src/` | An optional screen shown in Sqiril's window (a sandboxed frame with no network). Delete it, and the `screen` entry in `app.json`, for an app without one |
| `scripts/build.mjs` | Bundles the program and the screen into `dist/`, zips it into `release/` and writes the apps-list entry. It checks that `app.json` lists exactly the tools the code offers |
| `scripts/publish.mjs`, `.github/workflows/` | Checks on every push, and on a version tag: build, test, attest, publish the release and send it to the Sqiril apps list |
| `test/` | Tests for the tools, and the shared code's own tests |

## The rules an app keeps

1. **Only the allowed folders.** Every path goes through `input()` or `resolveInside()`, which accept a path only if it is inside a folder the person chose (links resolved first).
2. **Changes can be undone.** A file is changed only through `changes.saveFile()`: replaced in one step, with the old version kept, so a run of the Copilot's changes can be kept or undone.
3. **Say what changes files.** A tool that changes anything has `readOnly: false`, so Sqiril asks the person before the Copilot uses it, and `"changes": true` in `app.json` so the install screen says so.
4. **A screen only asks its own app.** It runs in a sandboxed frame and reaches its tools through `connect()`; it never reads or writes a file itself.
5. **Small.** A downloaded app is at most 5 MB zipped, 20 MB unpacked and 300 files (40 MB and 1,500 files if it has a screen).

## Making an app the Copilot can drive

The Copilot works best with an app when it does not have to guess. The Sheets, Docs, Slides and PDF apps follow these habits; copy them.

- **Tools for looking, then for changing.** A read tool that is cheap (an outline or a find), a read tool for the whole thing, and one apply tool that takes a list of small operations. Say in each description what a number means (a slide from 1, a paragraph as `doc_read` numbers it) and what comes back when something is wrong: a plain sentence, never a guess. A change that does not apply is reported in the result, not hidden.
- **Do not make the Copilot use a terminal.** If it can read, find, change and export through your tools, it has no reason to open a file with another program, and the change stays undoable.
- **Steady identifiers on the screen.** Give every control a `data-testid` named `<app>-<thing>` (`docs-bold`, `slides-slide-3`, `pdf-page-2`) and a visible label or `aria-label`, so a script or the Copilot can find it the same way every time. Controls built in code get one too, with the item's number or id in it.
- **Tell the window which file is open.** Call `sqiril.setFile(path)` when the screen opens a file and `sqiril.setFile(null)` when it goes back to the list. Sqiril puts the file in the window's address (`/open/<app>?file=…`), so a reload comes back to it. When the window opens with a file, `sqiril.file` has it.
- **One look.** The apps share colours, a font (Geist, falling back to the system one), 8-pixel corners and a visible focus ring; `ui-src/screen.css` here has the starting values.

## Publishing

Push a tag that matches `version` in `app.json` (`git tag v0.1.0 && git push --tags`). The release workflow builds and tests the app, records where the zip came from (a build attestation anyone can check), publishes the release and sends it to the Sqiril apps list. The apps list accepts it only from the repo named in `app.json`'s `homepage`, using GitHub's signed token, so there is no secret to store. Maker sign-in on the site decides which repos may publish.

## Keeping the shared code up to date

`src/sdk/` is a copy. To take a newer version, compare it with the same folder in this template and copy over what you want. Nothing is pulled in for you, so an update never changes your app by surprise.

## Licence

MIT.
