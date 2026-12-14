import type { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  className?: string;
  title?: string;
  eyebrow?: string;
}

export function Panel({ children, className = "", title, eyebrow }: PanelProps) {
  return (
    <section className={`thw-glass rounded-2xl p-5 ${className}`}>
      {(eyebrow || title) && (
        <header className="mb-4">
          {eyebrow && <p className="thw-eyebrow">{eyebrow}</p>}
          {title && <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>}
        </header>
      )}
      {children}
    </section>
  );
}
