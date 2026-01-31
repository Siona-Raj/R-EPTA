const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#1a1f2e',
    show: false,
  });

  mainWindow.loadFile('index.html');
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Open file dialog for X-ray upload; returns path and base64 for display
ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'bmp'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  try {
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.bmp': 'image/bmp' }[ext] || 'image/jpeg';
    const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;
    return { filePath, dataUrl };
  } catch (err) {
    console.error(err);
    return null;
  }
});

// Export report (placeholder - for future PDF/report generation)
ipcMain.handle('export-report', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'pneumonia-report.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  return result.canceled ? null : result.filePath;
});

// Read STL file for 3D view (NIH respiratory viewer)
ipcMain.handle('read-stl-asset', async () => {
  // Try multiple possible locations for the STL file
  const possiblePaths = [
    // First try the path from your Python script
    'C:/Users/siona/OneDrive/Desktop/Siona/College/Mini_Project/LoveLace/VHM_Respiratory_Viewer_0_0_NIH3D.stl',
    // Try in the same directory as main.js
    path.join(__dirname, 'VHM_Respiratory_Viewer_0_0_NIH3D.stl'),
    // Try a relative path
    path.join(__dirname, '..', 'VHM_Respiratory_Viewer_0_0_NIH3D.stl'),
    // Try the desktop
    path.join(require('os').homedir(), 'Desktop', 'VHM_Respiratory_Viewer_0_0_NIH3D.stl'),
  ];
  
  console.log('Looking for STL file in these locations:');
  possiblePaths.forEach(p => console.log('  -', p));
  
  for (const stlPath of possiblePaths) {
    try {
      console.log('Trying to read:', stlPath);
      if (fs.existsSync(stlPath)) {
        console.log('Found STL file at:', stlPath);
        const buffer = fs.readFileSync(stlPath);
        console.log('STL file size:', buffer.length, 'bytes');
        return buffer.toString('base64');
      }
    } catch (err) {
      console.log('Failed to read from', stlPath, ':', err.message);
    }
  }
  
  console.error('STL file not found in any of the expected locations');
  return null;
});