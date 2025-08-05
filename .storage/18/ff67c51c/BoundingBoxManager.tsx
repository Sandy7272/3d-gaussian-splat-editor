import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { 
  Box, 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff,
  Move3D,
  RotateCcw,
  Maximize,
  Palette
} from 'lucide-react';
import { BoundingBox } from '@/types';

interface BoundingBoxManagerProps {
  boundingBoxes: BoundingBox[];
  onAdd: () => void;
  onUpdate: (id: string, updates: Partial<BoundingBox>) => void;
  onDelete: (id: string) => void;
}

const PRESET_COLORS = [
  '#4f46e5', // Blue
  '#10b981', // Green
  '#f59e0b', // Yellow
  '#ef4444', // Red
  '#8b5cf6', // Purple
  '#f97316', // Orange
  '#06b6d4', // Cyan
  '#ec4899', // Pink
];

export function BoundingBoxManager({
  boundingBoxes,
  onAdd,
  onUpdate,
  onDelete
}: BoundingBoxManagerProps) {
  const [editingBox, setEditingBox] = useState<string | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const handleToggleVisibility = (id: string, visible: boolean) => {
    onUpdate(id, { visible });
  };

  const handleDeleteBox = (id: string, name: string) => {
    onDelete(id);
    toast.success(`Deleted bounding box: ${name}`);
  };

  const handleStartEdit = (box: BoundingBox) => {
    setEditingBox(box.id);
    setShowEditDialog(true);
  };

  const EditDialog = ({ box }: { box: BoundingBox }) => (
    <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Bounding Box</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="box-name">Name</Label>
            <Input
              id="box-name"
              value={box.name}
              onChange={(e) => onUpdate(box.id, { name: e.target.value })}
              placeholder="Box name"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Position X</Label>
              <Slider
                value={[box.position[0]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    position: [value, box.position[1], box.position[2]] 
                  })
                }
                min={-10}
                max={10}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.position[0].toFixed(1)}
              </div>
            </div>
            <div>
              <Label className="text-xs">Position Y</Label>
              <Slider
                value={[box.position[1]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    position: [box.position[0], value, box.position[2]] 
                  })
                }
                min={-10}
                max={10}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.position[1].toFixed(1)}
              </div>
            </div>
            <div>
              <Label className="text-xs">Position Z</Label>
              <Slider
                value={[box.position[2]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    position: [box.position[0], box.position[1], value] 
                  })
                }
                min={-10}
                max={10}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.position[2].toFixed(1)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Scale X</Label>
              <Slider
                value={[box.scale[0]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    scale: [value, box.scale[1], box.scale[2]] 
                  })
                }
                min={0.1}
                max={5}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.scale[0].toFixed(1)}
              </div>
            </div>
            <div>
              <Label className="text-xs">Scale Y</Label>
              <Slider
                value={[box.scale[1]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    scale: [box.scale[0], value, box.scale[2]] 
                  })
                }
                min={0.1}
                max={5}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.scale[1].toFixed(1)}
              </div>
            </div>
            <div>
              <Label className="text-xs">Scale Z</Label>
              <Slider
                value={[box.scale[2]]}
                onValueChange={([value]) => 
                  onUpdate(box.id, { 
                    scale: [box.scale[0], box.scale[1], value] 
                  })
                }
                min={0.1}
                max={5}
                step={0.1}
                className="mt-2"
              />
              <div className="text-xs text-gray-500 mt-1">
                {box.scale[2].toFixed(1)}
              </div>
            </div>
          </div>

          <div>
            <Label className="text-sm mb-3 block">Color</Label>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  className={`w-8 h-8 rounded border-2 ${
                    box.color === color ? 'border-white' : 'border-gray-600'
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => onUpdate(box.id, { color })}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base text-white flex items-center">
            <Box className="w-4 h-4 mr-2" />
            Bounding Boxes
          </CardTitle>
          <Badge variant="secondary">{boundingBoxes.length}</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={onAdd} className="w-full" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Bounding Box
          </Button>

          {boundingBoxes.length === 0 ? (
            <div className="text-center py-8">
              <Box className="w-12 h-12 mx-auto mb-3 text-gray-500" />
              <p className="text-gray-400 text-sm mb-2">No bounding boxes yet</p>
              <p className="text-gray-500 text-xs">
                Add bounding boxes to mark regions of interest
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                <AnimatePresence>
                  {boundingBoxes.map((box, index) => (
                    <motion.div
                      key={box.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="border-gray-600">
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3 flex-1">
                              <div
                                className="w-4 h-4 rounded mt-0.5 border border-gray-500"
                                style={{ backgroundColor: box.color }}
                              />
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium text-white text-sm">
                                    {box.name}
                                  </h4>
                                  <Switch
                                    checked={box.visible}
                                    onCheckedChange={(visible) => 
                                      handleToggleVisibility(box.id, visible)
                                    }
                                    size="sm"
                                  />
                                </div>
                                <div className="text-xs text-gray-400">
                                  Pos: [{box.position.map(v => v.toFixed(1)).join(', ')}]
                                </div>
                                <div className="text-xs text-gray-400">
                                  Size: [{box.scale.map(v => v.toFixed(1)).join(', ')}]
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-1">
                              <Button 
                                size="sm" 
                                variant="ghost"
                                className="h-8 w-8 p-0"
                                onClick={() => handleStartEdit(box)}
                                title="Edit bounding box"
                              >
                                <Edit2 className="w-3 h-3" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="ghost"
                                className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                                onClick={() => handleDeleteBox(box.id, box.name)}
                                title="Delete bounding box"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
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

      {/* Edit Dialog */}
      {editingBox && (
        <EditDialog 
          box={boundingBoxes.find(box => box.id === editingBox)!} 
        />
      )}

      {boundingBoxes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-white">Visibility</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full"
              onClick={() => {
                boundingBoxes.forEach(box => 
                  onUpdate(box.id, { visible: true })
                );
                toast.success('All boxes visible');
              }}
            >
              <Eye className="w-4 h-4 mr-2" />
              Show All
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full"
              onClick={() => {
                boundingBoxes.forEach(box => 
                  onUpdate(box.id, { visible: false })
                );
                toast.success('All boxes hidden');
              }}
            >
              <EyeOff className="w-4 h-4 mr-2" />
              Hide All
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}