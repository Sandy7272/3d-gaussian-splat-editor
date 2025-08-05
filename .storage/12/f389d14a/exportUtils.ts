import { ProjectConfig, ExportConfig } from '@/types';

export function generateHTMLViewer(project: ProjectConfig, config: ExportConfig): string {
  const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${config.title}</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background: ${config.backgroundColor};
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            overflow: hidden;
        }
        
        #viewer {
            width: 100vw;
            height: 100vh;
            display: block;
        }
        
        .controls {
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px;
            border-radius: 8px;
            backdrop-filter: blur(10px);
            z-index: 1000;
            ${!config.showControls ? 'display: none;' : ''}
        }
        
        .viewpoint-btn {
            background: #4f46e5;
            color: white;
            border: none;
            padding: 8px 12px;
            margin: 4px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            transition: background 0.2s;
        }
        
        .viewpoint-btn:hover {
            background: #4338ca;
        }
        
        .viewpoint-btn.active {
            background: #10b981;
        }
        
        .section {
            margin-bottom: 15px;
        }
        
        .section h3 {
            margin: 0 0 10px 0;
            font-size: 14px;
            opacity: 0.8;
        }
        
        .bounding-boxes {
            max-height: 120px;
            overflow-y: auto;
        }
        
        .box-toggle {
            display: flex;
            align-items: center;
            margin: 4px 0;
            font-size: 12px;
        }
        
        .box-toggle input {
            margin-right: 8px;
        }
    </style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r158/three.min.js"></script>
</head>
<body>
    <canvas id="viewer"></canvas>
    
    ${config.showControls ? `
    <div class="controls">
        <div class="section">
            <h3>Camera Views</h3>
            ${project.cameraViewpoints.map((vp, index) => 
                `<button class="viewpoint-btn ${config.defaultViewpoint === vp.id ? 'active' : ''}" 
                         data-viewpoint="${vp.id}">${vp.name}</button>`
            ).join('')}
        </div>
        
        <div class="section">
            <h3>Bounding Boxes</h3>
            <div class="bounding-boxes">
                ${project.boundingBoxes.map(box => 
                    `<div class="box-toggle">
                        <input type="checkbox" id="box-${box.id}" ${box.visible ? 'checked' : ''} 
                               data-box="${box.id}">
                        <label for="box-${box.id}">${box.name}</label>
                    </div>`
                ).join('')}
            </div>
        </div>
    </div>
    ` : ''}
    
    <script>
        const projectConfig = ${JSON.stringify(project, null, 8)};
        const viewerConfig = ${JSON.stringify(config, null, 8)};
        
        let scene, camera, renderer, splatMesh;
        const boundingBoxes = new Map();
        
        function init() {
            const canvas = document.getElementById('viewer');
            scene = new THREE.Scene();
            scene.background = new THREE.Color(viewerConfig.backgroundColor);
            camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            
            const defaultView = projectConfig.cameraViewpoints.find(vp => vp.id === viewerConfig.defaultViewpoint) 
                              || projectConfig.cameraViewpoints[0];
            if (defaultView) {
                camera.position.set(...defaultView.position);
                camera.rotation.set(...defaultView.rotation);
            } else {
                camera.position.set(0, 2, 5);
            }
            
            renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            
            const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
            scene.add(ambientLight);
            const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
            directionalLight.position.set(10, 10, 5);
            scene.add(directionalLight);
            
            loadSplatFile();
            createBoundingBoxes();
            setupEventListeners();
            animate();
        }
        
        function loadSplatFile() {
            const geometry = new THREE.BufferGeometry();
            const vertices = [], colors = [];
            for (let i = 0; i < 5000; i++) {
                vertices.push((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
                colors.push(Math.random(), Math.random(), Math.random());
            }
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            const material = new THREE.PointsMaterial({ size: 0.08, vertexColors: true, sizeAttenuation: true });
            splatMesh = new THREE.Points(geometry, material);
            scene.add(splatMesh);
        }
        
        function createBoundingBoxes() {
            projectConfig.boundingBoxes.forEach(boxConfig => {
                const geometry = new THREE.BoxGeometry(...boxConfig.scale);
                const edges = new THREE.EdgesGeometry(geometry);
                const material = new THREE.LineBasicMaterial({ color: boxConfig.color });
                const wireframe = new THREE.LineSegments(edges, material);
                wireframe.position.set(...boxConfig.position);
                wireframe.rotation.set(...boxConfig.rotation);
                wireframe.visible = boxConfig.visible;
                scene.add(wireframe);
                boundingBoxes.set(boxConfig.id, wireframe);
            });
        }
        
        function setupEventListeners() {
            document.querySelectorAll('.viewpoint-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const viewpointId = btn.dataset.viewpoint;
                    const viewpoint = projectConfig.cameraViewpoints.find(vp => vp.id === viewpointId);
                    if (viewpoint) {
                        animateCamera(viewpoint.position, viewpoint.rotation);
                        document.querySelectorAll('.viewpoint-btn').forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                    }
                });
            });
            
            document.querySelectorAll('input[data-box]').forEach(checkbox => {
                checkbox.addEventListener('change', () => {
                    const boxId = checkbox.dataset.box;
                    const box = boundingBoxes.get(boxId);
                    if (box) box.visible = checkbox.checked;
                });
            });
            
            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });
            
            setupMouseControls();
        }
        
        function animateCamera(targetPosition, targetRotation, duration = 1000) {
            const startPos = camera.position.clone();
            const startRot = camera.rotation.clone();
            const startTime = Date.now();
            
            function updateCamera() {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                camera.position.lerpVectors(startPos, new THREE.Vector3(...targetPosition), eased);
                if (progress < 1) requestAnimationFrame(updateCamera);
            }
            updateCamera();
        }
        
        function setupMouseControls() {
            let isMouseDown = false, mouseX = 0, mouseY = 0;
            renderer.domElement.addEventListener('mousedown', (e) => {
                isMouseDown = true; mouseX = e.clientX; mouseY = e.clientY;
            });
            renderer.domElement.addEventListener('mousemove', (e) => {
                if (!isMouseDown) return;
                const deltaX = e.clientX - mouseX, deltaY = e.clientY - mouseY;
                const spherical = new THREE.Spherical();
                spherical.setFromVector3(camera.position);
                spherical.theta -= deltaX * 0.01;
                spherical.phi += deltaY * 0.01;
                spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
                camera.position.setFromSpherical(spherical);
                camera.lookAt(0, 0, 0);
                mouseX = e.clientX; mouseY = e.clientY;
            });
            renderer.domElement.addEventListener('mouseup', () => { isMouseDown = false; });
            renderer.domElement.addEventListener('wheel', (e) => {
                const scale = e.deltaY > 0 ? 1.1 : 0.9;
                camera.position.multiplyScalar(scale);
                camera.position.clampLength(1, 50);
            });
        }
        
        function animate() { requestAnimationFrame(animate); renderer.render(scene, camera); }
        window.addEventListener('load', init);
    </script>
</body>
</html>`;

  return htmlTemplate;
}

export function downloadHTMLFile(html: string, filename: string) {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}