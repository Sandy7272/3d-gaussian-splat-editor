import React, { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { Upload, FileText, AlertCircle } from 'lucide-react';

interface FileUploaderProps {
  onFileUpload: (file: File) => void;
}

export function FileUploader({ onFileUpload }: FileUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = useCallback((file: File) => {
    // Validate file type - now supports both .splat and .ply files
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.splat') && !fileName.endsWith('.ply')) {
      toast.error('Please select a .splat or .ply file');
      return;
    }

    // Validate file size (max 100MB)
    if (file.size > 100 * 1024 * 1024) {
      toast.error('File size must be less than 100MB');
      return;
    }

    setIsUploading(true);
    
    // Simulate processing time
    setTimeout(() => {
      onFileUpload(file);
      setIsUploading(false);
    }, 500);
  }, [onFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  return (
    <Card
      className={`relative transition-all duration-200 ${
        isDragOver 
          ? 'border-blue-400 bg-blue-50/10' 
          : 'border-gray-600 hover:border-gray-500'
      }`}
    >
      <motion.div
        className="p-6 text-center"
        animate={{ scale: isDragOver ? 1.02 : 1 }}
        transition={{ duration: 0.2 }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".splat,.ply"
          onChange={handleInputChange}
          className="hidden"
          id="file-input"
          disabled={isUploading}
        />

        <div className="space-y-4">
          <div className="flex justify-center">
            <div className={`p-3 rounded-full ${
              isDragOver ? 'bg-blue-100 text-blue-600' : 'bg-gray-700 text-gray-300'
            }`}>
              {isUploading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <Upload className="w-8 h-8" />
                </motion.div>
              ) : (
                <FileText className="w-8 h-8" />
              )}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {isUploading ? 'Processing...' : 'Upload Splat File'}
            </h3>
            <p className="text-gray-400 text-sm mb-4">
              Drag and drop your .splat or .ply file here, or click to browse
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            disabled={isUploading}
            className="cursor-pointer"
          >
            <label htmlFor="file-input">
              <Upload className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Choose File'}
            </label>
          </Button>

          <div className="text-xs text-gray-500 space-y-1">
            <div className="flex items-center justify-center gap-2">
              <AlertCircle className="w-3 h-3" />
              Supported formats: .splat and .ply files
            </div>
            <div>Maximum file size: 100MB</div>
          </div>
        </div>
      </motion.div>
    </Card>
  );
}