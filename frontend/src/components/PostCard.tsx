"use client";

import {
  CheckCircle2,
  Heart,
  Loader2,
  MessageSquare,
  PanelRightOpen,
  Send,
  Trash2,
  UserCircle2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import type {
  CommentItem,
  NewsPost,
  PredictionLabel,
} from "@/types/moderation";

interface PostCardProps {
  post: NewsPost;
  comments: CommentItem[];
  isFirst: boolean;
  isExpanded: boolean;
  isSubmitting: boolean;
  onToggleExpand: () => void;
  onSubmitComment: (
    postId: string,
    author: string,
    text: string
  ) => Promise<boolean>;
  onRelabelComment: (commentId: string, newLabel: PredictionLabel) => void;
  onDeleteComment: (commentId: string) => void;
  onOpenDrawer: () => void;
}

const QUICK_TEST_PRESETS = [
  {
    id: "aman",
    label: "Contoh Aman",
    author: "Pembaca_Setia",
    text: "Semangat terus bang, konten beritanya selalu mengedukasi dan berimbang.",
  },
  {
    id: "spam",
    label: "Contoh Spam",
    author: "Promo_Kilat",
    text: "Slot gacor hari ini pasti maxwin, daftar sekarang di situsjudi bonus 100%!",
  },
  {
    id: "hate_speech",
    label: "Contoh Hate Speech",
    author: "Budi_Santoso",
    text: "Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!",
  },
] as const;

export function PostCard({
  post,
  comments,
  isFirst,
  isExpanded,
  isSubmitting,
  onToggleExpand,
  onSubmitComment,
  onRelabelComment,
  onDeleteComment,
  onOpenDrawer,
}: PostCardProps) {
  const [liked, setLiked] = useState(false);
  const [author, setAuthor] = useState("Pengunjung_Anonim");
  const [text, setText] = useState("");

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim() || isSubmitting) return;
    const ok = await onSubmitComment(post.id, author, text);
    if (ok) {
      setText("");
    }
  };

  return (
    <article
      id={post.id}
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
              {post.author
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900">
                {post.author}
              </p>
              <p className="text-xs text-slate-500">
                {post.authorRole} · {post.publishedAt}
              </p>
            </div>
          </div>

          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {post.category}
          </span>
        </div>

        <h2
          onClick={onToggleExpand}
          className="cursor-pointer text-lg font-semibold leading-snug text-slate-900 hover:text-[#2391FF] sm:text-xl"
        >
          {post.title}
        </h2>

        {post.imageUrl && (
          <div className="mt-3.5 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.imageUrl}
              alt={post.imageAlt ?? post.title}
              width={1200}
              height={675}
              fetchPriority={isFirst ? "high" : undefined}
              loading={isFirst ? "eager" : "lazy"}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}

        {isExpanded ? (
          <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-700">
            {post.paragraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={idx === 0 ? "font-medium text-slate-900" : undefined}
              >
                {paragraph}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {post.excerpt}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLiked((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                liked
                  ? "bg-[#F70063] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${liked ? "fill-white" : ""}`} />
              <span>{post.likes + (liked ? 1 : 0)}</span>
            </button>

            <button
              type="button"
              onClick={onToggleExpand}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isExpanded
                  ? "bg-[#2391FF] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>
                {isExpanded ? "Tutup Diskusi" : `Diskusi (${comments.length})`}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#2391FF] hover:text-[#2391FF]"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
            <span>Inspector AI</span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-slate-200 bg-slate-50 p-5 sm:p-6">
          <form onSubmit={handleFormSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Nama pengguna"
                aria-label="Nama pengguna"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2391FF] focus:outline-none"
              />
              <div className="sm:col-span-2 flex gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Tulis komentar untuk artikel ini..."
                  aria-label="Isi komentar"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2391FF] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || isSubmitting}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2391FF] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500">Quick-Test:</span>
              {QUICK_TEST_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setAuthor(preset.author);
                    setText(preset.text);
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#2391FF] hover:text-[#2391FF]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </form>

          <div className="mt-5 space-y-2.5">
            <h3 className="text-xs font-medium text-slate-500">
              Komentar Publik ({comments.length})
            </h3>
            {comments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white py-5 text-center text-xs text-slate-500">
                Belum ada komentar publik pada artikel ini.
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-lg border border-slate-200 bg-white p-3.5"
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCircle2 className="h-4 w-4 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-900">
                        {comment.author}
                      </span>
                      {comment.humanLabel ? (
                        <span className="rounded bg-[#FFF83F] px-1.5 py-0.5 text-[10px] font-medium text-slate-900">
                          Koreksi: {comment.humanLabel}
                        </span>
                      ) : comment.restoredByAdmin ? (
                        <span className="rounded bg-[#FFF83F] px-1.5 py-0.5 text-[10px] font-medium text-slate-900">
                          Dipulihkan Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          <CheckCircle2 className="h-3 w-3 text-[#2391FF]" />
                          Aman
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Koreksi label untuk data latih"
                        title="Koreksi label untuk data latih"
                        value={comment.label}
                        onChange={(e) =>
                          onRelabelComment(
                            comment.id,
                            e.target.value as PredictionLabel
                          )
                        }
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 focus:border-[#2391FF] focus:outline-none"
                      >
                        <option value="aman">Label: Aman</option>
                        <option value="spam">Label: Spam</option>
                        <option value="hate_speech">Label: Hate Speech</option>
                      </select>
                      <span className="text-[11px] text-slate-400">
                        {comment.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment.id)}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-[#F70063]"
                        aria-label="Hapus komentar"
                        title="Hapus komentar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {comment.text}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </article>
  );
}
