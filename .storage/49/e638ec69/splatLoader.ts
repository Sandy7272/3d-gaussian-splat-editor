// Enhanced splat file loader with PLY support and SuperSplat integration
import * as THREE from 'three';

// PLY file loader utility
export class PLYLoader {
  async load(url: string): Promise<THREE.BufferGeometry> {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      return this.parse(arrayBuffer);
    } catch (error) {
      throw new Error(`Failed to load PLY file: ${error}`);
    }
  }

  private parse(arrayBuffer: ArrayBuffer): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    const textDecoder = new TextDecoder();
    const text = textDecoder.decode(arrayBuffer);
    const lines = text.split('\n');
    
    let isHeader = true;
    let vertexCount = 0;
    let currentVertexIndex = 0;
    let hasColors = false;
    let hasNormals = false;
    
    const vertices: number[] = [];
    const colors: number[] = [];
    const normals: number[] = [];
    
    // Parse header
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
        if (line.includes('property') && line.includes('nx')) {
          hasNormals = true;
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
      
      // Parse colors if available (assuming RGB format)
      if (hasColors && parts.length >= 6) {
        colors.push(
          parseInt(parts[3]) / 255,
          parseInt(parts[4]) / 255,
          parseInt(parts[5]) / 255
        );
      }
      
      // Parse normals if available
      if (hasNormals && parts.length >= 9) {
        const normalStart = hasColors ? 6 : 3;
        normals.push(
          parseFloat(parts[normalStart]),
          parseFloat(parts[normalStart + 1]),
          parseFloat(parts[normalStart + 2])
        );
      }
      
      currentVertexIndex++;
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    
    if (colors.length > 0) {
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    }
    
    if (normals.length > 0) {
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    } else {
      geometry.computeVertexNormals();
    }
    
    return geometry;
  }
}

// Enhanced Splat file loader
export class SplatLoader {
  async load(url: string): Promise<{ 
    positions: Float32Array;
    scales: Float32Array;
    rotations: Float32Array;
    colors: Float32Array;
    count: number;
  }> {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      return this.parse(arrayBuffer);
    } catch (error) {
      throw new Error(`Failed to load SPLAT file: ${error}`);
    }
  }

  private parse(arrayBuffer: ArrayBuffer): {
    positions: Float32Array;
    scales: Float32Array;
    rotations: Float32Array;
    colors: Float32Array;
    count: number;
  } {
    // Basic splat file format parsing
    // Each splat typically contains: position(3), scale(3), rotation(4), color(4), opacity(1)
    const SPLAT_SIZE = 15 * 4; // 15 floats * 4 bytes
    const count = arrayBuffer.byteLength / SPLAT_SIZE;
    
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count * 3);
    const rotations = new Float32Array(count * 4);
    const colors = new Float32Array(count * 4);
    
    const dataView = new DataView(arrayBuffer);
    
    for (let i = 0; i < count; i++) {
      const offset = i * SPLAT_SIZE;
      
      // Position (x, y, z)
      positions[i * 3] = dataView.getFloat32(offset, true);
      positions[i * 3 + 1] = dataView.getFloat32(offset + 4, true);
      positions[i * 3 + 2] = dataView.getFloat32(offset + 8, true);
      
      // Scale (sx, sy, sz)
      scales[i * 3] = dataView.getFloat32(offset + 12, true);
      scales[i * 3 + 1] = dataView.getFloat32(offset + 16, true);
      scales[i * 3 + 2] = dataView.getFloat32(offset + 20, true);
      
      // Rotation quaternion (x, y, z, w)
      rotations[i * 4] = dataView.getFloat32(offset + 24, true);
      rotations[i * 4 + 1] = dataView.getFloat32(offset + 28, true);
      rotations[i * 4 + 2] = dataView.getFloat32(offset + 32, true);
      rotations[i * 4 + 3] = dataView.getFloat32(offset + 36, true);
      
      // Color (r, g, b, a)
      colors[i * 4] = dataView.getFloat32(offset + 40, true);
      colors[i * 4 + 1] = dataView.getFloat32(offset + 44, true);
      colors[i * 4 + 2] = dataView.getFloat32(offset + 48, true);
      colors[i * 4 + 3] = dataView.getFloat32(offset + 52, true);
    }
    
    return {
      positions,
      scales,
      rotations,
      colors,
      count
    };
  }
}

// File type detection
export function detectFileType(filename: string): 'ply' | 'splat' | 'unknown' {
  const extension = filename.toLowerCase().split('.').pop();
  
  switch (extension) {
    case 'ply':
      return 'ply';
    case 'splat':
      return 'splat';
    default:
      return 'unknown';
  }
}

// Unified loader that handles both PLY and SPLAT files
export class UniversalSplatLoader {
  private plyLoader = new PLYLoader();
  private splatLoader = new SplatLoader();
  
  async load(url: string, filename: string): Promise<THREE.Object3D> {
    const fileType = detectFileType(filename);
    
    switch (fileType) {
      case 'ply':
        return this.loadPLY(url);
      case 'splat':
        return this.loadSplat(url);
      default:
        throw new Error(`Unsupported file format: ${filename}`);
    }
  }
  
  private async loadPLY(url: string): Promise<THREE.Points> {
    const geometry = await this.plyLoader.load(url);
    const material = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.8
    });
    
    return new THREE.Points(geometry, material);
  }
  
  private async loadSplat(url: string): Promise<THREE.Object3D> {
    const splatData = await this.splatLoader.load(url);
    
    // Create a more sophisticated splat representation
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(splatData.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(splatData.colors, 4));
    
    // Create instanced geometry for better performance
    const baseGeometry = new THREE.SphereGeometry(0.02, 8, 6);
    const instancedGeometry = new THREE.InstancedBufferGeometry();
    instancedGeometry.copy(baseGeometry);
    
    instancedGeometry.instanceCount = splatData.count;
    instancedGeometry.setAttribute('instancePosition', new THREE.InstancedBufferAttribute(splatData.positions, 3));
    instancedGeometry.setAttribute('instanceColor', new THREE.InstancedBufferAttribute(splatData.colors, 4));
    instancedGeometry.setAttribute('instanceScale', new THREE.InstancedBufferAttribute(splatData.scales, 3));
    
    const material = new THREE.ShaderMaterial({
      vertexShader: `
        attribute vec3 instancePosition;
        attribute vec4 instanceColor;
        attribute vec3 instanceScale;
        varying vec4 vColor;
        
        void main() {
          vColor = instanceColor;
          vec3 transformed = position * instanceScale;
          vec4 mvPosition = modelViewMatrix * vec4(instancePosition + transformed, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec4 vColor;
        
        void main() {
          float alpha = 1.0 - length(gl_PointCoord - vec2(0.5));
          alpha = smoothstep(0.0, 0.5, alpha);
          gl_FragColor = vec4(vColor.rgb, vColor.a * alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });
    
    return new THREE.Mesh(instancedGeometry, material);
  }
}