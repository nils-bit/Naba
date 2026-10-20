const { app, BrowserWindow, ipcMain, nativeTheme } = require('electron');
const path = require('path');

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 640,
    minHeight: 420,
    frame: false,
    title: 'Rewind',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#d4d0c8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  const query = {};
  if (process.env.RETRO_ERA) query.era = process.env.RETRO_ERA;
  if (process.env.RETRO_URL) query.url = process.env.RETRO_URL;
  win.loadFile(path.join(__dirname, 'index.html'), { query });
  // Headless check: RETRO_SNAPSHOT=/path.png captures the window and quits.
  if (process.env.RETRO_SNAPSHOT) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const img = await win.webContents.capturePage();
      require('fs').writeFileSync(process.env.RETRO_SNAPSHOT, img.toPNG());
      app.quit();
    }, Number(process.env.RETRO_SNAPSHOT_DELAY || 4000)));
  }
  const sendState = () => win && !win.isDestroyed() && win.webContents.send('window-state', { maximized: win.isMaximized() });
  win.on('maximize', sendState);
  win.on('unmaximize', sendState);
  win.on('closed', () => { win = null; });
}

ipcMain.on('window', (_e, action) => {
  if (!win) return;
  if (action === 'minimize') win.minimize();
  else if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});

ipcMain.on('set-theme', (_e, dark) => { nativeTheme.themeSource = dark ? 'dark' : 'light'; });

// Open target=_blank links as new tabs in the renderer instead of OS windows.
app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() !== 'webview') return;
  contents.setWindowOpenHandler(({ url }) => {
    if (win) win.webContents.send('open-in-tab', url);
    return { action: 'deny' };
  });
});

app.whenReady().then(() => {
  const icon = path.join(__dirname, '..', 'build', 'icon.png');
  if (process.platform === 'darwin' && app.dock && require('fs').existsSync(icon)) app.dock.setIcon(icon);
  createWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (!win) createWindow(); });
