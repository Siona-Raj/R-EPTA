const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  exportReport: () => ipcRenderer.invoke('export-report'),
  readStlAsset: () => ipcRenderer.invoke('read-stl-asset'),
});
