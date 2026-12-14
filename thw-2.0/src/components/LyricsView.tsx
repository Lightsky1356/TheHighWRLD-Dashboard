export interface LyricLine {
  t: number;
  text: string;
}

interface LyricsViewProps {
  lines: LyricLine[];
  currentTime: number;
  accent: string;
  onSeek?: (time: number) => void;
}

const GAP = 6;

export function LyricsView({ lines, currentTime, accent, onSeek }: LyricsViewProps) {
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].t <= currentTime + 0.12) active = i;
    else break;
  }
  const start = active >= 0 ? lines[active].t : 0;
  const end = active >= 0 && lines[active + 1] ? lines[active + 1].t : start + 4;
  const fill = active < 0 ? 0 : Math.min(1, Math.max(0, (currentTime - start) / Math.max(0.2, end - start)));

  return (
    <div className="thw-lyrics" style={{ ["--lyric-accent" as string]: accent }}>
      {lines.map((line, index) => {
        const gapBefore = index > 0 && line.t - lines[index - 1].t >= GAP;
        const interludeOn = gapBefore && currentTime > lines[index - 1].t + 1 && currentTime < line.t - 0.5;
        const isActive = index === active;
        return (
          <div key={`${line.t}-${index}`}>
            {gapBefore && (
              <div className={`thw-interlude ${interludeOn ? "is-on" : ""}`} aria-hidden="true">
                <span /><span /><span />
              </div>
            )}
            <div
              className={`thw-lyric ${isActive ? "is-active" : ""}`}
              style={isActive ? ({ ["--lyric-fill" as string]: `${(1 - fill) * 100}%` } as React.CSSProperties) : undefined}
              onClick={onSeek ? () => onSeek(line.t) : undefined}
            >
              {line.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}
