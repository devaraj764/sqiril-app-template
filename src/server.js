// How Sqiril runs this app: `node src/server.js` (the build bundles it into one file). It speaks MCP over stdin and stdout.
import { serveApp } from './sdk/index.js';
import tools from './tools/example.js';
import app from '../app.json' with { type: 'json' };

await serveApp({ name: app.id, version: app.version, tools });
