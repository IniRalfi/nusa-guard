"use client";

import {
  Activity,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  PanelRightClose,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldBan,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type {
  CommentItem,
  PredictionLabel,
  PredictResponse,
} from "@/types/moderation";

interface AiInspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  latestPrediction: PredictResponse | null;
  quarantinedComments: CommentItem[];
  stats: {
    total: number;
    passed: number;
    blocked: number;
  };
  isSubmitting: boolean;
  exportDatasetUrl: string;
  onSimulateComment: (author: string, text: string) => Promise<void>;
  onInspectQuarantinedComment: (comment: CommentItem) => Promise<void>;
  onRelabelComment: (commentId: string, newLabel: PredictionLabel) => void;
  onRestoreComment: (commentId: string) => void;
  onDeleteQuarantinedComment: (commentId: string) => void;
}

const PROBABILITY_ROWS: {
  key: PredictionLabel;
  label: string;
  barClass: string;
  textClass: string;
}[] = [
  {
    key: "aman",
    label: "Aman (Publik)",
    barClass: "bg-[#2391FF]",
    textClass: "text-[#2391FF]",
  },
  {
    key: "spam",
    label: "Spam / Promosi",
    barClass: "bg-[#FFCD54]",
    textClass: "text-amber-700",
  },
  {
    key: "hate_speech",
    label: "Hate Speech",
    barClass: "bg-[#F70063]",
    textClass: "text-[#F70063]",
  },
];

const SIMULATOR_PRESETS = [
  {
    id: "aman",
    label: "Contoh Aman",
    text: "Semangat terus bang, konten beritanya selalu mengedukasi dan berimbang.",
  },
  {
    id: "spam",
    label: "Contoh Spam",
    text: "Slot gacor hari ini pasti maxwin, daftar sekarang di situsjudi bonus 100%!",
  },
  {
    id: "hate_speech",
    label: "Contoh Hate Speech",
    text: "Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!",
  },
] as const;

