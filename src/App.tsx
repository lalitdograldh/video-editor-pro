// src/App.tsx
import React from 'react';
import { useEditorStore } from './store/editorStore';
import { UploadArea } from './components/UploadArea';
import { VideoPlayer } from './components/VideoPlayer';
import { Timeline } from './components/Timeline';
import { Controls } from './components/Controls';
import { TextOverlayEditor } from './components/TextOverlayEditor';

function App() {
  const { videoUrl } = useEditorStore();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-black text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-purple-300 to-pink-300 bg-clip-text text-transparent mb-12 text-center">
          🎥 Video Editor Pro
        </h1>

        {!videoUrl ? (
          <UploadArea />
        ) : (
          <div className="grid lg:grid-cols-4 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <VideoPlayer />
              <Timeline />
            </div>

            <div className="lg:col-span-2 space-y-6">
              <Controls />
              <TextOverlayEditor />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
