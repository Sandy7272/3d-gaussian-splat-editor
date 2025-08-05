import React, { useRef, useEffect, useState } from 'react';
import { GaussianSplatsViewer } from '@/lib/gaussianSplats3D';
import { SplatFile, CameraViewpoint, BoundingBox } from '@/types';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface ThreeViewerProps {
  splatFile: SplatFile | null;
  viewpoints: CameraViewpoint[];
  boundingBoxes: BoundingBox[];
  onViewpointChange: (position: [number, number, number], rotation: [number, number, number]) => void;
}

export function ThreeViewer({ 
  splatFile, 
  viewpoints, 
  boundingBoxes, 
  onViewpointChange 
}: ThreeViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<GaussianSplatsViewer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize viewer
  useEffect(() => {
    if (!canvasRef.current) return;

    try {
      viewerRef.current = new GaussianSplatsViewer(canvasRef.current);
      
      // Handle resize
      const handleResize = () => {
        if (viewerRef.current && canvasRef.current) {
          const { clientWidth, clientHeight } = canvasRef.current;
          viewerRef.current.resize(clientWidth, clientHeight);
        }
      };

      window.addEventListener('resize', handleResize);
      handleResize();

      return () => {
        window.removeEventListener('resize', handleResize);
        if (viewerRef.current) {
          viewerRef.current.dispose();
        }
      };
    } catch (err) {
      console.error('Failed to initialize viewer:', err);
      setError('Failed to initialize 3D viewer');
    }
  }, []);

  // Load splat file
  useEffect(() => {
    if (!splatFile || !viewerRef.current) return;

    const loadFile = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        await viewerRef.current!.loadSplatFile(splatFile.url);
        toast.success('Splat file loaded successfully');
      } catch (err) {
        console.error('Failed to load splat file:', err);
        setError('Failed to load splat file');
        toast.error('Failed to load splat file');
      } finally {
        setIsLoading(false);
      }
    };

    loadFile();
  }, [splatFile]);

  // Update bounding boxes
  useEffect(() => {
    if (!viewerRef.current) return;

    // Remove all existing bounding boxes
    boundingBoxes.forEach(box => {
      viewerRef.current!.removeBoundingBox(box.id);
    });

    // Add current bounding boxes
    boundingBoxes
      .filter(box => box.visible)
      .forEach(box => {
        viewerRef.current!.addBoundingBox(box.id, box.position, box.scale, box.color);
      });
  }, [boundingBoxes]);

  const jumpToViewpoint = (viewpoint: CameraViewpoint) => {
    if (!viewerRef.current) return;
    
    viewerRef.current.setCameraPosition(viewpoint.position, viewpoint.rotation);
    onViewpointChange(viewpoint.position, viewpoint.rotation);
    toast.success(`Jumped to viewpoint: ${viewpoint.name}`);
  };

  const getCurrentCameraInfo = () => {
    if (!viewerRef.current) return null;
    return viewerRef.current.getCameraPosition();
  };

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="text-red-400 text-lg mb-2">⚠️ Viewer Error</div>
          <div className="text-gray-300 text-sm">{error}</div>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => window.location.reload()}
          >
            Reload Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ background: '#000' }}
      />
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <div className="flex items-center gap-3 text-white">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Loading splat file...</span>
          </div>
        </div>
      )}
      
      {/* No File Placeholder */}
      {!splatFile && !isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-4">📁</div>
            <h2 className="text-xl font-semibold text-white mb-2">
              No Splat File Loaded
            </h2>
            <p className="text-gray-400 text-sm mb-4">
              Upload a .splat file to get started
            </p>
            <div className="text-xs text-gray-500">
              Supported format: .splat
            </div>
          </div>
        </div>
      )}

      {/* Quick Viewpoint Access */}
      {viewpoints.length > 0 && splatFile && (
        <div className="absolute bottom-4 right-4 z-10">
          <div className="bg-black/50 backdrop-blur-sm rounded-lg p-3">
            <div className="text-white text-xs mb-2 text-center">Quick Jump</div>
            <div className="flex flex-wrap gap-2 max-w-xs">
              {viewpoints.slice(0, 4).map((viewpoint) => (
                <Button
                  key={viewpoint.id}
                  variant="secondary"
                  size="sm"
                  onClick={() => jumpToViewpoint(viewpoint)}
                  className="text-xs px-2 py-1 h-auto"
                >
                  {viewpoint.name}
                </Button>
              ))}
              {viewpoints.length > 4 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs px-2 py-1 h-auto"
                  disabled
                >
                  +{viewpoints.length - 4} more
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Controls Help */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
        <div className="bg-black/50 backdrop-blur-sm rounded-lg px-4 py-2">
          <div className="text-white text-xs text-center">
            🖱️ Drag to rotate • 🖱️ Wheel to zoom • 📱 Touch gestures supported
          </div>
        </div>
      </div>
    </div>
  );
}