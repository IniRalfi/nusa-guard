# Product Requirements Document (PRD)
**Project Name:** WartaNusantara AI Moderator (Sistem Moderasi Konten & Filter Spam Komunitas)  
**Context:** Tugas Akhir Project-Based Learning (PjBL) NLP – Kelompok 5  
**Target Stack:** Next.js (App Router, TypeScript, Tailwind CSS, Bun) + FastAPI (Python 3.11+)  

---

## 1. System Overview & Architecture
Aplikasi ini adalah prototipe **portal berita daring** dengan sistem moderasi komentar otomatis berbasis NLP secara *real-time*. Sistem menggunakan arsitektur *decoupled* (Monorepo):
1. **Frontend (`/frontend`):** Aplikasi web berbasis Next.js + Bun yang menampilkan simulasi artikel berita, form input komentar, daftar komentar terfilter (Publik vs Karantina), serta panel inspeksi proses NLP (*NLP Pipeline Inspector*).
2. **Backend (`/backend`):** REST API berbasis Python FastAPI yang bertugas membersihkan teks bahasa Indonesia tidak baku (*preprocessing*) dan menjalankan inferensi model klasifikasi (`.joblib` Scikit-Learn pipeline atau Hugging Face IndoBERT).

---

## 2. Folder Structure (Monorepo)
Gunakan struktur direktori berikut saat melakukan generasi kode:

```text
pjbl-nlp-kelompok5/
├── README.md
├── PRD.md
├── notebooks/
│   ├── 01_data_preprocessing.ipynb
│   └── 02_model_training.ipynb
├── backend/
│   ├── main.py                  # Entry point FastAPI, CORS, dan endpoint /api/predict
│   ├── preprocessing.py         # Fungsi pembersihan teks & normalisasi bahasa tidak baku
│   ├── predictor.py             # Pemuat model (.joblib) dan fungsi inferensi
│   ├── requirements.txt
│   ├── data/
│   │   └── kamus_slang.csv      # Kamus normalisasi kata alay/singkatan (kolom: slang, formal)
│   └── models/
│       └── .gitkeep             # Tempat menyimpan model_pipeline.joblib hasil Google Colab
└── frontend/
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── app/
        │   ├── layout.tsx
        │   ├── page.tsx         # Halaman utama (Split-screen layout: Berita di kiri, Inspector di kanan)
        │   └── globals.css
        ├── components/
        │   ├── Navbar.tsx
        │   ├── ArticleView.tsx
        │   ├── CommentForm.tsx
        │   ├── CommentTabs.tsx
        │   └── PipelineInspector.tsx
        └── types/
            └── moderation.ts
```

---

## 3. Data & API Contracts (Strict Specification)

### 3.1 Classification Labels
Seluruh sistem (Dataset, Backend, dan Frontend) wajib menggunakan **3 label eksak** berikut:
* `"aman"` — Komentar normal/positif yang layak tayang di publik.
* `"spam"` — Komentar promosi, iklan, tautan mencurigakan, atau pengulangan tidak relevan.
* `"hate_speech"` — Komentar ujaran kebencian, penghinaan, kata kasar (*abusive*), atau provokasi.

### 3.2 Backend Endpoint: `POST /api/predict`
* **URL:** `http://localhost:8000/api/predict` (gunakan environment variable `NEXT_PUBLIC_API_URL` di frontend).
* **Request Payload (JSON):**
```json
{
  "author": "Budi_Santoso",
  "text": "Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!"
}
```
* **Response Payload (JSON - HTTP 200):**
```json
{
  "raw_text": "Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!",
  "clean_text": "dasar penipu berani nya cuman ngumpet di belakang keyboard",
  "label": "hate_speech",
  "confidence": 0.94,
  "probabilities": {
    "hate_speech": 0.94,
    "spam": 0.04,
    "aman": 0.02
  },
  "latency_ms": 14.2
}
```

### 3.3 Health Check Endpoint: `GET /api/health`
* **Response Payload (JSON - HTTP 200):**
```json
{
  "status": "ok",
  "model_loaded": false,
  "mode": "fallback_rule_based"
}
```
*(Catatan: Jika file `backend/models/model_pipeline.joblib` belum tersedia, backend wajib berjalan dalam mode fallback/dummy rule-based agar frontend tetap bisa dikembangkan dan diuji tanpa error).*

---

## 4. Functional Requirements & UI/UX Specifications

### 4.1 Layout Utama (`src/app/page.tsx`)
* Menggunakan tata letak **Split Screen (2 Kolom)** pada layar desktop (`lg:grid-cols-12`):
  * **Kolom Kiri (`lg:col-span-7` atau `8`):** Simulasi Halaman Artikel Berita & Kolom Diskusi.
  * **Kolom Kanan (`lg:col-span-5` atau `4`):** Panel *Sticky* **NLP Pipeline Inspector**.
* Desain bersih, modern, kontras tinggi, menggunakan komponen bergaya editorial berita Indonesia (warna dominan putih/slate dengan aksen biru tua untuk portal berita, serta indikator status semantik: Hijau untuk `aman`, Kuning/Amber untuk `spam`, Merah/Rose untuk `hate_speech`).

### 4.2 Komponen Frontend Detail
1. **`Navbar.tsx`:**
   * Menampilkan judul portal berita fiktif (misal: **WartaNusantara.id**) dengan sub-label *"Demo Sistem Moderasi Konten NLP"*.
   * Menampilkan indikator status koneksi API secara *real-time* (mengambil dari `GET /api/health`).
