export interface TabItem<T extends string> {
  id: T;
  label: string;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({ items, active, onChange }: TabsProps<T>) {
  return (
    <div className="flex gap-1 rounded-xl bg-black/25 p-1" role="tablist">
      {items.map((item) => {
        const on = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(item.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              on ? "bg-violet-500/20 text-white shadow-glass" : "text-white/45 hover:text-white/70"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
