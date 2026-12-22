// The screen's own script. It runs in the sandboxed frame and can only ask this app's own tools (through Sqiril's window) for things.
// It never reads or writes a file itself: a change goes through a tool, so the same rules (allowed folders, undo) apply to what you do here.
import { connect } from '../src/sdk/screen.js';

const note = document.getElementById('note'), list = document.getElementById('files');
// (the screen is bundled as one classic script, so top-level await is not available: it all runs inside one async function)
(async () => {
  try {
    const sqiril = await connect();
    // When this screen opens a file, tell the window (so its address and a reload follow it); when it goes back to the list, tell it null:
    //   sqiril.setFile('/full/path/to/file.txt');   sqiril.setFile(null);
    // If the window was opened with a file, it is in sqiril.file ({ path, name }).
    const files = await sqiril.callJson('text_files', {});
    note.textContent = files.length ? `${files.length} text file${files.length === 1 ? '' : 's'} in the folders you allowed:` : 'No .txt or .md files in the folders you allowed.';
    for (const f of files) {
      const li = document.createElement('li'); li.dataset.testid = `myapp-file-${list.children.length}`; // steady ids: <app>-<thing>-<number>
      li.textContent = f.name;
      const small = document.createElement('small'); small.textContent = f.size_text; li.append(small);
      list.append(li);
    }
  } catch (e) {
    note.textContent = String(e?.message || e);
  }
})();
