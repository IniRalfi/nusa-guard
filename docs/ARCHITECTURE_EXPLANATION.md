# Penjelasan Arsitektur & Alur Backend + Frontend — NusaGuard AI (`KabarKhatulistiwa.id`)

Dokumen ini merangkum fungsi setiap file serta alur kerja **Backend** dan **Frontend** pada proyek **NusaGuard AI Moderator** (`KabarKhatulistiwa.id`).

---

## 1. Gambaran Umum & Alur Data (*End-to-End Flow*)

Aplikasi menggunakan arsitektur **decoupled monorepo**:
- **Frontend** (Next.js App Router + TypeScript + Tailwind CSS + Bun) berjalan di port `3000`.
- **Backend** (Python FastAPI + Uvicorn + Scikit-Learn + SQLite) menyediakan **REST API** berbasis JSON di port `8000`.

Alur ketika pengguna mengirim komentar:
1. Pengguna menulis atau memilih *Quick-Test* di `PostCard.tsx` atau `AiInspectorDrawer.tsx`.
2. `page.tsx` mengirim `POST /api/predict` ke backend FastAPI.
3. `main.py` mengukur waktu eksekusi (`latency_ms`) lalu meneruskan teks ke `predictor.py`.
4. `predictor.py` memanggil `preprocessing.py` (`analyze_text`) untuk membersihkan teks (*lowercase*, hapus URL/mention, kolaps huruf berulang, normalisasi *leetspeak* dan *slang*, serta mencatat *diff* perubahan).
5. `predictor.py` menjalankan inferensi menggunakan `backend/models/model_moderasi.joblib` (`TfidfVectorizer` + `LogisticRegression`), menerapkan **Hybrid Rule Guard** jika ada tautan promosi/kata kasar di luar kosakata latih, lalu menyusun `explanation` (*Alasan Klasifikasi*).
6. `main.py` menyimpan hasilnya ke database SQLite lewat `database.py` (`nusaguard.db`) dan mengembalikan JSON ke frontend.
7. `page.tsx` menampilkan komentar `aman` di feed publik, menahan `spam`/`hate_speech` ke tab **Karantina**, dan membuka/memperbarui panel **NusaGuard AI Inspector**.

---

## 2. Penjelasan Bagian Backend (`/backend`)

### a. `backend/main.py` — *Entry Point FastAPI & REST API*
Mengatur aplikasi FastAPI, konfigurasi **CORSMiddleware**, serta validasi skema input/output menggunakan **Pydantic v2**.

Daftar *endpoint* yang disediakan:
- `GET /api/health` → Mengembalikan status server (`status`), apakah model `.joblib` termuat (`model_loaded`), dan mode aktif (`ml_model` atau `fallback_rule_based`).
- `POST /api/predict` → Menerima `{ author, text, post_id, save }`, menjalankan praproses + inferensi, menghitung `latency_ms`, menyimpan ke SQLite (jika `save: true`), dan mengembalikan label, probabilitas, serta `explanation`.
- `GET /api/comments` → Mengambil seluruh daftar komentar publik dan karantina dari SQLite.
- `PATCH /api/comments/{comment_id}/restore` → Memulihkan komentar karantina ke publik (*Admin Override*).
- `PATCH /api/comments/{comment_id}/label` → Mengoreksi label komentar (`aman`, `spam`, `hate_speech`) untuk kebutuhan **Active Learning** (*persiapan data latih baru*).
- `GET /api/dataset/export` → Mengunduh seluruh komentar beserta `predicted_label`, `human_label`, dan `final_label` sebagai file `nusaguard_training_data.csv`.
- `DELETE /api/comments/{comment_id}` → Menghapus komentar secara permanen dari SQLite.

### b. `backend/preprocessing.py` — *Pembersihan & Normalisasi Teks NLP*
Menyediakan `clean_text(text)` dan `analyze_text(text)` dengan tahapan:
1. Mengubah teks ke huruf kecil (*lowercase*).
2. Mendeteksi dan menghapus URL (`http://`, `https://`, `www.`, `wa.me/`) serta `@mention`.
3. Menghapus tanda baca berlebih, merapikan huruf berulang 3x+ (mis. `anjiiing` → `anjiing`), dan menormalisasi *leetspeak* di dalam kata (mis. `p3nipu` → `penipu`, tanpa merusak ukuran seperti `10cm`).
4. Mengubah kata tidak baku/singkatan menjadi kata baku menggunakan kamus bawaan yang digabung dengan `backend/data/kamus_slang.csv` (jika tersedia).
5. Mengembalikan hasil bersih beserta daftar transformasi (`leetspeak_fixes`, `slang_fixes`, `removed_urls`, `removed_mentions`, `token_count`).

### c. `backend/predictor.py` — *Inferensi Model, Hybrid Guard & Explainability*
Berisi kelas `NusaGuardPredictor`:
- Saat server menyala, otomatis mencari dan memuat model `.joblib` di `backend/models/` (`model_moderasi.joblib`, `model_pipeline.joblib`, atau `model_moderasi_kel5.joblib`). Jika tidak ada, otomatis berjalan dalam mode `fallback_rule_based`.
- Memanggil `model.predict([clean_text])` dan `model.predict_proba([clean_text])` untuk menghasilkan 3 label eksak (`aman`, `spam`, `hate_speech`) beserta distribusi probabilitasnya.
- **Hybrid Rule Guard:** Jika model ML memprediksi `aman`, sistem tetap memeriksa tautan promosi/pola spam pada *raw text* serta daftar kata penghinaan eksplisit agar komentar berbahaya di luar kosakata latih tidak lolos begitu saja.
- **Explainability:** Mengekstrak token berkontribusi tertinggi dari bobot TF-IDF + LogisticRegression (atau pemicu *Rule Guard*), menghitung `confidence_margin`, dan menandai `needs_review: true` jika skor keyakinan `< 75%`.

