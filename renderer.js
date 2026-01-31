(function () {
  const uploadZone = document.getElementById('upload-zone');
  const uploadZoneContent = document.getElementById('upload-zone-content');
  const uploadPreview = document.getElementById('upload-preview');
  const previewImg = document.getElementById('preview-img');
  const fileInput = document.getElementById('file-input');
  const btnUpload = document.getElementById('btn-upload');
  const btnAnalyze = document.getElementById('btn-analyze');
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const btn2d = document.getElementById('btn-2d');
  const btn3d = document.getElementById('btn-3d');
  const browseFiles = document.getElementById('browse-files');
  const view3dContainer = document.getElementById('view-3d-container');
  const btnHelp = document.getElementById('btn-help');
  const lungButtons = document.getElementById('lung-buttons');
  const btnLeftLung = document.getElementById('btn-left-lung');
  const btnRightLung = document.getElementById('btn-right-lung');
  const overlayLeft = document.getElementById('overlay-left');
  const overlayRight = document.getElementById('overlay-right');
  const zoom3dButtons = document.getElementById('zoom-3d-buttons');
  const zoomSlider = document.getElementById('zoom-slider');

  let currentFile = null;
  let currentView = '2d';
  let threeDWindow = null;
  let stlBase64 = null; // Store STL data globally

  async function open3DWindow() {
    // Close any existing 3D window
    if (threeDWindow && !threeDWindow.closed) {
      threeDWindow.close();
    }

    // Get STL data if not already loaded
    if (!stlBase64) {
      try {
        if (typeof window.electronAPI?.readStlAsset !== 'function') {
          throw new Error('electronAPI.readStlAsset not available');
        }
        
        console.log('Requesting STL data from Electron...');
        stlBase64 = await window.electronAPI.readStlAsset();
        
        if (!stlBase64) {
          console.error('No STL data received from Electron');
          alert('3D model file not found. Please make sure the STL file is in the correct location.');
          return;
        }
        
        console.log('STL data received, size:', stlBase64.length, 'characters');
        
      } catch (err) {
        console.error('Error getting STL data:', err);
        alert('Failed to load 3D model: ' + err.message);
        return;
      }
    }

    // Create a simple HTML page that will receive STL data via postMessage
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>3D Respiratory Model</title>
    <style>
        body { 
            margin: 0; 
            padding: 0; 
            overflow: hidden; 
            background: #1a1f2e;
            font-family: Arial, sans-serif;
        }
        #loading {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: white;
            font-size: 18px;
            text-align: center;
            z-index: 100;
            background: rgba(0,0,0,0.8);
            padding: 20px;
            border-radius: 10px;
            border: 1px solid #475569;
        }
        canvas {
            display: block;
            background: #1a1f2e;
        }
        #status {
            position: absolute;
            top: 10px;
            left: 10px;
            color: white;
            font-size: 12px;
            background: rgba(0,0,0,0.5);
            padding: 5px;
            border-radius: 3px;
        }
        #controls {
            position: absolute;
            top: 20px;
            right: 20px;
            display: flex;
            gap: 10px;
            z-index: 100;
        }
        button {
            padding: 8px 16px;
            background: rgba(30, 41, 59, 0.9);
            color: white;
            border: 1px solid #475569;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        }
        button:hover {
            background: #475569;
        }
        #instructions {
            position: absolute;
            bottom: 20px;
            left: 20px;
            color: white;
            font-size: 12px;
            background: rgba(0,0,0,0.5);
            padding: 10px;
            border-radius: 5px;
            max-width: 250px;
        }
        .instruction {
            margin: 5px 0;
        }
    </style>
