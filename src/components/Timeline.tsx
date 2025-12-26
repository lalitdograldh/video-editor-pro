// src/components/Timeline.tsx
import React, { useCallback, useState } from 'react';
import { useEditorStore } from '../store/editorStore';

export const Timeline: React.FC = () => {
  const { duration, trimStart, trimEnd, setTrim } = useEditorStore();
  const [currentTime, setCurrentTime] = useState(0);

  const handleScrub = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const time = parseFloat(e.target.value);
      setTrim(Math.max(0, trimStart), Math.min(duration, trimEnd));
      setCurrentTime(time);
    },
    [duration, trimStart, trimEnd, setTrim],
  );

  const durationSafe = duration || 1; // avoid NaN when duration is 0

  return (
    <div className="bg-gray-900 p-4 rounded-xl">
      <div className="relative h-12 bg-gray-800 rounded-lg overflow-hidden">
        <div
          className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500"
          style={{
            left: '0%',
            right: `${((durationSafe - trimEnd) / durationSafe) * 100}%`,
          }}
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
          style={{ left: `${(currentTime / durationSafe) * 100}%` }}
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
