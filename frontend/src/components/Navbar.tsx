import {
  Newspaper,
  PanelRightOpen,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { ApiConnectionStatus, HealthResponse } from "@/types/moderation";

interface NavbarProps {
  connectionStatus: ApiConnectionStatus;
  healthInfo: HealthResponse | null;
  quarantineCount: number;
  isDrawerOpen: boolean;
  onRetryHealth: () => void;
  onToggleDrawer: () => void;
}

export function Navbar({
  connectionStatus,
  healthInfo,
  quarantineCount,
  isDrawerOpen,
  onRetryHealth,
  onToggleDrawer,
}: NavbarProps) {
  const isOnline = connectionStatus === "online";
  const isOffline = connectionStatus === "offline";

  const modeLabel = healthInfo?.model_loaded
    ? "Model ML Aktif"
    : "Rule-Based Fallback";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2391FF] text-white">
            <Newspaper className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                KabarKhatulistiwa<span className="text-[#2391FF]">.id</span>
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Portal Berita &amp; Diskusi Pembaca
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              isOnline
                ? "border-slate-200 bg-slate-50 text-slate-700"
                : isOffline
                  ? "border-[#F70063] bg-[#F70063] text-white"
                  : "border-[#FFCD54] bg-[#FFCD54] text-slate-900"
            }`}
          >
            {isOnline ? (
              <ShieldCheck className="h-3.5 w-3.5 text-[#2391FF]" />
            ) : isOffline ? (
              <ShieldAlert className="h-3.5 w-3.5 text-white" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-slate-900" />
            )}

            <span>
              {isOnline
                ? `NusaGuard AI · ${modeLabel}`
                : isOffline
                  ? "Backend Terputus"
                  : "Menghubungkan..."}
            </span>
          </div>

          {isOffline && (
            <button
              type="button"
              onClick={onRetryHealth}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Coba Lagi</span>
            </button>
          )}

          <button
            type="button"
            aria-expanded={isDrawerOpen}
            onClick={onToggleDrawer}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-900/15 bg-[#FFF83F] px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-[#FFCD54]"
          >
            <PanelRightOpen className="h-4 w-4 text-slate-900" />
            <span>Inspector AI</span>
            {quarantineCount > 0 && (
              <span className="rounded bg-[#F70063] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {quarantineCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
