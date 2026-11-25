# TASKS.md — Rencana Eksekusi NusaGuard (KabarKhatulistiwa.id)

Panduan instruksi bertahap (*step-by-step*) untuk AI Coding Agent dan tim pengembang dalam membangun proyek **NusaGuard AI Moderator** (`nusaguard-nlp`).

> **Catatan untuk Agent:** Sebelum memulai setiap fase besar (Fase 2, 3, dan 4), jalankan pemetaan **Graphify** sesuai aturan di `AGENTS.md` untuk memastikan struktur *dependency* tetap bersih dan tidak melanggar kontrak API.

---

## Fase 1: Inisialisasi Repositori & Fondasi Proyek
- [ ] **Task 1.1 — Struktur Direktori Monorepo**
  - Buat folder utama `nusaguard-nlp` beserta sub-direktori `notebooks/`, `backend/data/`, `backend/models/`, dan `frontend/`.
  - Pastikan file `PRD.md`, `AGENTS.md`, dan `TASKS.md` berada di root direktori.
- [ ] **Task 1.2 — Setup Frontend Next.js dengan Bun**
  - Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS) di dalam folder `frontend/` menggunakan `bun create next-app`.
  - Instal pustaka ikon `lucide-react` menggunakan `bun add lucide-react`.
  - Buat file `.env.local` berisi `NEXT_PUBLIC_API_URL=http://localhost:8000`.
- [ ] **Task 1.3 — Setup Lingkungan Backend Python**
  - Buat `backend/requirements.txt` berisi: `fastapi`, `uvicorn[standard]`, `scikit-learn`, `joblib`, `pandas`, `pydantic`.
  - Buat file placeholder `backend/models/.gitkeep`.

---

## Fase 2: Pembangunan Backend FastAPI (`/backend`)
*Jalankan Graphify untuk memetakan struktur modul backend sebelum implementasi.*

- [ ] **Task 2.1 — Modul Praproses Teks (`backend/preprocessing.py`)**
  - Implementasikan fungsi `clean_text(text: str) -> str` untuk:
    - Mengubah teks ke huruf kecil (*lowercase*).
    - Menghapus URL (`http/https/www`) dan mention (`@username`).
    - Menormalisasi karakter angka (*leetspeak*, misal: `p3nipu` $\rightarrow$ `penipu`, `4njing` $\rightarrow$ `anjing`).
    - Memuat `backend/data/kamus_slang.csv` (jika tersedia) dan menggabungkannya dengan kamus normalisasi kata tidak baku bawaan (`dlm`, `yg`, `gak`, `brani`, `blakang`, `dsar`, dll.).
- [ ] **Task 2.2 — Modul Inferensi & Fallback (`backend/predictor.py`)**
  - Buat kelas/fungsi `NusaGuardPredictor` yang mengecek keberadaan `backend/models/model_pipeline.joblib` saat inisialisasi.
  - Jika file model ada: muat menggunakan `joblib.load()` dan kembalikan prediksi kelas beserta distribusi probabilitasnya.
  - Jika file model belum ada: jalankan mode `fallback_rule_based` menggunakan deteksi kata kunci agar frontend tetap dapat menguji alur `aman`, `spam`, dan `hate_speech` secara realistis.
- [ ] **Task 2.3 — API Endpoints & CORS (`backend/main.py`)**
  - Buat aplikasi FastAPI dengan `CORSMiddleware` terbuka untuk pengembangan.
  - Implementasikan `GET /api/health` untuk mengecek status server dan status pemuatan model.
  - Implementasikan `POST /api/predict` yang menghitung waktu eksekusi (`latency_ms`) dan mengembalikan respons JSON sesuai kontrak di `PRD.md`.
  - **Verifikasi:** Jalankan `uvicorn main:app --reload --port 8000` dan uji endpoint menggunakan `curl` atau Swagger UI (`/docs`).

---

## Fase 3: Pembangunan Antarmuka KabarKhatulistiwa.id (`/frontend`)
*Jalankan Graphify untuk memetakan hierarki komponen React sebelum menulis kode UI.*

- [ ] **Task 3.1 — Definisi Tipe TypeScript (`frontend/src/types/moderation.ts`)**
  - Definisikan `PredictionLabel` (`"aman" | "spam" | "hate_speech"`), `PredictRequest`, `PredictResponse`, `HealthResponse`, dan `CommentItem`.