</head>
<body>
    <div id="loading">Initializing 3D viewer...</div>
    <div id="status">Starting...</div>
    <div id="controls">
        <button id="reset">Reset View</button>
        <button id="close">Close</button>
    </div>
    <div id="instructions">
        <div class="instruction">• Left-click + drag: Rotate</div>
        <div class="instruction">• Right-click + drag: Pan</div>
        <div class="instruction">• Mouse wheel: Zoom</div>
    </div>
    
    <script>
        // Three.js variables
        let scene, camera, renderer, controls;
        let stlData = null;
        
        // Listen for STL data from parent window
        window.addEventListener('message', function(event) {
            if (event.data.type === 'STL_DATA') {
                console.log('Received STL data from parent');
                stlData = event.data.data;
                if (scene && camera && controls) {
                    loadModel();
                }
            }
        });
        
        async function init() {
            try {
                document.getElementById('status').textContent = 'Checking for Three.js...';
                
                // Get Three.js from parent window
                if (!window.opener || !window.opener.THREE) {
                    throw new Error('Three.js not available from parent window');
                }
                
                const THREE = window.opener.THREE;
                const STLLoader = window.opener.STLLoader;
                const OrbitControls = window.opener.OrbitControls;
                
                if (!THREE || !STLLoader || !OrbitControls) {
                    throw new Error('Required Three.js components not found');
                }
                
                document.getElementById('status').textContent = 'Creating scene...';
                
                // Create scene
                scene = new THREE.Scene();
                scene.background = new THREE.Color(0x0f172a);
                
                // Create camera with wider view
                camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 10000);
                camera.position.set(50, 30, 50);
                
                // Create renderer
                renderer = new THREE.WebGLRenderer({ antialias: true });
                renderer.setSize(window.innerWidth, window.innerHeight);
                renderer.setPixelRatio(window.devicePixelRatio);
                document.body.appendChild(renderer.domElement);
                
                // Add lighting
                const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
                scene.add(ambientLight);
                
                const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
                directionalLight.position.set(10, 20, 15);
                scene.add(directionalLight);
                
                const light2 = new THREE.DirectionalLight(0xffffff, 0.4);
                light2.position.set(-10, -10, -10);
                scene.add(light2);
                
                // Setup controls with better zoom limits
                controls = new OrbitControls(camera, renderer.domElement);
                controls.enableDamping = true;
                controls.dampingFactor = 0.05;
                controls.minDistance = 1;
                controls.maxDistance = 500;
                
                // Add a grid for reference
                const gridHelper = new THREE.GridHelper(100, 20, 0x444444, 0x222222);
                scene.add(gridHelper);
                
                // Ask parent for STL data
                window.opener.postMessage({ type: 'REQUEST_STL_DATA' }, '*');
                
                // Hide loading text after a short delay (model will load async)
                setTimeout(() => {
                    if (document.getElementById('loading').style.display !== 'none') {
                        document.getElementById('status').textContent = 'Waiting for model data...';
                    }
                }, 2000);
                
                // Start animation
                animate();
                
                // Handle window resize
                window.addEventListener('resize', function() {
                    camera.aspect = window.innerWidth / window.innerHeight;
                    camera.updateProjectionMatrix();
                    renderer.setSize(window.innerWidth, window.innerHeight);
                });
                
                console.log('3D viewer initialized, waiting for model data...');
                
            } catch (error) {
                console.error('Initialization error:', error);
                document.getElementById('loading').innerHTML = 
                    '<div style="color: #ff6b6b;">Failed to initialize 3D viewer</div>' +
                    '<div style="font-size: 12px; margin-top: 10px;">' + error.message + '</div>' +
                    '<button onclick="location.reload()" style="margin-top: 15px; padding: 8px 16px; background: #475569; border: none; color: white; border-radius: 4px; cursor: pointer;">Retry</button>';
            }
        }
        
        async function loadModel() {
            if (!stlData) {
                console.log('No STL data available, creating demo model');
                createDemoModel();
                return;
            }
            
            try {
                document.getElementById('status').textContent = 'Loading 3D model...';
                
                const THREE = window.opener.THREE;
                const STLLoader = window.opener.STLLoader;
                
                // Convert base64 to array buffer
                const binary = atob(stlData);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) {
                    bytes[i] = binary.charCodeAt(i);
                }
                const arrayBuffer = bytes.buffer;
                
                // Load STL
                const loader = new STLLoader();
                const geometry = loader.parse(arrayBuffer);
                
                // Create material with better contrast
                const material = new THREE.MeshPhongMaterial({
                    color: 0x00aaff,
                    specular: 0x111111,
                    shininess: 50,
                    wireframe: true,
                    transparent: true,
                    opacity: 0.9
                });
                
                const mesh = new THREE.Mesh(geometry, material);
                
                // Center the model
                geometry.computeBoundingBox();
                const box = geometry.boundingBox;
                const center = new THREE.Vector3();
                box.getCenter(center);
                mesh.position.sub(center);
                
                scene.add(mesh);
                
                // Calculate model size and position camera
                const size = new THREE.Vector3();
                box.getSize(size);
                const maxDim = Math.max(size.x, size.y, size.z);
                
                // Position camera to see entire model
                const fov = camera.fov * (Math.PI / 180);
                const distance = Math.abs(maxDim / Math.tan(fov / 2)) * 1.2;
                
                camera.position.set(distance, distance * 0.3, distance);
                camera.lookAt(0, 0, 0);
                
                // Update control limits
                controls.minDistance = maxDim * 0.1;
                controls.maxDistance = maxDim * 5;
                controls.update();
                
                // Hide loading text
                document.getElementById('loading').style.display = 'none';
                document.getElementById('status').textContent = 'STL model loaded';
                
                console.log('Model loaded successfully. Size:', size, 'Camera distance:', distance);
                
            } catch (error) {
                console.error('Failed to load STL:', error);
                document.getElementById('status').textContent = 'Error loading STL, using demo';
                createDemoModel();
            }
        }
        
        function createDemoModel() {
            const THREE = window.opener.THREE;
            
            // Create demo model
            const geometry = new THREE.SphereGeometry(3, 32, 16, 0, Math.PI * 2, 0, Math.PI);
            const material = new THREE.MeshPhongMaterial({
                color: 0x00aaff,
                wireframe: true,
                transparent: true,
                opacity: 0.9
            });
            
            const leftLung = new THREE.Mesh(geometry, material);
            leftLung.position.x = -4;
            leftLung.scale.set(1, 1.5, 0.8);
            
            const rightLung = new THREE.Mesh(geometry, material);
            rightLung.position.x = 4;
            rightLung.scale.set(1, 1.5, 0.8);
            
            const trachea = new THREE.CylinderGeometry(1, 0.8, 8, 16);
            const tracheaMesh = new THREE.Mesh(trachea, material);
            tracheaMesh.position.y = 4;
            
            scene.add(leftLung);
            scene.add(rightLung);
            scene.add(tracheaMesh);
            
            // Hide loading text
            document.getElementById('loading').style.display = 'none';
            document.getElementById('status').textContent = 'Demo model loaded';
            
            console.log('Demo model created');
        }
        
        function animate() {
            requestAnimationFrame(animate);
            if (controls) {
                controls.update();
            }
            if (renderer && scene && camera) {
                renderer.render(scene, camera);
            }
        }
        
        // Control buttons
        document.getElementById('reset').addEventListener('click', function() {
            if (controls) {
                controls.reset();
                camera.position.set(50, 30, 50);
                camera.lookAt(0, 0, 0);
                controls.update();
            }
        });
        
        document.getElementById('close').addEventListener('click', function() {
            // Notify parent window that we're closing
            if (window.opener) {
                try {
                    window.opener.postMessage({ type: '3D_WINDOW_CLOSED' }, '*');
                } catch (e) {
                    console.log('Could not notify parent window');
                }
            }
            window.close();
        });
        
        // Start initialization
        window.addEventListener('DOMContentLoaded', init);
    </script>
