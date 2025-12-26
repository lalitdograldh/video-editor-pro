// src/components/UploadArea.tsx
import React, { useCallback } from 'react';
import { Upload } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';

export const UploadArea: React.FC = () => {
  const loadVideo = useEditorStore((state) => state.loadVideo);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file?.type.startsWith('video/')) {
        loadVideo(file);
      }
    },
    [loadVideo],
  );

  return (
    <div
      className="border-4 border-dashed border-gray-600 rounded-2xl p-12 text-center hover:border-blue-500 transition-colors bg-gradient-to-b from-gray-900/50 to-gray-800/50"
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <Upload size={48} className="mx-auto mb-4 text-gray-400" />
      <h2 className="text-2xl font-bold text-white mb-2">
        Drop video here or click upload
      </h2>
      <input
        type="file"
        accept="video/*"
        onChange={(e) => e.target.files && loadVideo(e.target.files[0])}
        className="hidden"
        id="upload"
      />
      <label
        htmlFor="upload"
        className="bg-blue-500 hover:bg-blue-600 px-8 py-3 rounded-xl text-white font-medium cursor-pointer transition-colors"
      >
        Choose Video
      </label>
    </div>
  );
};
