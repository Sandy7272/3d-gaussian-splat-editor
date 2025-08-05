import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Download, Eye, Settings, FileText, Palette } from 'lucide-react';
import { ProjectConfig, ExportConfig } from '@/types';
import { generateHTMLViewer, downloadHTMLFile } from '@/lib/exportUtils';

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectConfig;
}

const BACKGROUND_COLORS = [
  { name: 'Black', value: '#000000' },
  { name: 'Dark Gray', value: '#1a1a1a' },
  { name: 'Navy', value: '#0f172a' },
  { name: 'White', value: '#ffffff' },
  { name: 'Light Gray', value: '#f8fafc' },
];

export function ExportDialog({ open, onOpenChange, project }: ExportDialogProps) {
  const [config, setConfig] = useState<ExportConfig>({
    title: project.name,
    defaultViewpoint: project.cameraViewpoints[0]?.id || null,
    showControls: true,
    backgroundColor: '#000000',
    includeUI: true,
  });

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!project.splatFile) {
      toast.error('No splat file loaded');
      return;
    }

    setIsExporting(true);
    
    try {
      const html = generateHTMLViewer(project, config);
      const filename = `${config.title.replace(/[^a-zA-Z0-9]/g, '_')}_viewer.html`;
      
      downloadHTMLFile(html, filename);
      toast.success(`Exported ${filename} successfully`);
      onOpenChange(false);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export HTML file');
    } finally {
      setIsExporting(false);
    }
  };

  const updateConfig = (updates: Partial<ExportConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Download className="w-5 h-5 mr-2" />
            Export HTML Viewer
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Project Summary */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-white">{project.name}</h3>
                  <p className="text-sm text-gray-400">
                    {project.splatFile ? project.splatFile.name : 'No file loaded'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge variant="secondary">
                    {project.cameraViewpoints.length} views
                  </Badge>
                  <Badge variant="secondary">
                    {project.boundingBoxes.length} boxes
                  </Badge>
                </div>
              </div>
              
              {!project.splatFile && (
                <div className="text-sm text-red-400 bg-red-900/20 p-2 rounded">
                  ⚠️ No splat file loaded. Please import a .splat file first.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Export Settings */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="export-title" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Viewer Title
              </Label>
              <Input
                id="export-title"
                value={config.title}
                onChange={(e) => updateConfig({ title: e.target.value })}
                placeholder="Enter viewer title"
                className="mt-1"
              />
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Default Viewpoint
              </Label>
              <Select
                value={config.defaultViewpoint || ''}
                onValueChange={(value) => updateConfig({ defaultViewpoint: value || null })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose default camera view" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None (Manual camera)</SelectItem>
                  {project.cameraViewpoints.map((viewpoint) => (
                    <SelectItem key={viewpoint.id} value={viewpoint.id}>
                      {viewpoint.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Background Color
              </Label>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {BACKGROUND_COLORS.map((color) => (
                  <button
                    key={color.value}
                    className={`h-10 rounded border-2 transition-all ${
                      config.backgroundColor === color.value 
                        ? 'border-white shadow-lg' 
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    onClick={() => updateConfig({ backgroundColor: color.value })}
                    title={color.name}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Current: {BACKGROUND_COLORS.find(c => c.value === config.backgroundColor)?.name}
              </p>
            </div>

            <Separator />

            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Viewer Options
              </Label>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white">Show Controls Panel</p>
                    <p className="text-xs text-gray-400">
                      Display viewpoint buttons and bounding box toggles
                    </p>
                  </div>
                  <Switch
                    checked={config.showControls}
                    onCheckedChange={(checked) => updateConfig({ showControls: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white">Include UI Elements</p>
                    <p className="text-xs text-gray-400">
                      Include help text and navigation hints
                    </p>
                  </div>
                  <Switch
                    checked={config.includeUI}
                    onCheckedChange={(checked) => updateConfig({ includeUI: checked })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Export Preview */}
          {config.showControls && project.cameraViewpoints.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="text-sm font-semibold text-white mb-2">Export Preview</h4>
                <div className="text-xs text-gray-400 space-y-1">
                  <div>• {project.cameraViewpoints.length} viewpoint buttons will be included</div>
                  <div>• {project.boundingBoxes.filter(b => b.visible).length} visible bounding boxes</div>
                  <div>• {config.defaultViewpoint ? 'Custom' : 'Default'} starting camera position</div>
                  <div>• Interactive 3D navigation enabled</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Export Actions */}
          <div className="flex justify-end gap-3">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleExport}
              disabled={!project.splatFile || isExporting}
              className="min-w-[120px]"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export HTML
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}