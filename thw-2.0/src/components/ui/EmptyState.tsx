import type { ReactNode } from "react";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
      <p className="text-sm font-bold text-white/70">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-5 text-white/40">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
