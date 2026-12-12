import React from 'react';
import { Pause, Play } from 'lucide-react';

export type SoundtrackTrackMode = 'vocal' | 'instrumental';

interface MusicCircleButtonProps {
  isPlaying: boolean;
  trackMode: SoundtrackTrackMode;
  needsUnlock?: boolean;
  onToggle: () => void;
  className?: string;
}

export const MusicCircleButton: React.FC<MusicCircleButtonProps> = ({
  isPlaying,
  trackMode,
  needsUnlock = false,
  onToggle,
  className = '',
}) => {
  const trackLabel =
    trackMode === 'vocal'
      ? 'Fever (feat. Beyoncé)'
      : 'Fever (2003 Instrumental)';

  const ariaLabel = isPlaying
    ? `Pause ${trackLabel}`
    : `Play ${trackLabel}`;

  return (
    <button
      type="button"
      data-music-toggle="true"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={isPlaying}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`group relative inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#F5B800]/90 bg-[#050706] shadow-[0_0_20px_rgba(245,184,0,0.48),0_4px_14px_rgba(0,0,0,0.8)] transition-all duration-300 hover:scale-110 hover:border-[#FFF8C4] hover:shadow-[0_0_26px_rgba(255,248,196,0.7)] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4] ${className}`}
    >
      {/* Subtle pulsing golden aura ring when playing or awaiting audio unlock */}
      {(isPlaying || needsUnlock) && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-full border border-[#F5B800]/65 ${
            isPlaying ? 'animate-ping [animation-duration:2.6s]' : 'animate-pulse'
          }`}
        />
      )}

      {/* Small 3D Golden Apple icon inside the circular music button */}
      <span className="relative w-full h-full rounded-full overflow-hidden block">
        <img
          src="/apple-touch-icon.png"
          alt=""
          aria-hidden="true"
          className={`w-full h-full object-cover transition-transform duration-500 ${
            isPlaying ? 'scale-105 brightness-110' : 'scale-100 brightness-90'
          }`}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050706]/70 via-transparent to-transparent"
        />
      </span>

      {/* Mini audio state badge at bottom-right of the small apple circle */}
      <span
        aria-hidden="true"
        className="absolute -bottom-1 -right-1 flex items-center justify-center w-[18px] h-[18px] rounded-full border border-[#F5B800] bg-[#0D2B22] shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
      >
        {isPlaying ? (
          <>
            <span className="flex items-end gap-[1.5px] h-2.5 group-hover:hidden">
              <span className="w-[2px] rounded-full bg-[#F5B800] animate-[musicBar_0.9s_ease-in-out_infinite]" />
              <span className="w-[2px] rounded-full bg-[#FFF8C4] animate-[musicBar_0.75s_ease-in-out_0.2s_infinite]" />
              <span className="w-[2px] rounded-full bg-[#F5B800] animate-[musicBar_1.05s_ease-in-out_0.35s_infinite]" />
            </span>
            <Pause className="hidden group-hover:block w-2.5 h-2.5 fill-current text-[#FFF8C4]" />
          </>
        ) : (
          <Play className="w-2.5 h-2.5 fill-current text-[#F5B800] translate-x-[0.5px]" />
        )}
      </span>
    </button>
  );
};