- [ ] **Task 3.2 — Komponen Header & Artikel Berita**
  - **`Navbar.tsx`:** Header portal berita **KabarKhatulistiwa.id** di kiri, dan badge status **`Moderated by NusaGuard AI`** (hijau jika `/api/health` aktif, merah jika terputus) di kanan.
  - **`ArticleView.tsx`:** Tampilan artikel berita editorial (judul, kategori, tanggal, penulis, foto/ilustrasi banner, dan 3 paragraf konten berita publik).
- [ ] **Task 3.3 — Komponen Form Komentar & Tab Moderasi**
  - **`CommentForm.tsx`:** Input nama pengguna, kotak komentar, tombol kirim dengan *loading spinner*, serta **3 tombol Quick-Test** (*Contoh Aman*, *Contoh Spam*, *Contoh Hate Speech Alay*) untuk memudahkan demonstrasi.
  - **`CommentTabs.tsx`:**
    - Tab **Komentar Publik** (menampilkan 2-3 komentar awal + komentar baru yang berlabel `aman`).
    - Tab **Karantina Moderasi** (menampilkan komentar `spam` dan `hate_speech` beserta badge kategori, skor *confidence* %, dan tombol **Pulihkan ke Publik**).
- [ ] **Task 3.4 — Panel NusaGuard Pipeline Inspector (`PipelineInspector.tsx`)**
  - Buat panel *sticky* di kolom kanan yang menampilkan:
    1. Banner status keputusan (`LOLOS KE PUBLIK`, `DITAHAN: SPAM`, atau `DIBLOKIR: HATE SPEECH`) + latensi (`ms`).
    2. Komparasi kotak **Teks Mentah** vs **Teks Ternormalisasi**.
    3. 3 *Progress Bar* probabilitas (`aman`, `spam`, `hate_speech`).
    4. Kartu ringkasan statistik sesi (Total Komentar, Lolos, Diblokir).
- [ ] **Task 3.5 — Integrasi Halaman Utama (`frontend/src/app/page.tsx`)**
  - Gabungkan seluruh komponen dalam layout *Split-Screen* (`lg:grid-cols-12`), hubungkan ke API backend, tambahkan notifikasi *toast* saat komentar ditahan/lolos, dan pastikan `bun run build` berjalan tanpa error.

---

## Fase 4: Integrasi Model Colab & Persiapan Demo
- [ ] **Task 4.1 — Integrasi Kamus Slang & Artefak Model**
  - Salin file `kamus_slang.csv` final dari Ale ke `backend/data/kamus_slang.csv`.
  - Salin file `model_pipeline.joblib` hasil pelatihan Google Colab dari Tesa ke `backend/models/model_pipeline.joblib`.
  - Pastikan versi `scikit-learn` di `backend/requirements.txt` cocok dengan versi di Google Colab.
- [ ] **Task 4.2 — Verifikasi End-to-End**
  - Restart server FastAPI dan pastikan `GET /api/health` menampilkan `"model_loaded": true`.
  - Uji seluruh tombol *Quick-Test* pada antarmuka **KabarKhatulistiwa.id** dan pastikan akurasi serta normalisasi kata berjalan sesuai ekspektasi.

---

## Fase 5: Deployment ke VPS & Dokumentasi Akhir
- [ ] **Task 5.1 — Konfigurasi Produksi di VPS**
  - Jalankan backend FastAPI di VPS (port `8000`) menggunakan `systemd` atau PM2 agar berjalan permanen di latar belakang.
  - Build dan jalankan frontend Next.js (`bun run build && bun run start`) pada port `3000`.
  - Konfigurasi Nginx / Caddy sebagai *reverse proxy* untuk mengarahkan trafik publik ke port `3000` dan `/api/*` ke port `8000`.
- [ ] **Task 5.2 — Finalisasi `README.md`**
  - Tulis dokumentasi lengkap di root `README.md` berisi deskripsi proyek **NusaGuard**, pembagian peran Kelompok 5, arsitektur sistem, panduan instalasi lokal, dan tautan *live demo* VPS untuk keperluan penilaian PjBL.