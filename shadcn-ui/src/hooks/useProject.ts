import { useState, useCallback } from 'react';
import { ProjectConfig, CameraViewpoint, BoundingBox, SplatFile } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export function useProject() {
  const [project, setProject] = useState<ProjectConfig>({
    id: uuidv4(),
    name: 'Untitled Project',
    splatFile: null,
    cameraViewpoints: [],
    boundingBoxes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });

  const updateProject = useCallback((updates: Partial<ProjectConfig>) => {
    setProject(prev => ({
      ...prev,
      ...updates,
      updatedAt: Date.now(),
    }));
  }, []);

  const setSplatFile = useCallback((file: SplatFile) => {
    updateProject({ splatFile: file });
  }, [updateProject]);

  const addViewpoint = useCallback((viewpoint: Omit<CameraViewpoint, 'id' | 'createdAt'>) => {
    const newViewpoint: CameraViewpoint = {
      ...viewpoint,
      id: uuidv4(),
      createdAt: Date.now(),
    };
    setProject(prev => ({
      ...prev,
      cameraViewpoints: [...prev.cameraViewpoints, newViewpoint],
      updatedAt: Date.now(),
    }));
    return newViewpoint;
  }, []);

  const updateViewpoint = useCallback((id: string, updates: Partial<CameraViewpoint>) => {
    setProject(prev => ({
      ...prev,
      cameraViewpoints: prev.cameraViewpoints.map(vp =>
        vp.id === id ? { ...vp, ...updates } : vp
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  const deleteViewpoint = useCallback((id: string) => {
    setProject(prev => ({
      ...prev,
      cameraViewpoints: prev.cameraViewpoints.filter(vp => vp.id !== id),
      updatedAt: Date.now(),
    }));
  }, []);

  const reorderViewpoints = useCallback((startIndex: number, endIndex: number) => {
    setProject(prev => {
      const result = Array.from(prev.cameraViewpoints);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      return {
        ...prev,
        cameraViewpoints: result,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const addBoundingBox = useCallback((box: Omit<BoundingBox, 'id' | 'createdAt'>) => {
    const newBox: BoundingBox = {
      ...box,
      id: uuidv4(),
      createdAt: Date.now(),
    };
    setProject(prev => ({
      ...prev,
      boundingBoxes: [...prev.boundingBoxes, newBox],
      updatedAt: Date.now(),
    }));
    return newBox;
  }, []);

  const updateBoundingBox = useCallback((id: string, updates: Partial<BoundingBox>) => {
    setProject(prev => ({
      ...prev,
      boundingBoxes: prev.boundingBoxes.map(box =>
        box.id === id ? { ...box, ...updates } : box
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  const deleteBoundingBox = useCallback((id: string) => {
    setProject(prev => ({
      ...prev,
      boundingBoxes: prev.boundingBoxes.filter(box => box.id !== id),
      updatedAt: Date.now(),
    }));
  }, []);

  return {
    project,
    updateProject,
    setSplatFile,
    addViewpoint,
    updateViewpoint,
    deleteViewpoint,
    reorderViewpoints,
    addBoundingBox,
    updateBoundingBox,
    deleteBoundingBox,
  };
}