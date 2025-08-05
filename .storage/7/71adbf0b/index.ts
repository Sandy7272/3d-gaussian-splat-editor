export interface CameraViewpoint {
  id: string;
  name: string;
  position: [number, number, number];
  rotation: [number, number, number];
  fov?: number;
  createdAt: number;
}

export interface BoundingBox {
  id: string;
  name: string;
  position: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number];
  color: string;
  visible: boolean;
  createdAt: number;
}

export interface SplatFile {
  name: string;
  url: string;
  size: number;
  uploadedAt: number;
}

export interface ProjectConfig {
  id: string;
  name: string;
  splatFile: SplatFile | null;
  cameraViewpoints: CameraViewpoint[];
  boundingBoxes: BoundingBox[];
  createdAt: number;
  updatedAt: number;
}

export interface ExportConfig {
  title: string;
  defaultViewpoint: string | null;
  showControls: boolean;
  backgroundColor: string;
  includeUI: boolean;
}