// src/components/VideoPlayer.tsx
import React, { useRef } from 'react';
import { useEditorStore } from '../store/editorStore';

export const VideoPlayer: React.FC = () => {
  const { videoUrl, overlays } = useEditorStore();
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <div className="relative bg-black rounded-xl overflow-hidden shadow-2xl">
      <video
        ref={videoRef}
        src={videoUrl || ''}
        className="w-full h-64 md:h-96 object-contain"
        controls
        preload="metadata"
      />
      {overlays.map((overlay) => (
        <div
          key={overlay.id}
          className="absolute pointer-events-none"
          style={{
            left: `${overlay.x}%`,
            top: `${overlay.y}%`,
            width: `${overlay.width}px`,
            height: `${overlay.height}px`,
            fontSize: `${overlay.fontSize}px`,
            color: overlay.color,
            background: 'rgba(0,0,0,0.5)',
            padding: '4px 8px',
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {overlay.text}
        </div>
      ))}
    </div>
  );
};
