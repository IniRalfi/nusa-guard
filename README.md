# NusaGuard AI Moderator (`KabarKhatulistiwa.id`)

Prototipe portal berita daring dan komunitas dengan sistem moderasi komentar otomatis berbasis **Natural Language Processing (NLP)** secara *real-time* untuk Tugas Akhir Project-Based Learning (PjBL) NLP – Kelompok 5.

---

## Fitur Utama

- **Portal Berita Multi-Artikel (`KabarKhatulistiwa.id`):** Tampilan feed berita editorial dengan filter kategori (*Teknologi & AI*, *Ekonomi Digital*, *Kebijakan Publik*) dan diskusi pembaca per artikel.
- **NusaGuard AI Inspector (Collapsible Side Drawer):** Panel samping untuk melihat:
  - Status keputusan (`aman`, `spam`, `hate_speech`) beserta latensi (`ms`).
  - **Alasan Klasifikasi (*Explainability*):** Pemicu kata/pola (*fallback*), token berkontribusi tertinggi (*ML model*), margin keyakinan, dan penanda *Perlu Tinjauan Admin*.
  - **Perbandingan Teks & Diff Praproses:** *Raw Text* vs *Clean Text* lengkap dengan daftar normalisasi *leetspeak*, kamus slang, serta URL/`@mention` yang dihapus.
  - **Distribusi Probabilitas** untuk ketiga kelas dan statistik sesi moderasi.
- **Karantina Moderasi & Admin Override:** Komentar `spam` dan `hate_speech` otomatis ditahan di tab **Karantina**. Admin dapat memeriksa pipeline-nya (**Lihat Pipeline**), memulihkannya (**Pulihkan ke Publik**), atau menghapusnya (**Hapus**).
- **Persistensi SQLite:** Seluruh komentar publik, karantina, pemulihan, dan penghapusan tersimpan di `backend/data/nusaguard.db` (dibuat & diisi data awal otomatis saat backend pertama kali dijalankan).
- **Dual Mode Engine:** Otomatis memakai model terlatih (`backend/models/model_pipeline.joblib`) jika tersedia, atau `fallback_rule_based` jika file model belum dimasukkan.

---

## Struktur Direktori

```text
nusa-guard/
├── package.json                  # Script root (bun dev, dev:backend, dev:frontend, build)
├── tsconfig.json                 # Konfigurasi TypeScript untuk scripts/
├── scripts/
│   └── dev.ts                    # Runner untuk menjalankan FastAPI + Next.js bersamaan
├── docs/                         # Dokumentasi proyek (PRD.md, AGENTS.md, TODO.md)
├── notebooks/                    # Tempat menyimpan notebook Google Colab (.ipynb)
├── backend/
│   ├── main.py                   # Entry point FastAPI, CORS, dan REST API endpoints
│   ├── preprocessing.py          # Pembersihan teks, leetspeak, & normalisasi kamus slang
│   ├── predictor.py              # Loader model (.joblib) + fallback rule-based & explainability
│   ├── database.py               # Persistensi SQLite (tabel comments + seed awal)
│   ├── requirements.txt          # Dependensi Python backend
│   ├── data/
│   │   └── kamus_slang.csv       # (Opsional) Kamus normalisasi slang dari tim data
│   └── models/
│       └── model_pipeline.joblib # (Opsional) Model Scikit-Learn hasil Google Colab
└── frontend/
    ├── .env.local                # Konfigurasi NEXT_PUBLIC_API_URL
    ├── package.json
    ├── public/images/            # Aset gambar editorial artikel
    └── src/
        ├── app/
        │   ├── layout.tsx
        │   ├── globals.css
        │   └── page.tsx          # Halaman utama feed berita + integrasi API
        ├── components/
        │   ├── Navbar.tsx
        │   ├── FeedSidebar.tsx
        │   ├── PostCard.tsx
        │   ├── RightRail.tsx
        │   └── AiInspectorDrawer.tsx
        ├── data/
        │   └── posts.ts          # Data artikel berita & komentar awal
        └── types/
            └── moderation.ts     # Interface TypeScript kontrak API
```

---

## Prasyarat

Pastikan sudah terpasang di sistem Anda:
- **Python 3.11+** (`python3`, `pip`, `venv`)
- **Bun** (`curl -fsSL https://bun.sh/install | bash`)

