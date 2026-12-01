export type PredictionLabel = "aman" | "spam" | "hate_speech";

export type Probabilities = Record<PredictionLabel, number>;

export interface PredictRequest {
  author: string;
  text: string;
}

export interface TokenTransform {
  original: string;
  normalized: string;
}

export interface PredictionExplanation {
  engine_mode: string;
  token_count: number;
  removed_urls: string[];
  removed_mentions: string[];
  leetspeak_fixes: TokenTransform[];
  slang_fixes: TokenTransform[];
  matched_triggers: string[];
  reasons: string[];
  confidence_margin: number;
  needs_review: boolean;
}

export interface PredictResponse {
  comment_id?: string;
  raw_text: string;
  clean_text: string;
  label: PredictionLabel;
  predictedLabel?: PredictionLabel;
  humanLabel?: PredictionLabel | null;
  confidence: number;
  probabilities: Probabilities;
  latency_ms: number;
  explanation?: PredictionExplanation;
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  mode: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  author: string;
  text: string;
  cleanText?: string;
  label: PredictionLabel;
  predictedLabel?: PredictionLabel;
  humanLabel?: PredictionLabel | null;
  confidence: number;
  timestamp: string;
  restoredByAdmin?: boolean;
}

export interface NewsPost {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  paragraphs: string[];
  imageUrl?: string;
  imageAlt?: string;
  author: string;
  authorRole: string;
  publishedAt: string;
  readTime: string;
  likes: number;
}

export type ApiConnectionStatus = "checking" | "online" | "offline";
