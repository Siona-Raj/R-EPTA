# Pneumonia Detection System (Electron)

Desktop UI for the Pneumonia Detection System. Built with Electron; ready for ML inference and 3D visualization to be added later.

## Run the app

```bash
npm install
npm start
```

## Structure

- **main.js** – Electron main process; file dialog and export-report IPC.
- **preload.js** – Exposes `electronAPI.openFileDialog()` and `electronAPI.exportReport()` to the renderer.
- **index.html** – Three-column layout: left actions/visualization, center upload area, right “Understanding the Results.”
- **styles.css** – Dark theme (blue-grey, purple/blue/orange/cyan accents).
- **renderer.js** – Upload (button + drag-drop + browse), 2D/3D view toggle, Reset, and placeholder handlers for Analyze and Export.

## Where to add your logic

1. **ML model (Analyze)**  
   In `renderer.js`, the `btnAnalyze` click handler is the placeholder. Use `currentFile` (has `path` and `dataUrl`). Call your inference (e.g. via IPC to main, or a local script/API) and then update the UI with results (e.g. in the right sidebar or center area).

2. **3D view**  
   The 3D view is the `#view-3d-container` in the center. When “3D View” is selected, this div is shown and the 2D image is hidden. Mount your 3D stack here (e.g. Three.js or another WebGL viewer) and feed it the same image or derived volume when you add 3D generation.

3. **Export report**  
   `main.js` already shows a save dialog and returns the chosen path. In the renderer, when `exportReport()` resolves with a path, generate the PDF (e.g. from main via a module, or from renderer with a library that works in Electron) and write to that path.

## Notes

- Upload supports drag-drop, “Browse files,” and the “Upload X-Ray” button (opens native dialog).
- Analyze, Reset, and Export Report are enabled only after an image is loaded.
- 2D View shows the uploaded image; 3D View shows a placeholder message until you add the 3D viewer.
