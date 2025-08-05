import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Upload, 
  Camera, 
  Box, 
  Download, 
  Play, 
  Settings, 
  Eye, 
  EyeOff, 
  Trash2,
  Edit2,
  Plus,
  Move3D,
  RotateCcw,
  Maximize
} from 'lucide-react';

import { FileUploader } from './FileUploader';
import { ViewpointManager } from './ViewpointManager';
import { BoundingBoxManager } from './BoundingBoxManager';
import { ExportDialog } from './ExportDialog';
import { ThreeViewer } from './ThreeViewer';
import { useProject } from '@/hooks/useProject';

export function GaussianSplatEditor() {
  const [activeTab, setActiveTab] = useState('viewer');
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [viewerKey, setViewerKey] = useState(0);
  
  const {
    project,
    setSplatFile,
    addViewpoint,
    updateViewpoint,
    deleteViewpoint,
    reorderViewpoints,
    addBoundingBox,
    updateBoundingBox,
    deleteBoundingBox,
  } = useProject();

  const handleFileUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    setSplatFile({
      name: file.name,
      url,
      size: file.size,
      uploadedAt: Date.now(),
    });
    toast.success(`Loaded ${file.name} successfully`);
    setViewerKey(prev => prev + 1); // Force viewer refresh
  };

  const handleAddViewpoint = (name: string) => {
    // In a real implementation, get the current camera position from the viewer
    const viewpoint = addViewpoint({
      name,
      position: [0, 2, 5],
      rotation: [0, 0, 0],
      fov: 75,
    });
    toast.success(`Added viewpoint: ${name}`);
    return viewpoint;
  };

  const handleAddBoundingBox = () => {
    const box = addBoundingBox({
      name: `Box ${project.boundingBoxes.length + 1}`,
      position: [0, 0, 0],
      scale: [1, 1, 1],
      rotation: [0, 0, 0],
      color: '#4f46e5',
      visible: true,
    });
    toast.success(`Added bounding box: ${box.name}`);
  };

  return (
    <div className="flex h-screen bg-gray-900">
      {/* Main Viewer Area */}
      <div className="flex-1 relative">
        <ThreeViewer
          key={viewerKey}
          splatFile={project.splatFile}
          viewpoints={project.cameraViewpoints}
          boundingBoxes={project.boundingBoxes}
          onViewpointChange={(position, rotation) => {
            // Update current viewpoint if editing
          }}
        />
        
        {/* Floating Controls */}
        <div className="absolute top-4 left-4 z-10">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-2"
          >
            <Button
              variant={activeTab === 'viewer' ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('viewer')}
              className="backdrop-blur-sm bg-black/50 hover:bg-black/70"
            >
              <Eye className="w-4 h-4 mr-2" />
              Viewer
            </Button>
            <Button
              variant={activeTab === 'viewpoints' ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('viewpoints')}
              className="backdrop-blur-sm bg-black/50 hover:bg-black/70"
            >
              <Camera className="w-4 h-4 mr-2" />
              Views
            </Button>
            <Button
              variant={activeTab === 'boxes' ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setActiveTab('boxes')}
              className="backdrop-blur-sm bg-black/50 hover:bg-black/70"
            >
              <Box className="w-4 h-4 mr-2" />
              Boxes
            </Button>
          </motion.div>
        </div>

        {/* Export Button */}
        <div className="absolute top-4 right-4 z-10">
          <Button
            onClick={() => setShowExportDialog(true)}
            className="backdrop-blur-sm bg-green-600/80 hover:bg-green-600"
            disabled={!project.splatFile}
          >
            <Download className="w-4 h-4 mr-2" />
            Export HTML
          </Button>
        </div>

        {/* Project Info */}
        <div className="absolute bottom-4 left-4 z-10">
          <Card className="backdrop-blur-sm bg-black/50 border-gray-700">
            <CardContent className="p-3">
              <div className="flex items-center gap-3 text-white text-sm">
                <div>
                  <span className="text-gray-400">Project:</span> {project.name}
                </div>
                <Separator orientation="vertical" className="h-4" />
                <div>
                  <span className="text-gray-400">Views:</span> {project.cameraViewpoints.length}
                </div>
                <Separator orientation="vertical" className="h-4" />
                <div>
                  <span className="text-gray-400">Boxes:</span> {project.boundingBoxes.length}
                </div>
                {project.splatFile && (
                  <>
                    <Separator orientation="vertical" className="h-4" />
                    <div>
                      <span className="text-gray-400">File:</span> {project.splatFile.name}
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-700">
          <h1 className="text-xl font-bold text-white mb-2">
            3D Gaussian Splat Editor
          </h1>
          <p className="text-gray-400 text-sm">
            Import, edit, and export Gaussian splat scenes
          </p>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            <AnimatePresence mode="wait">
              {activeTab === 'viewer' && (
                <motion.div
                  key="viewer"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center text-white">
                        <Upload className="w-5 h-5 mr-2" />
                        Import Splat File
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <FileUploader onFileUpload={handleFileUpload} />
                    </CardContent>
                  </Card>

                  {project.splatFile && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-white">File Info</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <span className="text-gray-400">Name:</span>
                          <p className="text-white">{project.splatFile.name}</p>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-400">Size:</span>
                          <p className="text-white">
                            {(project.splatFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        <div className="text-sm">
                          <span className="text-gray-400">Uploaded:</span>
                          <p className="text-white">
                            {new Date(project.splatFile.uploadedAt).toLocaleString()}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </motion.div>
              )}

              {activeTab === 'viewpoints' && (
                <motion.div
                  key="viewpoints"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ViewpointManager
                    viewpoints={project.cameraViewpoints}
                    onAdd={handleAddViewpoint}
                    onUpdate={updateViewpoint}
                    onDelete={deleteViewpoint}
                    onReorder={reorderViewpoints}
                  />
                </motion.div>
              )}

              {activeTab === 'boxes' && (
                <motion.div
                  key="boxes"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <BoundingBoxManager
                    boundingBoxes={project.boundingBoxes}
                    onAdd={handleAddBoundingBox}
                    onUpdate={updateBoundingBox}
                    onDelete={deleteBoundingBox}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </ScrollArea>
      </div>

      {/* Export Dialog */}
      <ExportDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        project={project}
      />
    </div>
  );
}