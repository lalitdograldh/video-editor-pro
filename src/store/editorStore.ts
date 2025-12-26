// src/store/editorStore.ts
import { create } from 'zustand';
import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

export type AspectRatio = '16:9' | '9:16' | '1:1';

export interface Overlay {
  id: string;
  text: string;
  x: number; // percent (0–100)
  y: number; // percent (0–100)
  width: number; // px
  height: number; // px
  fontSize: number; // px
  color: string;
  start: number; // seconds
  end: number; // seconds
}

export interface EditState {
  videoUrl: string | null;
  duration: number;
  trimStart: number;
  trimEnd: number;
  overlays: Overlay[];
  aspectRatio: AspectRatio;
  isProcessing: boolean;
  progress: number;
  ffmpeg: FFmpeg | null;
}

interface EditorActions {
  setProgress: (progress: number) => void;
  loadVideo: (file: File) => Promise<void>;
  setTrim: (start: number, end: number) => void;
  addOverlay: () => void;
  updateOverlay: (id: string, updates: Partial<Overlay>) => void;
  deleteOverlay: (id: string) => void;
  setAspectRatio: (ratio: AspectRatio) => void;
  initFFmpeg: () => Promise<void>;
  exportVideo: () => Promise<string | null>;
}

export const useEditorStore = create<EditState & EditorActions>((set, get) => ({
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

    await new Promise<void>((resolve) => {
      video.onloadedmetadata = () => {
        set({
          videoUrl: url,
          duration: video.duration,
          trimEnd: video.duration,
        });
        resolve();
      };
      video.src = url;
    });
  },

  setTrim: (start, end) => set({ trimStart: start, trimEnd: end }),

  addOverlay: () => {
    const id = Math.random().toString(36).slice(2);
    const { duration, overlays } = get();

    set({
      overlays: [
        ...overlays,
        {
          id,
          text: 'Sample Text',
          x: 10,
          y: 10,
          width: 200,
          height: 50,
          fontSize: 24,
          color: '#ffffff',
          start: 0,
          end: duration,
        },
      ],
    });
  },

  updateOverlay: (id, updates) =>
    set((state) => ({
      overlays: state.overlays.map((o) =>
        o.id === id ? { ...o, ...updates } : o,
      ),
    })),

  deleteOverlay: (id) =>
    set((state) => ({
      overlays: state.overlays.filter((o) => o.id !== id),
    })),

  setAspectRatio: (ratio) => set({ aspectRatio: ratio }),

  initFFmpeg: async () => {
    if (get().ffmpeg) return;

    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    const { toBlobURL } = await import('@ffmpeg/util');

    const ffmpeg = new FFmpeg();

    ffmpeg.on('progress', ({ progress }) => {
      get().setProgress(progress * 100);
    });

    const baseURL =
      'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(
        `${baseURL}/ffmpeg-core.wasm`,
        'application/wasm',
      ),
    });

    set({ ffmpeg });
  },

  exportVideo: async () => {
    const { videoUrl, trimStart, trimEnd, overlays, aspectRatio, initFFmpeg } =
      get();
    if (!videoUrl) return null;

    set({ isProcessing: true, progress: 0 });

    try {
      await initFFmpeg();
      const ffmpeg = get().ffmpeg!;
      const inputName = 'input.mp4';

      await ffmpeg.writeFile(inputName, await fetchFile(videoUrl));

      const ratioMap: Record<AspectRatio, string> = {
        '16:9': '1920:1080',
        '9:16': '1080:1920',
        '1:1': '1080:1080',
      };

      const [w, h] = ratioMap[aspectRatio].split(':').map(Number);

      let filterComplex = `[0:v]trim=start=${trimStart}:end=${trimEnd},setpts=PTS-STARTPTS[v0];`;

      overlays.forEach((overlay, i) => {
        filterComplex += `[v${i}][0:v]overlay=${overlay.x}:${overlay.y}:enable='between(t,${overlay.start},${overlay.end})'[v${
          i + 1
        }];`;
      });

      filterComplex += `[v${overlays.length}]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2[final]`;

      await ffmpeg.exec([
        '-i',
        inputName,
        '-filter_complex',
        filterComplex,
        '-map',
        '[final]',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        'output.mp4',
      ]);

      const data = (await ffmpeg.readFile('output.mp4')) as any;
      const uint8Array = new Uint8Array(
        'buffer' in data ? data.buffer : data,
      );
      const blob = new Blob([uint8Array], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      set({ isProcessing: false });
      return url;
    } catch (error) {
      console.error(error);
      set({ isProcessing: false });
      return null;
    }
  },
}));
