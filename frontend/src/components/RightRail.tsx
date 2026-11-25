import { Flame, PanelRightOpen } from "lucide-react";
import type { NewsPost } from "@/types/moderation";

interface RightRailProps {
  posts: NewsPost[];
  stats: {
    total: number;
    passed: number;
    blocked: number;
  };
  onSelectPost: (postId: string) => void;
  onOpenDrawer: () => void;
}

export function RightRail({
  posts,
  stats,
  onSelectPost,
  onOpenDrawer,
}: RightRailProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-medium text-slate-500">
            Ringkasan Moderasi
          </h2>
          <span className="rounded bg-[#FFF83F] px-1.5 py-0.5 text-[11px] font-medium text-slate-900">
            Sesi Ini
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
            <div className="text-base font-semibold text-slate-900">
              {stats.total}
            </div>
            <div className="text-[11px] text-slate-500">Diperiksa</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
            <div className="text-base font-semibold text-[#2391FF]">
              {stats.passed}
            </div>
            <div className="text-[11px] text-slate-500">Lolos</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
            <div className="text-base font-semibold text-[#F70063]">
              {stats.blocked}
            </div>
            <div className="text-[11px] text-slate-500">Karantina</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenDrawer}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2391FF] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-600"
        >
          <PanelRightOpen className="h-3.5 w-3.5" />
          <span>Buka Inspector &amp; Karantina</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-[#F70063]" />
          <h2 className="text-xs font-medium text-slate-500">
            Sorotan Redaksi
          </h2>
        </div>

        <div className="space-y-2.5">
          {posts.map((post, idx) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onSelectPost(post.id)}
              className="group flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-slate-50"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-xs font-medium text-slate-600 group-hover:bg-[#2391FF] group-hover:text-white">
                {idx + 1}
              </span>
              <div>
                <p className="text-xs font-medium leading-snug text-slate-800 group-hover:text-[#2391FF]">
                  {post.title}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {post.category} · {post.readTime}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
