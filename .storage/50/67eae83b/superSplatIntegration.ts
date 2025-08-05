// SuperSplat integration for enhanced Gaussian Splat rendering
import * as THREE from 'three';

// SuperSplat-inspired shader for better Gaussian splat rendering
export const gaussianSplatVertexShader = `
attribute vec3 position;
attribute vec4 color;
attribute vec3 scale;
attribute vec4 rotation;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec2 viewport;

varying vec4 vColor;
varying vec2 vUv;

// Quaternion to rotation matrix conversion
mat3 quaternionToMatrix(vec4 q) {
    float x = q.x, y = q.y, z = q.z, w = q.w;
    float x2 = x + x, y2 = y + y, z2 = z + z;
    float xx = x * x2, xy = x * y2, xz = x * z2;
    float yy = y * y2, yz = y * z2, zz = z * z2;
    float wx = w * x2, wy = w * y2, wz = w * z2;
    
    return mat3(
        1.0 - (yy + zz), xy - wz, xz + wy,
        xy + wz, 1.0 - (xx + zz), yz - wx,
        xz - wy, yz + wx, 1.0 - (xx + yy)
    );
}

void main() {
    vColor = color;
    
    // Apply rotation and scale
    mat3 rotMatrix = quaternionToMatrix(rotation);
    vec3 scaledPosition = position * scale;
    vec3 rotatedPosition = rotMatrix * scaledPosition;
    
    vec4 mvPosition = modelViewMatrix * vec4(rotatedPosition, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Calculate splat size based on distance and scale
    float distance = length(mvPosition.xyz);
    float splatSize = max(scale.x, max(scale.y, scale.z)) * 100.0 / distance;
    gl_PointSize = clamp(splatSize, 1.0, 100.0);
    
    // UV coordinates for the splat
    vUv = (gl_Position.xy / gl_Position.w) * 0.5 + 0.5;
}
`;

export const gaussianSplatFragmentShader = `
precision highp float;

varying vec4 vColor;
varying vec2 vUv;

void main() {
    // Create a circular splat with gaussian falloff
    vec2 center = gl_PointCoord - vec2(0.5);
    float distance = length(center);
    
    // Gaussian falloff
    float alpha = exp(-distance * distance * 8.0);
    alpha *= vColor.a;
    
    // Discard pixels outside the splat
    if (alpha < 0.01) discard;
    
    gl_FragColor = vec4(vColor.rgb, alpha);
}
`;

// Enhanced Gaussian Splat material
export class GaussianSplatMaterial extends THREE.ShaderMaterial {
  constructor() {
    super({
      vertexShader: gaussianSplatVertexShader,
      fragmentShader: gaussianSplatFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      uniforms: {
        viewport: { value: new THREE.Vector2() }
      }
    });
  }
  
  updateViewport(width: number, height: number) {
    this.uniforms.viewport.value.set(width, height);
  }
}

// SuperSplat-inspired renderer
export class SuperSplatRenderer {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private material: GaussianSplatMaterial;
  
  constructor(scene: THREE.Scene, camera: THREE.Camera, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.material = new GaussianSplatMaterial();
  }
  
  createSplatMesh(splatData: {
    positions: Float32Array;
    colors: Float32Array;
    scales: Float32Array;
    rotations: Float32Array;
    count: number;
  }): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    
    // Set up attributes for the splat renderer
    geometry.setAttribute('position', new THREE.BufferAttribute(splatData.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(splatData.colors, 4));
    geometry.setAttribute('scale', new THREE.BufferAttribute(splatData.scales, 3));
    geometry.setAttribute('rotation', new THREE.BufferAttribute(splatData.rotations, 4));
    
    const points = new THREE.Points(geometry, this.material);
    points.frustumCulled = false; // Disable frustum culling for better performance
    
    return points;
  }
  
  updateViewport(width: number, height: number) {
    this.material.updateViewport(width, height);
  }
  
  // Advanced rendering techniques from SuperSplat
  enableAdvancedFeatures() {
    // Enable sorting for better transparency
    this.renderer.sortObjects = true;
    
    // Enable logarithmic depth buffer for better precision
    this.renderer.capabilities.logarithmicDepthBuffer = true;
    
    // Set up proper blending for gaussian splats
    this.renderer.state.setBlending(
      THREE.CustomBlending,
      THREE.OneFactor,
      THREE.OneMinusSrcAlphaFactor,
      THREE.AddEquation,
      THREE.OneFactor,
      THREE.OneMinusSrcAlphaFactor,
      THREE.AddEquation
    );
  }
}

// Performance optimization utilities
export class SplatPerformanceManager {
  private lodLevels: Map<string, THREE.Object3D[]> = new Map();
  
  // Level of Detail (LOD) system for large splat files
  createLOD(splatData: any, levels: number = 3): THREE.LOD {
    const lod = new THREE.LOD();
    
    for (let i = 0; i < levels; i++) {
      const sampleRate = Math.pow(2, i);
      const sampledData = this.sampleSplatData(splatData, sampleRate);
      
      const renderer = new SuperSplatRenderer(new THREE.Scene(), new THREE.Camera(), new THREE.WebGLRenderer());
      const mesh = renderer.createSplatMesh(sampledData);
      
      // Distance thresholds for LOD switching
      const distance = i === 0 ? 0 : Math.pow(10, i);
      lod.addLevel(mesh, distance);
    }
    
    return lod;
  }
  
  private sampleSplatData(data: any, sampleRate: number) {
    const sampledCount = Math.floor(data.count / sampleRate);
    
    return {
      positions: new Float32Array(data.positions.buffer, 0, sampledCount * 3),
      colors: new Float32Array(data.colors.buffer, 0, sampledCount * 4),
      scales: new Float32Array(data.scales.buffer, 0, sampledCount * 3),
      rotations: new Float32Array(data.rotations.buffer, 0, sampledCount * 4),
      count: sampledCount
    };
  }
  
  // Frustum culling optimization
  enableFrustumCulling(camera: THREE.Camera, objects: THREE.Object3D[]) {
    const frustum = new THREE.Frustum();
    const cameraMatrix = new THREE.Matrix4();
    
    return () => {
      cameraMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(cameraMatrix);
      
      objects.forEach(obj => {
        obj.visible = frustum.intersectsObject(obj);
      });
    };
  }
}