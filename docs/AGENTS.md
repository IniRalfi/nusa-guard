# AGENTS.md — NusaGuard AI Moderator (KabarKhatulistiwa.id)

Dokumen ini adalah panduan wajib bagi AI Coding Agent (Cursor, Windsurf, Cline, Claude Code, dll.) saat mengembangkan, memodifikasi, atau melakukan *debugging* pada repositori **NusaGuard** (`nusaguard-nlp`).

---

## 1. Identitas & Konteks Proyek
* **Nama Engine AI:** NusaGuard (Sistem Moderasi Konten & Filter Spam Komunitas Berbahasa Indonesia).
* **Nama Portal Simulasi:** KabarKhatulistiwa.id (*"Moderated by NusaGuard AI"*).
* **Tujuan:** Prototipe aplikasi web portal berita dengan moderasi komentar *real-time* yang adaptif terhadap bahasa tidak baku, singkatan, dan *typo* (label: `aman`, `spam`, `hate_speech`).

---

## 2. Mandatory Tooling: Graphify Workflow
Sebelum membuat perubahan struktural besar, melakukan *refactoring*, atau menghubungkan komponen lintas-layanan (*frontend* $\leftrightarrow$ *backend*), Agent **WAJIB** menggunakan tools **Graphify** untuk memetakan dan memverifikasi *dependency graph* kode:

1. **Inisialisasi & Pemetaan Awal:**
   * Jalankan pemindaian Graphify pada direktori `backend/` dan `frontend/src/` untuk membangun peta relasi antar-modul (`main.py` $\rightarrow$ `predictor.py` $\rightarrow$ `preprocessing.py`, serta hierarki komponen Next.js).
2. **Analisis Dampak (*Impact Analysis*):**
   * Sebelum mengubah skema tipe di `frontend/src/types/moderation.ts` atau *payload* di `backend/main.py`, periksa graf ketergantungan menggunakan Graphify agar tidak ada *broken contract* antara FastAPI dan Next.js.
3. **Verifikasi Pasca-Implementasi:**
   * Setelah menambahkan komponen baru atau mengintegrasikan model `.joblib` / IndoBERT, perbarui graf Graphify untuk memastikan tidak ada *circular dependency*, *dead code*, atau *orphan components*.

---

## 3. Tech Stack & Batasan Ketat (Strict Constraints)

### Backend (`/backend`)
* **Bahasa & Framework:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2.
* **ML & NLP:** Scikit-Learn, Joblib, Pandas (opsional: Transformers/PyTorch jika memakai IndoBERT).
* **Aturan Penting:**
  * JANGAN gunakan Streamlit atau Gradio.
  * Server wajib memiliki *fallback mode* (*rule-based heuristic*) jika file model biner (`backend/models/model_pipeline.joblib`) belum tersedia, sehingga API tetap mengembalikan HTTP 200 dengan struktur JSON yang valid.
  * Praproses teks (`preprocessing.py`) harus terpisah dari *routing* (`main.py`) agar dapat diimpor ulang dengan mudah.

### Frontend (`/frontend`)
* **Runtime & Package Manager:** **Bun** (`bun install`, `bun run dev`, `bun run build`). JANGAN gunakan `npm` atau `yarn`.
* **Framework:** Next.js (App Router), TypeScript (Strict Mode), Tailwind CSS.
* **Ikon & UI:** `lucide-react` untuk ikonografi bersih bergaya editorial berita.
* **Aturan Penting:**
  * Pertahankan tata letak *Split-Screen*: Artikel Berita & Kolom Diskusi **KabarKhatulistiwa.id** di sisi kiri, dan panel *sticky* **NusaGuard Pipeline Inspector** di sisi kanan.
  * Selalu baca URL API dari `process.env.NEXT_PUBLIC_API_URL` dengan fallback ke `http://localhost:8000`.

---

## 4. Kontrak API & Label (Tidak Boleh Diubah)

Seluruh kode backend dan frontend harus mematuhi skema berikut tanpa pengecualian:

* **Label Klasifikasi:** Hanya 3 string persis: `"aman"`, `"spam"`, `"hate_speech"`.
* **Endpoint Prediksi:** `POST /api/predict`
  * **Input:** `{ "author": string, "text": string }`
  * **Output:**
    ```json
    {
      "raw_text": "string",
      "clean_text": "string",
      "label": "aman | spam | hate_speech",
      "confidence": 0.94,
      "probabilities": {
        "hate_speech": 0.94,
        "spam": 0.04,
        "aman": 0.02
      },
      "latency_ms": 12.5
    }
    ```
* **Endpoint Health Check:** `GET /api/health`
  * **Output:** `{ "status": "ok", "model_loaded": boolean, "mode": string }`

---

## 5. Standar Kualitas Kode & Gaya Penulisan
1. **TypeScript:** Hindari penggunaan `any`. Definisikan semua *interface* API dan state komentar di `frontend/src/types/moderation.ts`.
2. **Modularitas Komponen:** Pecah UI menjadi komponen kecil di `frontend/src/components/` (`Navbar.tsx`, `ArticleView.tsx`, `CommentForm.tsx`, `CommentTabs.tsx`, `PipelineInspector.tsx`). Jangan menumpuk seluruh logika UI di dalam `page.tsx`.
3. **Bahasa Antarmuka (UI Copy):** Gunakan Bahasa Indonesia yang natural dan profesional untuk seluruh teks tampilan portal berita **KabarKhatulistiwa.id** serta label pada panel **NusaGuard**.
4. **Error Handling:** Frontend wajib menangani kondisi ketika server FastAPI di VPS sedang *offline* atau lambat dengan menampilkan pesan status yang informatif pada badge *Navbar* dan *toast notification*, bukan *crash* aplikasi.

---

## 6. Perintah Eksekusi Lokal (Untuk Verifikasi Agent)
Setiap kali selesai menulis atau mengubah kode, Agent dapat memverifikasi hasil kerjanya dengan perintah berikut:

* **Menjalankan Backend FastAPI:**
  ```bash
  cd backend && uvicorn main:app --reload --port 8000
  ```
* **Menjalankan Frontend Next.js (Bun):**
  ```bash
  cd frontend && bun run dev
  ```
* **Type-Check & Lint Frontend:**
  ```bash
  cd frontend && bun run build
  ```