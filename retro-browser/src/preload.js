const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('retro', {
  window: (action) => ipcRenderer.send('window', action),
  setTheme: (dark) => ipcRenderer.send('set-theme', dark),
  onWindowState: (cb) => ipcRenderer.on('window-state', (_e, s) => cb(s)),
  onOpenInTab: (cb) => ipcRenderer.on('open-in-tab', (_e, url) => cb(url)),
  platform: process.platform,
});