2. **`ArticleView.tsx`:**
   * Menampilkan contoh artikel berita yang relevan dengan isu publik/teknologi (judul, kategori, tanggal, penulis, ringkasan isi berita 2-3 paragraf) untuk memberikan konteks bisnis.
3. **`CommentForm.tsx`:**
   * Input nama pengguna (default: `"Pengunjung_Anonim"`) dan `textarea` isi komentar.
   * **Fitur Quick-Test Presets:** Menyediakan 3 tombol cepat di bawah form untuk mengisi `textarea` otomatis saat demonstrasi:
     * *Contoh Aman:* `"Semangat terus bang, konten beritanya selalu mengedukasi dan berimbang."`
     * *Contoh Spam:* `"Cek IG kita kak, sedia peninggi badan ampuh naik 10cm dlm seminggu hub wa.me/628123"`
     * *Contoh Hate Speech (Alay/Typo):* `"Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!"`
   * Saat disubmit, kirim request ke `POST /api/predict`, tampilkan status *loading*, dan berikan notifikasi *toast/alert* sesuai hasil klasifikasi.
4. **`CommentTabs.tsx`:**
   * Memiliki 2 Tab dengan counter jumlah komentar:
     * **Tab 1: Komentar Publik (`aman`)** — Menampilkan komentar yang lolos moderasi. Wajib diisi dengan 2-3 komentar awal (*initial mock comments*) agar halaman tidak terlihat kosong saat pertama kali dibuka.
     * **Tab 2: Karantina Moderasi (`spam` & `hate_speech`)** — Menampilkan komentar yang diblokir AI, lengkap dengan badge kategori (`SPAM` / `HATE SPEECH`), persentase *confidence* (misal: `94%`), dan tombol **"Pulihkan ke Publik"** (*Admin Override*) untuk memindahkan komentar tersebut ke Tab 1.
5. **`PipelineInspector.tsx`:**
   * Panel transparan di sisi kanan yang memperbarui datanya setiap kali komentar baru dikirim.
   * Menampilkan:
     1. **Decision Banner:** Status keputusan (`LOLOS KE PUBLIK`, `DITAHAN: SPAM`, atau `DIBLOKIR: HATE SPEECH`) beserta waktu proses (`latency_ms`).
     2. **Step 1 – Raw Text:** Teks asli sebelum diproses.
     3. **Step 2 – Normalized Text:** Teks hasil fungsi `preprocessing.py` (menunjukkan perubahan huruf kecil, penghapusan URL/mention, dan normalisasi kata tidak baku).
     4. **Step 3 – Confidence Probabilities:** 3 buah *progress bar* horizontal untuk `aman`, `spam`, dan `hate_speech` dengan angka persentase yang akurat.
     5. **Session Metrics:** Ringkasan total komentar masuk, jumlah komentar lolos, dan persentase komentar berbahaya yang dicegah.

---

## 5. Backend Implementation Rules (`/backend`)

1. **`preprocessing.py`:**
   * Fungsi `clean_text(text: str) -> str` melakukan tahapan berurutan:
     * Konversi ke huruf kecil (*lowercase*).
     * Hapus URL (`http://...`, `https://...`, `www...`) dan mention (`@username`).
     * Normalisasi karakter angka di dalam kata (*leetspeak* dasar seperti `p3nipu` $\rightarrow$ `penipu`, `4njing` $\rightarrow$ `anjing`) dan hapus tanda baca/angka berlebih.
     * Normalisasi kata tidak baku menggunakan `data/kamus_slang.csv` (jika file ada) serta kamus bawaan dasar (`dlm` $\rightarrow$ `dalam`, `yg` $\rightarrow$ `yang`, `gak`/`ga` $\rightarrow$ `tidak`, `bgt` $\rightarrow$ `banget`, `brani` $\rightarrow$ `berani`, `blakang` $\rightarrow$ `belakang`, `dsar` $\rightarrow$ `dasar`).
     * Hapus spasi berlebih (*whitespace trimming*).
2. **`predictor.py`:**
   * Saat aplikasi FastAPI dimulai, cek keberadaan file `models/model_pipeline.joblib`.
   * Jika file ada: muat menggunakan `joblib.load()` dan gunakan `model.predict()` serta `model.predict_proba()` untuk menghasilkan label dan skor probabilitas semua kelas.
   * Jika file belum ada: gunakan fungsi *heuristic/keyword fallback* sehingga endpoint `/api/predict` tetap mengembalikan respons JSON valid dengan struktur yang identik.
3. **`main.py`:**
   * Konfigurasi `CORSMiddleware` agar mengizinkan request dari frontend Next.js (`*` untuk pengembangan/demo).
   * Gunakan Pydantic `BaseModel` untuk validasi input dan output.

---

## 6. Agent Execution Instructions
Jika Anda (AI Coding Agent) diminta mengimplementasikan proyek ini:
1. **Tahap 1 (Backend):** Buat seluruh file di dalam folder `backend/` (`preprocessing.py`, `predictor.py`, `main.py`, `requirements.txt`) terlebih dahulu dan pastikan server dapat dijalankan dengan `uvicorn main:app --reload --port 8000`.
2. **Tahap 2 (Frontend Types & Components):** Buat definisi tipe di `frontend/src/types/moderation.ts` dan bangun seluruh komponen modular di `frontend/src/components/`.
3. **Tahap 3 (Integration):** Rangkai seluruh komponen di `frontend/src/app/page.tsx`, pastikan state manajemen komentar (Publik, Karantina, Override, dan Inspector) berjalan mulus tanpa *error* TypeScript, dan terhubung ke `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).