import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { Play, Pause, Upload, Scissors, Type, Download, Trash2, Maximize2, Crop, Move } from 'lucide-react';
import { create } from 'zustand';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

interface EditState {
  videoUrl: string | null;
  duration: number;
  trimStart: number;
  trimEnd: number;
  overlays: Array<{
    id: string;
    text: string;
    x: number; 
    y: number; 
    width: number; 
    height: number;
    fontSize: number; 
    color: string; 
    start: number; 
    end: number;
  }>;
  aspectRatio: '16:9' | '9:16' | '1:1';
  isProcessing: boolean;
  progress: number;
  ffmpeg: FFmpeg | null;
}

const useEditorStore = create<EditState & {
  loadVideo: (file: File) => Promise<void>;
  setTrim: (start: number, end: number) => void;
  addOverlay: () => void;
  updateOverlay: (id: string, updates: Partial<EditState['overlays'][0]>) => void;
  deleteOverlay: (id: string) => void;
  setAspectRatio: (ratio: EditState['aspectRatio']) => void;
  setProgress: (progress: number) => void;
  exportVideo: () => Promise<string | null>;
  initFFmpeg: () => Promise<void>;
}>((set, get) => ({
  videoUrl: null, 
  duration: 0, 
  trimStart: 0, 
  trimEnd: 0,
  overlays: [], 
  aspectRatio: '16:9', 
  isProcessing: false, 
  progress: 0, 
  ffmpeg: null,
  
  setProgress: (progress) => set({ progress }),
  
  loadVideo: async (file: File) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    await new Promise((resolve) => {
      video.onloadedmetadata = () => {
        set({ videoUrl: url, duration: video.duration, trimEnd: video.duration });
        resolve(null);
      };
      video.src = url;
    });
  },
  
  setTrim: (start, end) => set({ trimStart: start, trimEnd: end }),
  
  addOverlay: () => {
    const id = Math.random().toString(36).slice(2);
    set({ overlays: [...get().overlays, {
      id, 
      text: 'Sample Text', 
      x: 10, 
      y: 10, 
      width: 200, 
      height: 50,
      fontSize: 24, 
      color: '#ffffff', 
      start: 0, 
      end: get().duration
    }] });
  },
  
  updateOverlay: (id, updates) => set(state => ({
    overlays: state.overlays.map(o => o.id === id ? { ...o, ...updates } : o)
  })),
  
  deleteOverlay: (id) => set(state => ({
    overlays: state.overlays.filter(o => o.id !== id)
  })),
  
  setAspectRatio: (ratio) => set({ aspectRatio: ratio }),
  
  initFFmpeg: async () => {
    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    const { fetchFile, toBlobURL } = await import('@ffmpeg/util');
    const ffmpeg = new FFmpeg();
    
    ffmpeg.on('progress', ({ progress }) => {
      get().setProgress?.(progress * 100);
    });
    
    const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    set({ ffmpeg });
  },
  
  exportVideo: async () => {
    const { videoUrl, trimStart, trimEnd, overlays, aspectRatio } = get();
    if (!videoUrl) return null;
    
    set({ isProcessing: true, progress: 0 });
    try {
      await get().initFFmpeg();
      const ffmpeg = get().ffmpeg!;
      const inputName = 'input.mp4';
      
      await ffmpeg.writeFile(inputName, await fetchFile(videoUrl));
      
      const ratioMap = { '16:9': '1920:1080', '9:16': '1080:1920', '1:1': '1080:1080' };
      const [w, h] = ratioMap[aspectRatio].split(':').map(Number);
      
      let filterComplex = `[0:v]trim=start=${trimStart}:end=${trimEnd},setpts=PTS-STARTPTS[v0];`;
      overlays.forEach((overlay, i) => {
        filterComplex += `[v${i}][0:v]overlay=${overlay.x}:${overlay.y}:enable='between(t,${overlay.start},${overlay.end})'[v${i+1}];`;
      });
      filterComplex += `[v${overlays.length}]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2[final]`;
      
      await ffmpeg.exec([
        '-i', inputName,
        '-filter_complex', filterComplex,
        '-map', '[final]',
        '-c:v', 'libx264', 
        '-preset', 'fast', 
        'output.mp4'
      ]);
      
      // FIXED: FileData in v0.12 returns Uint8Array directly, no .buffer needed
      const data = await ffmpeg.readFile('output.mp4') as any;
      const uint8Array = new Uint8Array(data.buffer);
      const blob = new Blob([uint8Array], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      set({ isProcessing: false });
      return url;
    } catch (e) {
      console.error(e);
      set({ isProcessing: false });
      return null;
    }
  }
}));

const VideoPlayer: React.FC = () => {
  const { videoUrl, trimStart, trimEnd, overlays } = useEditorStore();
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
      {overlays.map(overlay => (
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
            alignItems: 'center'
          }}
        >
          {overlay.text}
        </div>
      ))}
    </div>
  );
};

