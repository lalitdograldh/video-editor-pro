// src/components/TextOverlayEditor.tsx
import React from 'react';
import { Type, Trash2 } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';

export const TextOverlayEditor: React.FC = () => {
  const { overlays, addOverlay, updateOverlay, deleteOverlay } =
    useEditorStore();

  return (
    <div className="space-y-4">
      <button
        onClick={addOverlay}
        className="flex items-center gap-2 text-green-400 hover:text-green-300"
      >
        <Type size={20} /> Add Text Overlay
      </button>

      {overlays.map((overlay) => (
        <div
          key={overlay.id}
          className="p-4 bg-gray-800 rounded-xl space-y-3"
        >
          <input
            value={overlay.text}
            onChange={(e) =>
              updateOverlay(overlay.id, { text: e.target.value })
            }
            placeholder="Text content"
            className="w-full p-2 bg-gray-700 rounded text-white"
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <input
              type="range"
              min="10"
              max="90"
              value={overlay.x}
              onChange={(e) =>
                updateOverlay(overlay.id, { x: +e.target.value })
              }
              className="range range-xs"
            />
            <input
              type="range"
              min="10"
              max="90"
              value={overlay.y}
              onChange={(e) =>
                updateOverlay(overlay.id, { y: +e.target.value })
              }
              className="range range-xs"
            />
            <input
              type="range"
              min="12"
              max="72"
              value={overlay.fontSize}
              onChange={(e) =>
                updateOverlay(overlay.id, { fontSize: +e.target.value })
              }
              className="range range-xs"
            />
            <select
              value={overlay.color}
              onChange={(e) =>
                updateOverlay(overlay.id, { color: e.target.value })
              }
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
