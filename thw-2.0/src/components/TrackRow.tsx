import type { Track } from "../lib/types";
import { Cover } from "./Cover";

interface TrackRowProps {
  track: Track;
  index: number;
  active?: boolean;
  playing?: boolean;
  onPlay: (index: number) => void;
}

export function TrackRow({ track, index, active, playing, onPlay }: TrackRowProps) {
  return (
    <button
      type="button"
      onClick={() => onPlay(index)}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
        active ? "bg-violet-500/15" : "hover:bg-white/5"
      }`}
    >
      <span className="w-5 text-center font-mono text-[10px] text-white/30">{index + 1}</span>
      <Cover src={track.cover} size={36} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-xs font-bold ${active ? "text-white" : "text-white/75"}`}>{track.title}</span>
        <span className="block truncate text-[10px] text-white/35">{track.artist || "Juice WRLD"}</span>
      </span>
      <span className="font-mono text-[10px] text-white/30">{formatSeconds(track.duration)}</span>
      <i className={`fas ${playing ? "fa-volume-up text-violet-300" : "fa-play text-white/25"} w-4 text-center text-[10px]`} aria-hidden="true" />
    </button>
  );
}

function formatSeconds(seconds?: number): string {
  if (!seconds || !isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