const Timeline: React.FC = () => {
  const { duration, trimStart, trimEnd, setTrim } = useEditorStore();
  const [currentTime, setCurrentTime] = useState(0);
  
  const handleScrub = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setTrim(Math.max(0, trimStart), Math.min(duration, trimEnd));
    setCurrentTime(time);
  }, [duration, trimStart, trimEnd, setTrim]);
  
  return (
    <div className="bg-gray-900 p-4 rounded-xl">
      <div className="relative h-12 bg-gray-800 rounded-lg overflow-hidden">
        <div 
          className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500" 
          style={{ left: '0%', right: `${((duration - trimEnd) / duration) * 100}%` }} 
        />
        <input
          type="range" 
          min="0" 
          max={duration}
          value={currentTime}
          onChange={handleScrub}
          className="absolute inset-0 w-full h-full cursor-pointer appearance-none bg-transparent"
        />
        <div 
          className="absolute -bottom-1 left-1/2 w-1 h-8 bg-white rounded-sm" 
          style={{ left: `${(currentTime / duration) * 100}%` }} 
        />
      </div>
      <div className="flex text-xs text-gray-400 mt-2">
        <span>{trimStart.toFixed(1)}s</span>
        <span className="flex-1 text-center">{trimEnd.toFixed(1)}s</span>
        <span className="text-right">{duration.toFixed(1)}s</span>
      </div>
    </div>
  );
};

const TextOverlayEditor: React.FC = () => {
  const { overlays, addOverlay, updateOverlay, deleteOverlay } = useEditorStore();
  
  return (
    <div className="space-y-4">
      <button 
        onClick={addOverlay} 
        className="flex items-center gap-2 text-green-400 hover:text-green-300"
      >
        <Type size={20} /> Add Text Overlay
      </button>
      {overlays.map(overlay => (
        <div key={overlay.id} className="p-4 bg-gray-800 rounded-xl space-y-3">
          <input
            value={overlay.text}
            onChange={e => updateOverlay(overlay.id, { text: e.target.value })}
            placeholder="Text content"
            className="w-full p-2 bg-gray-700 rounded text-white"
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <input 
              type="range" 
              min="10" 
              max="90" 
              value={overlay.x} 
              onChange={e => updateOverlay(overlay.id, { x: +e.target.value })}
              className="range range-xs" 
            />
            <input 
              type="range" 
              min="10" 
              max="90" 
              value={overlay.y} 
              onChange={e => updateOverlay(overlay.id, { y: +e.target.value })}
              className="range range-xs" 
            />
            <input 
              type="range" 
              min="12" 
              max="72" 
              value={overlay.fontSize} 
              onChange={e => updateOverlay(overlay.id, { fontSize: +e.target.value })}
              className="range range-xs" 
            />
            <select 
              value={overlay.color} 
              onChange={e => updateOverlay(overlay.id, { color: e.target.value })}
              className="p-1 bg-gray-700 rounded text-xs"
            >
              <option value="#ffffff">White</option>
              <option value="#ff0000">Red</option>
              <option value="#00ff00">Green</option>
              <option value="#0000ff">Blue</option>
            </select>
          </div>
          <button 
            onClick={() => deleteOverlay(overlay.id)} 
            className="flex items-center gap-1 text-red-400 hover:text-red-300 text-sm"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      ))}
    </div>
  );
};

const Controls: React.FC = () => {
  const { setAspectRatio, aspectRatio, exportVideo, isProcessing, progress } = useEditorStore();
  
  const handleExport = async () => {
    const url = await exportVideo();
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edited-video.mp4';
      a.click();
    }
  };
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-900 rounded-xl">
      <div className="flex flex-col items-center space-y-1">
        <label className="text-xs text-gray-400">Aspect Ratio</label>
        {(['16:9', '9:16', '1:1'] as const).map(ratio => (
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

const UploadArea: React.FC = () => {
  const loadVideo = useEditorStore(state => state.loadVideo);
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('video/')) loadVideo(file);
  }, [loadVideo]);
  
  return (
    <div 
      className="border-4 border-dashed border-gray-600 rounded-2xl p-12 text-center hover:border-blue-500 transition-colors bg-gradient-to-b from-gray-900/50 to-gray-800/50"
      onDrop={handleDrop}
      onDragOver={e => e.preventDefault()}
    >
      <Upload size={48} className="mx-auto mb-4 text-gray-400" />
      <h2 className="text-2xl font-bold text-white mb-2">Drop video here or click upload</h2>
      <input 
        type="file" 
        accept="video/*" 
        onChange={e => e.target.files && loadVideo(e.target.files[0])} 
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

const root = createRoot(document.getElementById('root')!);
root.render(<App />);

export default App;
