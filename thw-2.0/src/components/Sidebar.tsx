export interface NavItem {
  id: string;
  label: string;
  icon: string;
  phase?: number;
}

interface SidebarProps {
  groups: { title: string; items: NavItem[] }[];
  active: string;
  onNavigate: (id: string) => void;
  footer?: React.ReactNode;
}

export function Sidebar({ groups, active, onNavigate, footer }: SidebarProps) {
  return (
    <aside className="thw-glass flex min-h-0 flex-col rounded-2xl p-3">
      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto" aria-label="Main">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="thw-eyebrow mb-2 px-2">{group.title}</p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const on = item.id === active;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => item.phase ? undefined : onNavigate(item.id)}
                      disabled={Boolean(item.phase)}
                      title={item.phase ? `Phase ${item.phase}` : undefined}
                      className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        on
                          ? "bg-violet-500/15 text-white"
                          : item.phase
                            ? "text-white/25"
                            : "text-white/55 hover:bg-white/5 hover:text-white/85"
                      }`}
                    >
                      <i className={`fas ${item.icon} w-4 text-center text-[11px] ${on ? "text-violet-300" : "text-white/35"}`} aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                      {item.phase && <span className="ml-auto text-[9px] text-white/20">P{item.phase}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {footer && <div className="mt-3 border-t border-white/10 pt-3">{footer}</div>}
    </aside>
  );
}