export function AiInspectorDrawer({
  isOpen,
  onClose,
  latestPrediction,
  quarantinedComments,
  stats,
  isSubmitting,
  exportDatasetUrl,
  onSimulateComment,
  onInspectQuarantinedComment,
  onRelabelComment,
  onRestoreComment,
  onDeleteQuarantinedComment,
}: AiInspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<"inspector" | "quarantine">(
    "inspector"
  );
  const [simText, setSimText] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSimSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!simText.trim() || isSubmitting) return;
    await onSimulateComment("Simulator_User", simText);
    setSimText("");
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/20 lg:bg-slate-900/10"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="NusaGuard AI Inspector Drawer"
        aria-hidden={!isOpen}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              NusaGuard AI Inspector
            </h2>
            <p className="text-xs text-slate-500">
              Simulasi praproses NLP &amp; karantina komentar
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            aria-label="Tutup panel samping"
          >
            <PanelRightClose className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        <div className="flex gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("inspector")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "inspector"
                ? "bg-[#2391FF] text-white"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            Pipeline Inspector
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("quarantine")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "quarantine"
                ? "bg-[#F70063] text-white"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <span>Karantina</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                activeTab === "quarantine"
                  ? "bg-white text-[#F70063]"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {quarantinedComments.length}
            </span>
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {activeTab === "inspector" ? (
            <>
              <form
                onSubmit={handleSimSubmit}
                className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
              >
                <div className="flex flex-wrap gap-1.5">
                  {SIMULATOR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSimText(preset.text)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#2391FF] hover:text-[#2391FF]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={simText}
                    onChange={(e) => setSimText(e.target.value)}
                    placeholder="Uji teks komentar di sini..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2391FF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!simText.trim() || isSubmitting}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2391FF] px-3 py-2 text-xs font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Uji</span>
                  </button>
                </div>
              </form>

              {!latestPrediction ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                  <Activity className="mx-auto mb-2 h-6 w-6 text-slate-400" />
                  <p className="text-xs font-medium text-slate-700">
                    Belum ada komentar yang dianalisis.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Kirim komentar dari artikel atau pilih preset di atas untuk
                    melihat hasil pipeline.
                  </p>
                </div>
              ) : (
                <>
                  <DecisionBanner prediction={latestPrediction} />

                  {latestPrediction.explanation && (
                    <ExplanationCard
                      explanation={latestPrediction.explanation}
                    />
                  )}

                  <div className="space-y-3">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-slate-500">
                        Teks Mentah (Raw)
                      </span>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700 break-words">
                        {latestPrediction.raw_text}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1 block text-xs font-medium text-slate-500">
                        Teks Ternormalisasi (Clean)
                      </span>
                      <div className="rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs leading-relaxed text-slate-900 break-words">
                        {latestPrediction.clean_text || "(kosong)"}
                      </div>

                      {latestPrediction.explanation && (
                        <PreprocessingDiff
                          explanation={latestPrediction.explanation}
                        />
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
                    <span className="block text-xs font-medium text-slate-500">
                      Distribusi Probabilitas
                    </span>
                    {PROBABILITY_ROWS.map((row) => {
                      const value =
                        latestPrediction.probabilities[row.key] ?? 0;
                      const pct = Math.round(value * 100);
                      return (
                        <div key={row.key}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-700">
                              {row.label}
                            </span>
                            <span className={`font-semibold ${row.textClass}`}>
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-center">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-sm font-semibold text-slate-900">
                    {stats.total}
                  </div>
                  <div className="text-[11px] text-slate-500">Total</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-sm font-semibold text-[#2391FF]">
                    {stats.passed}
                  </div>
                  <div className="text-[11px] text-slate-500">Lolos</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-sm font-semibold text-[#F70063]">
                    {stats.blocked}
                  </div>
                  <div className="text-[11px] text-slate-500">Karantina</div>
                </div>
              </div>
            </>
          ) : quarantinedComments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
              <p className="text-xs font-medium text-slate-700">
                Karantina moderasi masih kosong.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Komentar yang terdeteksi sebagai Spam atau Hate Speech akan
                ditahan di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs text-slate-600">
                  Koreksi label untuk data latih baru
                </span>
                <a
                  href={exportDatasetUrl}
                  download="nusaguard_training_data.csv"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2391FF] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-600"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV Data Latih</span>
                </a>
              </div>

              {quarantinedComments.map((comment) => {
                const isSpam = comment.label === "spam";
                const confidencePct = Math.round(comment.confidence * 100);

                return (
                  <div
                    key={comment.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-900">
                          {comment.author}
                        </span>
                        {comment.humanLabel && (
                          <span className="rounded bg-[#FFF83F] px-1.5 py-0.5 text-[10px] font-medium text-slate-900">
                            Dikoreksi
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          isSpam
                            ? "bg-[#FFCD54] text-slate-900"
                            : "bg-[#F70063] text-white"
                        }`}
                      >
                        {isSpam ? "SPAM" : "HATE SPEECH"} · {confidencePct}%
                      </span>
                    </div>

                    <p className="mb-3 text-xs leading-relaxed text-slate-700">
                      {comment.text}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={async () => {
                            await onInspectQuarantinedComment(comment);
                            setActiveTab("inspector");
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#2391FF] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-blue-600 disabled:bg-slate-300"
                        >
                          <Activity className="h-3 w-3" />
                          <span>Lihat Pipeline</span>
                        </button>

                        <select
                          aria-label="Koreksi label komentar karantina"
                          value={comment.label}
                          onChange={(e) =>
                            onRelabelComment(
                              comment.id,
                              e.target.value as PredictionLabel
                            )
                          }
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-[#2391FF] focus:outline-none"
                        >
                          <option value="aman">Label: Aman</option>
                          <option value="spam">Label: Spam</option>
                          <option value="hate_speech">Label: Hate Speech</option>
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onDeleteQuarantinedComment(comment.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-[#F70063] hover:text-[#F70063]"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRestoreComment(comment.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Pulihkan ke Publik</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function DecisionBanner({ prediction }: { prediction: PredictResponse }) {
  const isAman = prediction.label === "aman";
  const isSpam = prediction.label === "spam";

  const bannerClass = isAman
    ? "bg-[#2391FF] text-white"
    : isSpam
      ? "bg-[#FFCD54] text-slate-900"
      : "bg-[#F70063] text-white";

  const title = isAman
    ? "Lolos ke Publik"
    : isSpam
      ? "Ditahan: Spam"
      : "Diblokir: Hate Speech";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 ${bannerClass}`}
    >
      <div className="flex items-center gap-2">
        {isAman ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : isSpam ? (
          <ShieldAlert className="h-4 w-4" />
        ) : (
          <ShieldBan className="h-4 w-4" />
        )}
        <span className="text-xs font-semibold">{title}</span>
      </div>

      <span className="inline-flex items-center gap-1 rounded bg-black/10 px-2 py-0.5 text-[11px] font-medium">
        <Clock className="h-3 w-3" />
        {prediction.latency_ms.toFixed(1)} ms
      </span>
    </div>
  );
}

function ExplanationCard({
  explanation,
}: {
  explanation: NonNullable<PredictResponse["explanation"]>;
}) {
  const engineLabel =
    explanation.engine_mode === "ml_model"
      ? "ML Model (.joblib)"
      : "Rule-Based Fallback";
  const marginPct = Math.round(explanation.confidence_margin * 100);

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600">
          Alasan Klasifikasi
        </span>
        <div className="flex items-center gap-1.5">
          {explanation.needs_review && (
            <span className="rounded bg-[#FFCD54] px-1.5 py-0.5 text-[10px] font-medium text-slate-900">
              Perlu Tinjauan Admin
            </span>
          )}
          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-slate-200">
            {engineLabel} · {explanation.token_count} token
          </span>
        </div>
      </div>

      <ul className="space-y-1 text-xs leading-relaxed text-slate-700">
        {explanation.reasons.map((reason, idx) => (
          <li key={idx}>{reason}</li>
        ))}
      </ul>

      {explanation.matched_triggers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] text-slate-500">Pemicu:</span>
          {explanation.matched_triggers.map((trigger) => (
            <span
              key={trigger}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-800"
            >
              {trigger}
            </span>
          ))}
        </div>
      )}

      <p className="text-[11px] text-slate-500">
        Margin keyakinan terhadap kelas berikutnya: +{marginPct}%
      </p>
    </div>
  );
}

function PreprocessingDiff({
  explanation,
}: {
  explanation: NonNullable<PredictResponse["explanation"]>;
}) {
  const hasChanges =
    explanation.leetspeak_fixes.length > 0 ||
    explanation.slang_fixes.length > 0 ||
    explanation.removed_urls.length > 0 ||
    explanation.removed_mentions.length > 0;

  if (!hasChanges) {
    return (
      <p className="mt-1.5 text-[11px] text-slate-400">
        Tidak ada singkatan, leetspeak, atau tautan yang perlu dinormalisasi.
      </p>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {explanation.leetspeak_fixes.map((item, idx) => (
        <span
          key={`leet-${idx}`}
          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
        >
          {item.original} → {item.normalized}
        </span>
      ))}
      {explanation.slang_fixes.map((item, idx) => (
        <span
          key={`slang-${idx}`}
          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
        >
          {item.original} → {item.normalized}
        </span>
      ))}
      {explanation.removed_urls.map((url, idx) => (
        <span
          key={`url-${idx}`}
          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500"
        >
          URL dihapus: {url}
        </span>
      ))}
      {explanation.removed_mentions.map((mention, idx) => (
        <span
          key={`mention-${idx}`}
          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500"
        >
          Mention dihapus: {mention}
        </span>
      ))}
    </div>
  );
}
