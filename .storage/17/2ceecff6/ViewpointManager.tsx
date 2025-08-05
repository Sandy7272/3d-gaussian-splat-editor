import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { 
  Camera, 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  Move,
  MoreHorizontal,
  Save,
  X
} from 'lucide-react';
import { CameraViewpoint } from '@/types';

interface ViewpointManagerProps {
  viewpoints: CameraViewpoint[];
  onAdd: (name: string) => CameraViewpoint;
  onUpdate: (id: string, updates: Partial<CameraViewpoint>) => void;
  onDelete: (id: string) => void;
  onReorder: (startIndex: number, endIndex: number) => void;
}

export function ViewpointManager({
  viewpoints,
  onAdd,
  onUpdate,
  onDelete,
  onReorder
}: ViewpointManagerProps) {
  const [newViewpointName, setNewViewpointName] = useState('');
  const [editingViewpoint, setEditingViewpoint] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);

  const handleAddViewpoint = () => {
    if (!newViewpointName.trim()) {
      toast.error('Please enter a viewpoint name');
      return;
    }

    if (viewpoints.some(vp => vp.name === newViewpointName.trim())) {
      toast.error('A viewpoint with this name already exists');
      return;
    }

    onAdd(newViewpointName.trim());
    setNewViewpointName('');
    setShowAddDialog(false);
  };

  const handleStartEdit = (viewpoint: CameraViewpoint) => {
    setEditingViewpoint(viewpoint.id);
    setEditName(viewpoint.name);
  };

  const handleSaveEdit = () => {
    if (!editName.trim()) {
      toast.error('Please enter a viewpoint name');
      return;
    }

    if (viewpoints.some(vp => vp.id !== editingViewpoint && vp.name === editName.trim())) {
      toast.error('A viewpoint with this name already exists');
      return;
    }

    onUpdate(editingViewpoint!, { name: editName.trim() });
    setEditingViewpoint(null);
    setEditName('');
    toast.success('Viewpoint renamed');
  };

  const handleCancelEdit = () => {
    setEditingViewpoint(null);
    setEditName('');
  };

  const handleDeleteViewpoint = (id: string, name: string) => {
    onDelete(id);
    toast.success(`Deleted viewpoint: ${name}`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base text-white flex items-center">
            <Camera className="w-4 h-4 mr-2" />
            Camera Viewpoints
          </CardTitle>
          <Badge variant="secondary">{viewpoints.length}</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="w-full" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Current View
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Viewpoint</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="viewpoint-name">Viewpoint Name</Label>
                  <Input
                    id="viewpoint-name"
                    value={newViewpointName}
                    onChange={(e) => setNewViewpointName(e.target.value)}
                    placeholder="e.g. Living Room, Front Door"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddViewpoint()}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowAddDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleAddViewpoint}>
                    <Save className="w-4 h-4 mr-2" />
                    Save Viewpoint
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {viewpoints.length === 0 ? (
            <div className="text-center py-8">
              <Camera className="w-12 h-12 mx-auto mb-3 text-gray-500" />
              <p className="text-gray-400 text-sm mb-2">No viewpoints yet</p>
              <p className="text-gray-500 text-xs">
                Position your camera and click "Add Current View" to save viewpoints
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                <AnimatePresence>
                  {viewpoints.map((viewpoint, index) => (
                    <motion.div
                      key={viewpoint.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="border-gray-600">
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              {editingViewpoint === viewpoint.id ? (
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="h-8 text-sm"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveEdit();
                                      if (e.key === 'Escape') handleCancelEdit();
                                    }}
                                    autoFocus
                                  />
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    onClick={handleSaveEdit}
                                  >
                                    <Save className="w-3 h-3" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    onClick={handleCancelEdit}
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              ) : (
                                <div>
                                  <h4 className="font-medium text-white text-sm">
                                    {viewpoint.name}
                                  </h4>
                                  <div className="text-xs text-gray-400 mt-1">
                                    Position: [{viewpoint.position.map(v => v.toFixed(1)).join(', ')}]
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {new Date(viewpoint.createdAt).toLocaleDateString()}
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            {editingViewpoint !== viewpoint.id && (
                              <div className="flex items-center gap-1">
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  title="Jump to viewpoint"
                                >
                                  <Eye className="w-3 h-3" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  onClick={() => handleStartEdit(viewpoint)}
                                  title="Rename viewpoint"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                                  onClick={() => handleDeleteViewpoint(viewpoint.id, viewpoint.name)}
                                  title="Delete viewpoint"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {viewpoints.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-white">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" size="sm" className="w-full">
              <Eye className="w-4 h-4 mr-2" />
              Preview All Views
            </Button>
            <Button variant="outline" size="sm" className="w-full">
              <Move className="w-4 h-4 mr-2" />
              Reorder Views
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}