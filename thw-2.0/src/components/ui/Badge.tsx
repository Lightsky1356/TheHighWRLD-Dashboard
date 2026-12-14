import type { ReactNode } from "react";

export function Badge({ children, tone = "purple" }: { children: ReactNode; tone?: "purple" | "gold" | "cyan" }) {
  const tones = {
    purple: "border-violet-400/30 bg-violet-400/10 text-violet-200",
    gold: "border-amber-300/30 bg-amber-300/10 text-amber-200",
    cyan: "border-cyan-300/30 bg-cyan-300/10 text-cyan-200",
  };
  return (
    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}
