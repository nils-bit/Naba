// Starts the app with whichever Electron is available: a local install, or
// the one already downloaded for The Stupid Browser (saves ~300 MB of disk).
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const candidates = [
  path.join(root, 'node_modules', 'electron'),
  path.join(process.env.HOME || '', 'stupid-browser', 'node_modules', 'electron'),
];
const dir = candidates.find((d) => fs.existsSync(path.join(d, 'package.json')));
if (!dir) {
  console.error('No Electron found. Run: npm install --save-dev electron');
  process.exit(1);
}
const bin = require(dir);
const child = spawn(bin, [root, ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