---

## Panduan Instalasi Awal

### 1. Setup Backend (`/backend`)
Buat *virtual environment* Python dan instal seluruh dependensi dari `requirements.txt`:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd ..
```

### 2. Setup Frontend (`/frontend`) & Root
Instal dependensi JavaScript/TypeScript menggunakan **Bun**:

```bash
bun install
cd frontend
bun install
cd ..
```

Pastikan file `frontend/.env.local` ada dan berisi URL backend (jika tidak ada, buat file baru):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

*(Jika tidak dibuat, frontend tetap menggunakan fallback default `http://localhost:8000`.)*

---

## Cara Menjalankan Aplikasi

Jalankan backend dan frontend secara bersamaan dari folder root:

```bash
bun dev
```

Setelah berjalan:
- **Frontend (Portal Berita):** `http://localhost:3000`
- **Backend API & Swagger Docs:** `http://localhost:8000/docs`

Atau jalankan secara terpisah di dua terminal:
- Backend saja: `bun run dev:backend`
- Frontend saja: `bun run dev:frontend`

---

## Integrasi Model & Kamus Slang dari Google Colab

Secara default (saat folder `backend/models/` belum memiliki file `.joblib`), server berjalan dalam mode **`fallback_rule_based`** agar aplikasi tetap bisa diuji. Untuk mengaktifkan model hasil pelatihan Google Colab:

### 1. Ekspor dari Google Colab
Di notebook Google Colab, pastikan:
- Pipeline model Scikit-Learn (mis. `TfidfVectorizer` + `LogisticRegression` / `LinearSVC` / `MultinomialNB`) dilatih menggunakan **3 label eksak**:
  - `"aman"`
  - `"spam"`
  - `"hate_speech"`
- Simpan pipeline model menggunakan `joblib`:
  ```python
  import joblib
  joblib.dump(pipeline, "model_pipeline.joblib")
  ```
- *(Tips penting)* Cek versi `scikit-learn` yang digunakan di Colab (`import sklearn; print(sklearn.__version__)`) dan samakan dengan `backend/requirements.txt` agar tidak terjadi error kompatibilitas saat `joblib.load()`.

### 2. Letakkan File di Lokasi yang Tepat
Unduh file dari Google Colab dan letakkan ke direktori berikut:

| File Hasil Colab | Lokasi Tujuan di Proyek | Keterangan |
| --- | --- | --- |
| `model_pipeline.joblib` | `backend/models/model_pipeline.joblib` | Wajib bernama `model_pipeline.joblib`. Otomatis dimuat saat FastAPI menyala. |
| `kamus_slang.csv` | `backend/data/kamus_slang.csv` | File CSV dengan header kolom `slang,formal`. Otomatis digabung dengan kamus bawaan di `backend/preprocessing.py`. |
| `*.ipynb` (opsional) | `notebooks/` | Misal `01_data_preprocessing.ipynb` dan `02_model_training.ipynb` untuk dokumentasi eksperimen. |

### 3. Verifikasi Model Sudah Aktif
Restart server (`bun dev`), lalu buka `http://localhost:8000/api/health` di browser atau terminal:

```json
{
  "status": "ok",
  "model_loaded": true,
  "mode": "ml_model"
}
```

Jika `"model_loaded": true` dan `"mode": "ml_model"`, artinya model Google Colab sudah aktif dan digunakan oleh **KabarKhatulistiwa.id** serta **NusaGuard AI Inspector**.

---

## Ringkasan API Endpoints (`backend/main.py`)

- `GET /api/health` — Cek status server, apakah `.joblib` termuat, dan mode engine aktif.
- `POST /api/predict` — Praproses teks, klasifikasi (`aman` | `spam` | `hate_speech`), hitung latensi + penjelasan (*explanation*), dan simpan ke SQLite (`save: false` untuk mode pratinjau).
- `GET /api/comments` — Ambil seluruh komentar publik dan karantina dari SQLite.
- `PATCH /api/comments/{comment_id}/restore` — Pulihkan komentar karantina ke publik (*Admin Override*).
- `DELETE /api/comments/{comment_id}` — Hapus komentar secara permanen dari SQLite.
