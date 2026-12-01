"use client";

import { AlertCircle, CheckCircle2, ShieldAlert, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AiInspectorDrawer } from "@/components/AiInspectorDrawer";
import { FeedSidebar } from "@/components/FeedSidebar";
import { Navbar } from "@/components/Navbar";
import { PostCard } from "@/components/PostCard";
import { RightRail } from "@/components/RightRail";
import { INITIAL_COMMENTS, NEWS_POSTS } from "@/data/posts";
import type {
  ApiConnectionStatus,
  CommentItem,
  HealthResponse,
  PredictionLabel,
  PredictResponse,
} from "@/types/moderation";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface ToastState {
  type: "aman" | "spam" | "hate_speech" | "error";
  message: string;
}

export default function HomePage() {
  const [connectionStatus, setConnectionStatus] = useState<ApiConnectionStatus>("checking");
  const [healthInfo, setHealthInfo] = useState<HealthResponse | null>(null);

  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [expandedPostId, setExpandedPostId] = useState<string>(NEWS_POSTS[0].id);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [publicComments, setPublicComments] = useState<CommentItem[]>(INITIAL_COMMENTS);
  const [quarantinedComments, setQuarantinedComments] = useState<CommentItem[]>([]);
  const [latestPrediction, setLatestPrediction] = useState<PredictResponse | null>(null);

  const [submittedCount, setSubmittedCount] = useState(0);
  const [passedCount, setPassedCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fetchHealthStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: HealthResponse = await response.json();
      setHealthInfo(data);
      setConnectionStatus("online");
    } catch {
      setHealthInfo(null);
      setConnectionStatus("offline");
    }
  }, []);

  const handleRetryHealth = useCallback(() => {
    setConnectionStatus("checking");
    void fetchHealthStatus();
  }, [fetchHealthStatus]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/health`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then((data) => {
        if (!active) return;
        setHealthInfo(data);
        setConnectionStatus("online");
      })
      .catch(() => {
        if (!active) return;
        setHealthInfo(null);
        setConnectionStatus("offline");
      });

    fetch(`${API_BASE_URL}/api/comments`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{
          comments: (CommentItem & { status?: "public" | "quarantined" })[];
        }>;
      })
      .then(({ comments }) => {
        if (!active || !Array.isArray(comments)) return;
        setPublicComments(comments.filter((item) => item.status !== "quarantined"));
        setQuarantinedComments(comments.filter((item) => item.status === "quarantined"));
      })
      .catch(() => {
        // Keep initial fallback comments when backend is offline
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const submitCommentForPost = async (
    postId: string,
    rawAuthor: string,
    rawText: string,
    openDrawerAfter = true
  ): Promise<boolean> => {
    const trimmedText = rawText.trim();
    const trimmedAuthor = rawAuthor.trim() || "Pengunjung_Anonim";
    if (!trimmedText) return false;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: trimmedAuthor,
          text: trimmedText,
          post_id: postId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server mengembalikan status ${response.status}`);
      }

      const data: PredictResponse = await response.json();
      setLatestPrediction(data);
      setConnectionStatus("online");

      const newComment: CommentItem = {
        id: data.comment_id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        postId,
        author: trimmedAuthor,
        text: data.raw_text,
        cleanText: data.clean_text,
        label: data.label,
        confidence: data.confidence,
        timestamp: "Baru saja",
      };

      setSubmittedCount((prev) => prev + 1);

      if (data.label === "aman") {
        setPublicComments((prev) => [newComment, ...prev]);
        setPassedCount((prev) => prev + 1);
        setToast({
          type: "aman",
          message: "Komentar lolos moderasi dan tayang di feed publik.",
        });
      } else {
        setQuarantinedComments((prev) => [newComment, ...prev]);
        setBlockedCount((prev) => prev + 1);
        setToast({
          type: data.label,
          message:
            data.label === "spam"
              ? "Komentar terdeteksi SPAM dan masuk ke Karantina AI."
              : "Komentar terdeteksi HATE SPEECH dan diblokir ke Karantina AI.",
        });
      }

      if (openDrawerAfter) {
        setIsDrawerOpen(true);
      }
      return true;
    } catch {
      setConnectionStatus("offline");
      setToast({
        type: "error",
        message:
          "Gagal terhubung ke server NusaGuard AI. Pastikan backend FastAPI berjalan di port 8000.",
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreComment = async (commentId: string) => {
    const target = quarantinedComments.find((item) => item.id === commentId);
    if (!target) return;

    try {
      await fetch(`${API_BASE_URL}/api/comments/${commentId}/restore`, {
        method: "PATCH",
      });
    } catch {
      // Optimistic fallback if offline
    }

    setQuarantinedComments((prev) => prev.filter((item) => item.id !== commentId));
    setPublicComments((prev) => [{ ...target, restoredByAdmin: true }, ...prev]);
    setToast({
      type: "aman",
      message: `Komentar dari ${target.author} dipulihkan ke feed publik.`,
    });
  };

  const handleInspectQuarantinedComment = async (comment: CommentItem) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: comment.author,
          text: comment.text,
          post_id: comment.postId,
          save: false,
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: PredictResponse = await response.json();
      setLatestPrediction(data);
    } catch {
      setToast({
        type: "error",
        message: "Gagal memuat detail pipeline dari server NusaGuard AI.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRelabelComment = async (
    commentId: string,
    newLabel: PredictionLabel
  ) => {
    const existing =
      publicComments.find((item) => item.id === commentId) ??
      quarantinedComments.find((item) => item.id === commentId);
    if (!existing) return;

    try {
      await fetch(`${API_BASE_URL}/api/comments/${commentId}/label`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel }),
      });
    } catch {
      // Optimistic fallback if offline
    }

    const updated: CommentItem = {
      ...existing,
      label: newLabel,
      humanLabel: newLabel,
      restoredByAdmin: newLabel === "aman",
    };

    if (newLabel === "aman") {
      setQuarantinedComments((prev) =>
        prev.filter((item) => item.id !== commentId)
      );
      setPublicComments((prev) => [
        updated,
        ...prev.filter((item) => item.id !== commentId),
      ]);
    } else {
      setPublicComments((prev) => prev.filter((item) => item.id !== commentId));
      setQuarantinedComments((prev) => [
        updated,
        ...prev.filter((item) => item.id !== commentId),
      ]);
    }

    setToast({
      type: newLabel,
      message: `Label komentar dikoreksi menjadi '${newLabel}' untuk persiapan data latih.`,
    });
  };

  const handleDeletePublicComment = async (commentId: string) => {
    try {
      await fetch(`${API_BASE_URL}/api/comments/${commentId}`, {
        method: "DELETE",
      });
    } catch {
      // Optimistic fallback if offline
    }
    setPublicComments((prev) => prev.filter((item) => item.id !== commentId));
    setToast({
      type: "aman",
      message: "Komentar publik berhasil dihapus.",
    });
  };

  const handleDeleteQuarantinedComment = async (commentId: string) => {
    try {
      await fetch(`${API_BASE_URL}/api/comments/${commentId}`, {
        method: "DELETE",
      });
    } catch {
      // Optimistic fallback if offline
    }
    setQuarantinedComments((prev) => prev.filter((item) => item.id !== commentId));
    setToast({
      type: "aman",
      message: "Komentar dari karantina berhasil dihapus permanen.",
    });
  };

  const filteredPosts = useMemo(() => {
    if (selectedCategory === "Semua") return NEWS_POSTS;
    return NEWS_POSTS.filter((post) => post.category === selectedCategory);
  }, [selectedCategory]);

  const sessionStats = useMemo(
    () => ({
      total: submittedCount,
      passed: passedCount,
      blocked: blockedCount,
    }),
    [submittedCount, passedCount, blockedCount]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        connectionStatus={connectionStatus}
        healthInfo={healthInfo}
        quarantineCount={quarantinedComments.length}
        isDrawerOpen={isDrawerOpen}
        onRetryHealth={handleRetryHealth}
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
      />

      {toast && (
        <div className="fixed right-4 bottom-4 z-40 max-w-md">
          <div
            className={`flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg ${
              toast.type === "aman"
                ? "bg-[#2391FF] text-white"
                : toast.type === "spam"
                  ? "bg-[#FFCD54] text-slate-900"
                  : "bg-[#F70063] text-white"
            }`}
          >
            {toast.type === "aman" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : toast.type === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div className="space-y-1">
              <p className="text-xs font-medium leading-relaxed sm:text-sm">{toast.message}</p>
              {toast.type !== "error" && !isDrawerOpen && (
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="text-xs font-semibold underline underline-offset-2"
                >
                  Buka Inspector AI
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-auto rounded p-0.5 opacity-80 hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="hidden lg:sticky lg:top-20 lg:col-span-3 lg:block">
            <FeedSidebar
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onOpenDrawer={() => setIsDrawerOpen(true)}
            />
          </div>

          <section className="space-y-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h1 className="text-base font-semibold text-slate-900">
                  Berita &amp; Diskusi Terbaru
                </h1>
                <p className="text-xs text-slate-500">
                  Pilih artikel untuk membaca atau mengirim komentar.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {filteredPosts.length} artikel
              </span>
            </div>

            {filteredPosts.map((post, idx) => (
              <PostCard
                key={post.id}
                post={post}
                comments={publicComments.filter((c) => c.postId === post.id)}
                isFirst={idx === 0}
                isExpanded={expandedPostId === post.id}
                isSubmitting={isSubmitting}
                onToggleExpand={() =>
                  setExpandedPostId((prev) => (prev === post.id ? "" : post.id))
                }
                onSubmitComment={(postId, author, text) =>
                  submitCommentForPost(postId, author, text, true)
                }
                onRelabelComment={handleRelabelComment}
                onDeleteComment={handleDeletePublicComment}
                onOpenDrawer={() => setIsDrawerOpen(true)}
              />
            ))}
          </section>

          <div className="lg:sticky lg:top-20 lg:col-span-3">
            <RightRail
              posts={NEWS_POSTS}
              stats={sessionStats}
              onSelectPost={(postId) => {
                setSelectedCategory("Semua");
                setExpandedPostId(postId);
              }}
              onOpenDrawer={() => setIsDrawerOpen(true)}
            />
          </div>
        </div>
      </main>

      <AiInspectorDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        latestPrediction={latestPrediction}
        quarantinedComments={quarantinedComments}
        stats={sessionStats}
        isSubmitting={isSubmitting}
        exportDatasetUrl={`${API_BASE_URL}/api/dataset/export`}
        onSimulateComment={async (author, text) => {
          await submitCommentForPost(expandedPostId || NEWS_POSTS[0].id, author, text, true);
        }}
        onInspectQuarantinedComment={handleInspectQuarantinedComment}
        onRelabelComment={handleRelabelComment}
        onRestoreComment={handleRestoreComment}
        onDeleteQuarantinedComment={handleDeleteQuarantinedComment}
      />
    </div>
  );
}