### d. `backend/database.py` — *Persistensi SQLite*
Mengelola basis data lokal `backend/data/nusaguard.db` menggunakan `sqlite3` bawaan Python:
- Otomatis membuat tabel `comments` (termasuk kolom `human_label` untuk koreksi label) dan mengisi 4 komentar awal (*seed*) saat tabel masih kosong.
- Menangani `list_comments`, `save_comment`, `restore_comment`, `relabel_comment`, `delete_comment`, dan `export_training_csv`.

### e. `backend/requirements.txt` & Subdirektori
- `requirements.txt` → Daftar dependensi Python (`fastapi`, `uvicorn[standard]`, `scikit-learn`, `joblib`, `pandas`, `pydantic`).
- `backend/models/` → Lokasi `model_moderasi.joblib` hasil pelatihan Google Colab *(beserta `predictor.py` referensi asli dari Colab)*.
- `backend/data/` → Lokasi `nusaguard.db` dan opsional `kamus_slang.csv`.

---

## 3. Penjelasan Bagian Frontend (`/frontend/src`)

### a. `types/moderation.ts` — *Kontrak Tipe TypeScript*
Mendefinisikan seluruh tipe data agar sinkron dengan REST API backend: `PredictionLabel`, `Probabilities`, `PredictRequest`, `PredictResponse` (beserta `PredictionExplanation` & `TokenTransform`), `HealthResponse`, `CommentItem`, dan `NewsPost`.

### b. `data/posts.ts` & `public/images/` — *Konten Artikel & Aset*
Menyimpan 3 artikel berita simulasi (**Teknologi & AI**, **Ekonomi Digital**, **Kebijakan Publik**), 4 komentar awal, dan gambar pendukung editorial (`post-nlp.jpg`, `post-qris.jpg`).

### c. `app/layout.tsx` & `app/globals.css` — *Kerangka Global*
Mengatur font (**Plus Jakarta Sans** dan **JetBrains Mono**), atribut `lang="id"`, metadata halaman, dan warna dasar kanvas (`#F8FAFC`).

### d. `app/page.tsx` — *Halaman Utama & Orkestrasi State*
Mengatur layout 3 kolom responsif (sidebar kiri *sticky*, feed artikel di tengah, ringkasan kanan *sticky*), menyinkronkan data dari `/api/health` dan `/api/comments`, serta menangani aksi kirim komentar, inspeksi ulang, koreksi label, pemulihan admin, hapus komentar, dan notifikasi *toast*.

### e. Komponen Modular (`src/components/`)
- **`Navbar.tsx`** — Header **KabarKhatulistiwa.id**, badge status koneksi backend secara *real-time* (`Model ML Aktif` / `Rule-Based Fallback` / `Backend Terputus`), dan tombol pembuka **`Inspector AI`** beserta counter karantina.
- **`FeedSidebar.tsx`** — Filter **Kanal Berita** di sisi kiri (*sticky*) dan tombol akses cepat ke panel Inspector.
- **`PostCard.tsx`** — Kartu artikel berita lengkap dengan gambar editorial, tombol *Like*, diskusi per artikel, form komentar, 3 tombol **Quick-Test** (*Contoh Aman*, *Contoh Spam*, *Contoh Hate Speech*), dropdown **koreksi label** (`Aman` / `Spam` / `Hate Speech`), dan tombol hapus komentar.
- **`RightRail.tsx`** — Panel kanan (*sticky*) berisi **Ringkasan Moderasi** (total diperiksa, lolos, karantina) dan daftar **Sorotan Redaksi**.
- **`AiInspectorDrawer.tsx`** — Panel samping *collapsible* (*slide-over drawer*) dengan 2 tab:
  1. **Pipeline Inspector:** kotak uji cepat, banner keputusan + latensi, **Alasan Klasifikasi**, perbandingan *Raw Text* vs *Clean Text* + *diff* praproses, bar probabilitas 3 kelas, dan metrik sesi.
  2. **Karantina:** daftar komentar `spam`/`hate_speech` dengan tombol **Lihat Pipeline**, dropdown koreksi label, **Pulihkan ke Publik**, **Hapus**, serta tombol **`Export CSV Data Latih`** untuk mengunduh dataset pelatihan baru.

---

## 4. Ringkasan Siap Ucap (Untuk Presentasi)

- **Backend (± 30 detik):**
  > *"Di sisi backend kami memakai FastAPI untuk menyediakan REST API yang dibagi menjadi empat modul: `main.py` sebagai pintu masuk endpoint dan CORS, `preprocessing.py` untuk membersihkan teks alay, leetspeak, dan singkatan, `predictor.py` yang memuat `model_moderasi.joblib` beserta filter hibrida dan penjelasan keputusannya, serta `database.py` yang menyimpan komentar dan hasil koreksi label ke SQLite."*

- **Frontend (± 30 detik):**
  > *"Di sisi frontend kami memakai Next.js, TypeScript, dan Bun dengan komponen modular. `page.tsx` mengatur alur data ke backend FastAPI. Tampilan portal berita terdiri dari `Navbar.tsx`, `FeedSidebar.tsx`, `PostCard.tsx`, dan `RightRail.tsx`. Sementara inspeksi NLP, probabilitas, karantina admin, koreksi label, dan ekspor CSV data latih dikemas di dalam panel samping `AiInspectorDrawer.tsx`."*