</body>
</html>`;

    // Create blob and open window
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    threeDWindow = window.open(url, '3D_Viewer', 
      'width=1000,height=700,resizable=yes,scrollbars=no');
    
    if (!threeDWindow) {
      alert('Please allow popups to view the 3D model');
      URL.revokeObjectURL(url);
      return;
    }
    
    // Set up message listener to send STL data when popup requests it
    const messageHandler = function(event) {
      if (event.data.type === 'REQUEST_STL_DATA' && stlBase64) {
        // Send STL data to popup window
        threeDWindow.postMessage({
          type: 'STL_DATA',
          data: stlBase64
        }, '*');
      }
      
      // Handle 3D window close notification
      if (event.data.type === '3D_WINDOW_CLOSED') {
        threeDWindow = null;
        // If we're still in 3D view mode, switch back to 2D
        if (currentView === '3d') {
          setTimeout(() => {
            showView('2d');
          }, 100);
        }
      }
    };
    
    window.addEventListener('message', messageHandler);
    
    // Clean up listener when window closes
    threeDWindow.addEventListener('beforeunload', function() {
      window.removeEventListener('message', messageHandler);
      // Also notify parent that window is closing
      try {
        window.opener.postMessage({ type: '3D_WINDOW_CLOSED' }, '*');
      } catch (e) {
        // Parent window might already be closed
      }
    });
    
    // Monitor when the 3D window closes (fallback)
    const checkWindowClosed = setInterval(() => {
      if (threeDWindow && threeDWindow.closed) {
        clearInterval(checkWindowClosed);
        threeDWindow = null;
        window.removeEventListener('message', messageHandler);
        
        // If we're still in 3D view mode, switch back to 2D
        if (currentView === '3d') {
          setTimeout(() => {
            showView('2d');
          }, 100);
        }
      }
    }, 500);
    
    // Focus and clean up
    threeDWindow.focus();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function setImage(filePath, dataUrl) {
    currentFile = { path: filePath, dataUrl };
    previewImg.src = dataUrl;
    uploadZoneContent.hidden = true;
    uploadPreview.hidden = false;
    uploadZone.classList.add('has-image');
    btnAnalyze.disabled = false;
    btnReset.disabled = false;
    btnExport.disabled = false;
    lungButtons.hidden = false;
    overlayLeft.classList.remove('visible');
    overlayRight.classList.remove('visible');
    btnLeftLung.classList.remove('active');
    btnRightLung.classList.remove('active');
    showView(currentView);
  }

  function clearImage() {
    currentFile = null;
    previewImg.removeAttribute('src');
    uploadZoneContent.hidden = false;
    uploadPreview.hidden = true;
    uploadZone.classList.remove('has-image');
    btnAnalyze.disabled = true;
    btnReset.disabled = true;
    btnExport.disabled = true;
    lungButtons.hidden = true;
    overlayLeft.classList.remove('visible');
    overlayRight.classList.remove('visible');
    btnLeftLung.classList.remove('active');
    btnRightLung.classList.remove('active');
    showView(currentView);
  }

  function showView(view) {
    currentView = view;
    btn2d.classList.toggle('btn-viz-active', view === '2d');
    btn3d.classList.toggle('btn-viz-active', view === '3d');
    zoom3dButtons.hidden = true;
    
    if (view === '2d') {
      // Close 3D window if open
      if (threeDWindow && !threeDWindow.closed) {
        threeDWindow.close();
        threeDWindow = null;
      }
      
      // Reset the view3dContainer to empty
      view3dContainer.innerHTML = '';
      view3dContainer.hidden = true;
      
      // Show the appropriate content
      if (currentFile) {
        uploadPreview.hidden = false;
        uploadZoneContent.hidden = true;
      } else {
        uploadPreview.hidden = true;
        uploadZoneContent.hidden = false;
      }
    } else {
      // Hide 2D content
      uploadPreview.hidden = true;
      uploadZoneContent.hidden = true;
      view3dContainer.hidden = false;
      
      // Show immediate feedback
      view3dContainer.innerHTML = `
        <div style="
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: white;
          text-align: center;
          padding: 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 8px;
        ">
          <svg style="width: 64px; height: 64px; margin-bottom: 16px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path>
          </svg>
          <h3 style="margin-bottom: 8px; font-size: 1.2rem;">Opening 3D Viewer...</h3>
          <p style="margin-bottom: 16px; opacity: 0.9;">A new window will open with the 3D model</p>
          <div style="
            width: 50px;
            height: 50px;
            border: 3px solid rgba(255,255,255,0.3);
            border-top-color: white;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          "></div>
          <style>
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          </style>
        </div>
      `;
      
      // Open 3D window immediately
      setTimeout(() => {
        open3DWindow();
      }, 100);
    }
  }

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setImage(file.path || file.name, reader.result);
    reader.readAsDataURL(file);
  }

  btnUpload.addEventListener('click', async () => {
    if (typeof window.electronAPI?.openFileDialog !== 'function') return;
    const result = await window.electronAPI.openFileDialog();
    if (!result || !result.dataUrl) return;
    setImage(result.filePath, result.dataUrl);
  });

  browseFiles.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (file) handleFile(file);
    fileInput.value = '';
  });

  uploadZone.addEventListener('click', (e) => {
    if (e.target === uploadZone || e.target.closest('.upload-zone-content')) fileInput.click();
  });

  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.add('drag-over');
  });

  uploadZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');
  });

  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  btnAnalyze.addEventListener('click', () => {
    if (!currentFile) return;
    console.log('Analyze clicked – ready for ML integration', currentFile);
  });

  btnReset.addEventListener('click', () => {
    clearImage();
  });

  btnExport.addEventListener('click', async () => {
    if (typeof window.electronAPI?.exportReport !== 'function') return;
    const path = await window.electronAPI.exportReport();
    if (path) console.log('Export report – ready for PDF generation', path);
  });

  btn2d.addEventListener('click', () => {
    // Close 3D window if open
    if (threeDWindow && !threeDWindow.closed) {
      threeDWindow.close();
      threeDWindow = null;
    }
    showView('2d');
  });

  btn3d.addEventListener('click', () => showView('3d'));

  btnLeftLung.addEventListener('click', () => {
    overlayLeft.classList.toggle('visible');
    btnLeftLung.classList.toggle('active');
  });

  btnRightLung.addEventListener('click', () => {
    overlayRight.classList.toggle('visible');
    btnRightLung.classList.toggle('active');
  });

  btnHelp.addEventListener('click', () => {
    alert('3D Viewer Help:\n\n• A new window will open with the 3D model\n• Drag to rotate the model\n• Scroll to zoom in/out\n• Right-click and drag to pan\n• Click "Reset View" to return to start\n• Close the window when done\n\nTip: Click "2D View" or close the 3D window to return to X-ray view.');
  });

  window.addEventListener('beforeunload', () => {
    if (threeDWindow && !threeDWindow.closed) {
      threeDWindow.close();
    }
  });
})();