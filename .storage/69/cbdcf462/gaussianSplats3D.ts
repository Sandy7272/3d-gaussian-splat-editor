// Enhanced GaussianSplats3D integration with PlayCanvas SuperSplat support
import * as THREE from 'three';
import { PlayCanvasSplatViewer } from './playcanvasSplat';

export class GaussianSplatsViewer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: any;
  private splatMesh: THREE.Object3D | null = null;
  private splatLoader = new UniversalSplatLoader();
  private boundingBoxes: Map<string, THREE.BoxHelper> = new Map();
  
  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    
    this.camera = new THREE.PerspectiveCamera(
      75,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 2, 5);
    
    this.renderer = new THREE.WebGLRenderer({ 
      canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Add basic lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    this.scene.add(directionalLight);
    
    // Add grid helper
    const gridHelper = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
    this.scene.add(gridHelper);
    
    // Add axes helper
    const axesHelper = new THREE.AxesHelper(2);
    this.scene.add(axesHelper);
    
    this.setupControls();
    this.animate();
  }
  
  private setupControls() {
    // Basic orbit controls simulation - in real implementation, use OrbitControls
    let isMouseDown = false;
    let mouseX = 0;
    let mouseY = 0;
    let cameraAngleX = 0;
    let cameraAngleY = 0;
    
    this.renderer.domElement.addEventListener('mousedown', (event) => {
      isMouseDown = true;
      mouseX = event.clientX;
      mouseY = event.clientY;
    });
    
    this.renderer.domElement.addEventListener('mousemove', (event) => {
      if (!isMouseDown) return;
      
      const deltaX = event.clientX - mouseX;
      const deltaY = event.clientY - mouseY;
      
      cameraAngleY += deltaX * 0.01;
      cameraAngleX += deltaY * 0.01;
      cameraAngleX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraAngleX));
      
      const distance = this.camera.position.length();
      this.camera.position.set(
        distance * Math.sin(cameraAngleY) * Math.cos(cameraAngleX),
        distance * Math.sin(cameraAngleX),
        distance * Math.cos(cameraAngleY) * Math.cos(cameraAngleX)
      );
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
    try {
      // Use the universal loader for both PLY and SPLAT files
      const splatObject = await this.splatLoader.load(url, filename);
      
      if (this.splatMesh) {
        this.scene.remove(this.splatMesh);
      }
      
      this.splatMesh = splatObject;
      this.scene.add(this.splatMesh);
      
      // Center the camera on the loaded object
      const box = new THREE.Box3().setFromObject(this.splatMesh);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      
      // Position camera to view the entire object
      const maxDim = Math.max(size.x, size.y, size.z);
      const distance = maxDim * 2;
      this.camera.position.set(center.x, center.y + distance * 0.5, center.z + distance);
      this.camera.lookAt(center);
      
    } catch (error) {
      throw error;
    }
  }
  
  private createDemoPointCloud(): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const colors = [];
    
    // Create a demo point cloud
    for (let i = 0; i < 10000; i++) {
      vertices.push(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
      
      colors.push(
        Math.random(),
        Math.random(),
        Math.random()
      );
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    const material = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      sizeAttenuation: true
    });
    
    return new THREE.Points(geometry, material);
  }
  
  setCameraPosition(position: [number, number, number], rotation: [number, number, number]) {
    this.camera.position.set(...position);
    this.camera.rotation.set(...rotation);
  }
  
  getCameraPosition(): { position: [number, number, number], rotation: [number, number, number] } {
    return {
      position: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      rotation: [this.camera.rotation.x, this.camera.rotation.y, this.camera.rotation.z]
    };
  }
  
  addBoundingBox(id: string, position: [number, number, number], scale: [number, number, number], color: string) {
    const geometry = new THREE.BoxGeometry(...scale);
    const edges = new THREE.EdgesGeometry(geometry);
    const material = new THREE.LineBasicMaterial({ color });
    const wireframe = new THREE.LineSegments(edges, material);
    wireframe.position.set(...position);
    
    this.scene.add(wireframe);
    this.boundingBoxes.set(id, wireframe as any);
  }
  
  updateBoundingBox(id: string, position: [number, number, number], scale: [number, number, number], rotation: [number, number, number]) {
    const box = this.boundingBoxes.get(id);
    if (box) {
      box.position.set(...position);
      box.scale.set(...scale);
      box.rotation.set(...rotation);
    }
  }
  
  removeBoundingBox(id: string) {
    const box = this.boundingBoxes.get(id);
    if (box) {
      this.scene.remove(box);
      this.boundingBoxes.delete(id);
    }
  }
  
  private animate = () => {
    requestAnimationFrame(this.animate);
    this.renderer.render(this.scene, this.camera);
  };
  
  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
  
  dispose() {
    this.renderer.dispose();
    this.scene.clear();
  }
}