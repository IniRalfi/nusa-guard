import { Globe, Landmark, Laptop, PanelRightOpen, Wallet } from "lucide-react";

interface FeedSidebarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  onOpenDrawer: () => void;
}

const CATEGORIES = [
  { id: "Semua", label: "Semua Berita", icon: Globe },
  { id: "Teknologi & AI", label: "Teknologi & AI", icon: Laptop },
  { id: "Ekonomi Digital", label: "Ekonomi Digital", icon: Wallet },
  { id: "Kebijakan Publik", label: "Kebijakan Publik", icon: Landmark },
] as const;

export function FeedSidebar({
  selectedCategory,
  onSelectCategory,
  onOpenDrawer,
}: FeedSidebarProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <h2 className="mb-2 px-2.5 text-xs font-medium text-slate-400">
          Kanal Berita
        </h2>
        <nav className="space-y-1">
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            const isActive = selectedCategory === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#2391FF] text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Moderasi NusaGuard AI
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Komentar yang masuk diperiksa otomatis. Buka panel samping untuk
          melihat teks ternormalisasi, skor probabilitas, dan karantina.
        </p>
        <button
          type="button"
          onClick={onOpenDrawer}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          <PanelRightOpen className="h-3.5 w-3.5 text-[#2391FF]" />
          <span>Buka Panel Inspector</span>
        </button>
      </div>
    </aside>
  );
}
