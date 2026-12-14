import type { Track } from "../lib/types";
import { Cover } from "./Cover";

interface PlayerBarProps {
  track?: Track | null;
  playing: boolean;
  progress: number;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onLyrics?: () => void;
}

export function PlayerBar({ track, playing, progress, onPlayPause, onNext, onPrev, onLyrics }: PlayerBarProps) {
  return (
    <footer className="thw-glass flex h-20 shrink-0 items-center gap-4 rounded-t-2xl px-5">
      <div className="flex w-64 min-w-0 items-center gap-3">
        <Cover src={track?.cover} size={52} rounded="md" />
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-white">{track?.title ?? "Nothing playing"}</p>
          <p className="truncate text-[11px] text-white/40">{track?.artist ?? "Pick a track from the vault"}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center gap-2">
        <div className="flex items-center gap-5">
          <button type="button" onClick={onPrev} aria-label="Previous" className="text-white/50 hover:text-white"><i className="fas fa-step-backward text-sm" /></button>
          <button type="button" onClick={onPlayPause} aria-label={playing ? "Pause" : "Play"} className="grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"><i className={`fas ${playing ? "fa-pause" : "fa-play"} text-sm`} /></button>
          <button type="button" onClick={onNext} aria-label="Next" className="text-white/50 hover:text-white"><i className="fas fa-step-forward text-sm" /></button>
        </div>
        <div className="h-1 w-full max-w-2xl overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" style={{ transform: `scaleX(${progress})`, transformOrigin: "left" }} />
        </div>
      </div>

      <div className="flex w-64 justify-end gap-2">
        {onLyrics && (
          <button type="button" onClick={onLyrics} aria-label="Synced lyrics" className="grid h-9 w-9 place-items-center rounded-lg text-white/45 hover:bg-white/10 hover:text-white"><i className="fas fa-quote-left text-sm" /></button>
        )}
      </div>
    </footer>
  );
}
