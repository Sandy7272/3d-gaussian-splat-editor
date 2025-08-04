// PlayCanvas SuperSplat integration for enhanced Gaussian splat rendering
import * as THREE from 'three';

// Copy core SuperSplat functionalities for our viewer
export class PlayCanvasSplatViewer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private splatMesh: THREE.Object3D | null = null;
  
  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    
    this.camera = new THREE.PerspectiveCamera(
      75,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      1000
    );
    
    this.renderer = new THREE.WebGLRenderer({ 
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
    
    // Enable advanced renderer features
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    
    this.setupControls();
    this.setupLighting();
    this.animate();
  }
  
  private setupLighting() {
    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);
    
    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);
  }
  
  private setupControls() {
    let isMouseDown = false;
    let mouseX = 0;
    let mouseY = 0;
    
    this.renderer.domElement.addEventListener('mousedown', (event) => {
      isMouseDown = true;
      mouseX = event.clientX;
      mouseY = event.clientY;
    });
    
    this.renderer.domElement.addEventListener('mousemove', (event) => {
      if (!isMouseDown) return;
      
      const deltaX = event.clientX - mouseX;
      const deltaY = event.clientY - mouseY;
      
      // Rotate camera around the scene
      const spherical = new THREE.Spherical();
      spherical.setFromVector3(this.camera.position);
      spherical.theta -= deltaX * 0.01;
      spherical.phi += deltaY * 0.01;
      spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
      
      this.camera.position.setFromSpherical(spherical);
      this.camera.lookAt(0, 0, 0);
      
      mouseX = event.clientX;
      mouseY = event.clientY;
    });
    
    this.renderer.domElement.addEventListener('mouseup', () => {
      isMouseDown = false;
    });
    
    this.renderer.domElement.addEventListener('wheel', (event) => {
      const scale = event.deltaY > 0 ? 1.1 : 0.9;
      this.camera.position.multiplyScalar(scale);
      this.camera.position.clampLength(1, 100);
    });
  }
  
  async loadSplatFile(url: string, filename: string): Promise<void> {
    const fileType = this.detectFileType(filename);
    
    if (this.splatMesh) {
      this.scene.remove(this.splatMesh);
    }
    
    switch (fileType) {
      case 'ply':
        this.splatMesh = await this.loadPLYFile(url);
        break;
      case 'splat':
        this.splatMesh = await this.loadSplatFile2(url);
        break;
      default:
        throw new Error(`Unsupported file format: ${filename}`);
    }
    
    this.scene.add(this.splatMesh);
    this.centerCameraOnObject(this.splatMesh);
  }
  
  private detectFileType(filename: string): 'ply' | 'splat' | 'unknown' {
    const extension = filename.toLowerCase().split('.').pop();
    switch (extension) {
      case 'ply': return 'ply';
      case 'splat': return 'splat';
      default: return 'unknown';
    }
  }
  
  private async loadPLYFile(url: string): Promise<THREE.Points> {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const geometry = this.parsePLY(arrayBuffer);
    
    const material = new THREE.PointsMaterial({
      size: 0.02,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    
    return new THREE.Points(geometry, material);
  }
  
  private async loadSplatFile2(url: string): Promise<THREE.Points> {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const splatData = this.parseSplat(arrayBuffer);
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(splatData.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(splatData.colors, 4));
    
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        attribute vec4 color;
        varying vec4 vColor;
        
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = 3.0 * (300.0 / -mvPosition.z);
        }
      `,
      fragmentShader: `
        varying vec4 vColor;
        
        void main() {
          vec2 center = gl_PointCoord - vec2(0.5);
          float dist = length(center);
          float alpha = exp(-dist * dist * 8.0);
          gl_FragColor = vec4(vColor.rgb, vColor.a * alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    
    return new THREE.Points(geometry, material);
  }
  
  private parsePLY(arrayBuffer: ArrayBuffer): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const textDecoder = new TextDecoder();
    const text = textDecoder.decode(arrayBuffer);
    const lines = text.split('\n');
    
    let isHeader = true;
    let vertexCount = 0;
    let currentVertexIndex = 0;
    let hasColors = false;
    
    const vertices: number[] = [];
    const colors: number[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line === 'end_header') {
        isHeader = false;
        continue;
      }
      
      if (isHeader) {
        if (line.startsWith('element vertex')) {
          vertexCount = parseInt(line.split(' ')[2]);
        }
        if (line.includes('property') && line.includes('red')) {
          hasColors = true;
        }
        continue;
      }
      
      if (currentVertexIndex >= vertexCount) break;
      
      const parts = line.split(/\s+/);
      if (parts.length < 3) continue;
      
      // Parse vertex position
      vertices.push(
        parseFloat(parts[0]),
        parseFloat(parts[1]),
        parseFloat(parts[2])
      );
      
      // Parse colors if available
      if (hasColors && parts.length >= 6) {
        colors.push(
          parseInt(parts[3]) / 255,
          parseInt(parts[4]) / 255,
          parseInt(parts[5]) / 255,
          1.0
        );
      } else {
        colors.push(1.0, 1.0, 1.0, 1.0);
      }
      
      currentVertexIndex++;
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geometry.computeBoundingSphere();
    
    return geometry;
  }
  
  private parseSplat(arrayBuffer: ArrayBuffer): {
    positions: Float32Array;
    colors: Float32Array;
    count: number;
  } {
    // Simple splat format: position(3) + color(3) + alpha(1)
    const floatView = new Float32Array(arrayBuffer);
    const count = Math.floor(floatView.length / 7); // 7 floats per splat
    
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 4);
    
    for (let i = 0; i < count; i++) {
      const srcIndex = i * 7;
      const posIndex = i * 3;
      const colorIndex = i * 4;
      
      // Position
      positions[posIndex] = floatView[srcIndex];
      positions[posIndex + 1] = floatView[srcIndex + 1];
      positions[posIndex + 2] = floatView[srcIndex + 2];
      
      // Color + Alpha
      colors[colorIndex] = floatView[srcIndex + 3];
      colors[colorIndex + 1] = floatView[srcIndex + 4];
      colors[colorIndex + 2] = floatView[srcIndex + 5];
      colors[colorIndex + 3] = floatView[srcIndex + 6];
    }
    
    return { positions, colors, count };
  }
  
  private centerCameraOnObject(object: THREE.Object3D) {
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    
    const maxDim = Math.max(size.x, size.y, size.z);
    const distance = maxDim * 2.5;
    
    this.camera.position.set(
      center.x + distance * 0.5,
      center.y + distance * 0.3,
      center.z + distance
    );
    this.camera.lookAt(center);
  }
  
  setCameraPosition(position: [number, number, number], rotation: [number, number, number]) {
    this.camera.position.set(...position);
    this.camera.rotation.set(...rotation);
  }
  
  addBoundingBox(id: string, position: [number, number, number], scale: [number, number, number], color: string) {
    const geometry = new THREE.BoxGeometry(scale[0], scale[1], scale[2]);
    const material = new THREE.MeshBasicMaterial({ 
      color: color,
      wireframe: true,
      transparent: true,
      opacity: 0.5
    });
    
    const box = new THREE.Mesh(geometry, material);
    box.position.set(...position);
    box.name = `boundingBox_${id}`;
    
    this.scene.add(box);
  }
  
  removeBoundingBox(id: string) {
    const box = this.scene.getObjectByName(`boundingBox_${id}`);
    if (box) {
      this.scene.remove(box);
    }
  }
  
  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
  
  private animate = () => {
    requestAnimationFrame(this.animate);
    this.renderer.render(this.scene, this.camera);
  }
  
  dispose() {
    if (this.splatMesh) {
      this.scene.remove(this.splatMesh);
    }
    this.renderer.dispose();
  }
}