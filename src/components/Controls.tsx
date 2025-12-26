// src/components/Controls.tsx
import React from 'react';
import { Download } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import type { AspectRatio } from '../store/editorStore';

const aspectRatios: AspectRatio[] = ['16:9', '9:16', '1:1'];

export const Controls: React.FC = () => {
  const { setAspectRatio, aspectRatio, exportVideo, isProcessing, progress } =
    useEditorStore();

  const handleExport = async () => {
    const url = await exportVideo();
    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    a.download = 'edited-video.mp4';
    a.click();
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-900 rounded-xl">
      <div className="flex flex-col items-center space-y-1">
        <label className="text-xs text-gray-400">Aspect Ratio</label>
        {aspectRatios.map((ratio) => (
          <button
            key={ratio}
            onClick={() => setAspectRatio(ratio)}
            className={`px-3 py-1 rounded-full text-xs ${
              aspectRatio === ratio
                ? 'bg-blue-500 text-white'
                : 'bg-gray-700 hover:bg-gray-600'
            }`}
          >
            {ratio}
          </button>
        ))}
      </div>

      <button
        onClick={handleExport}
        disabled={isProcessing}
        className="col-span-2 md:col-span-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isProcessing ? (
          <>
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Export ({Math.round(progress)}%)
          </>
        ) : (
          <>
            <Download size={20} />
            Export Video
          </>
        )}
      </button>
    </div>
  );
};
