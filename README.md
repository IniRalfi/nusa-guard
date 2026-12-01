# NusaGuard AI Moderator (`KabarKhatulistiwa.id`)

Prototipe portal berita daring dan komunitas berbahasa Indonesia dengan sistem moderasi komentar otomatis berbasis **Natural Language Processing (NLP)** secara *real-time* — **Tugas Akhir Project-Based Learning (PjBL) NLP, Kelompok 5**.

---

## Arsitektur Sistem

Sistem menggunakan arsitektur *decoupled monorepo* yang memisahkan antarmuka web (**Next.js + Bun**) dengan layanan inferensi NLP & basis data (**FastAPI + Scikit-Learn + SQLite**):

```mermaid
flowchart LR
    U[Pembaca / Moderator] --> FE["Frontend Next.js (Port 3000)"]
    FE -->|REST API JSON| BE["Backend FastAPI (Port 8000)"]
    BE --> PP["preprocessing.py<br/>(Leetspeak, Slang, URL/Mention)"]
    PP --> PR["predictor.py<br/>(model_moderasi.joblib + Hybrid Guard)"]
    PR --> DB[("SQLite<br/>nusaguard.db")]
```

---

## Fitur Utama

- **Portal Berita Multi-Artikel (`KabarKhatulistiwa.id`):** Feed berita lintas kategori (*Teknologi & AI*, *Ekonomi Digital*, *Kebijakan Publik*) lengkap dengan filter kanal dan diskusi pembaca per artikel.
- **Klasifikasi Real-Time 3 Kelas:** Setiap komentar diklasifikasikan ke dalam label `"aman"`, `"spam"`, atau `"hate_speech"` menggunakan pipeline `TfidfVectorizer` + `LogisticRegression` (`backend/models/model_moderasi.joblib`) yang dilengkapi **Hybrid Rule Guard** untuk menangkap tautan promosi dan kata penghinaan di luar kosakata latih.
- **NusaGuard AI Inspector (*Collapsible Side Drawer*):**
  - Banner keputusan (*Lolos ke Publik*, *Ditahan: Spam*, *Diblokir: Hate Speech*) dan latensi pemrosesan (`ms`).
  - **Alasan Klasifikasi (*Explainability*):** Token kontributor TF-IDF teratas, pemicu *Hybrid Guard*, selisih keyakinan (*confidence margin*), dan penanda **`Perlu Tinjauan Admin`** jika skor keyakinan `< 75%`.
  - **Perbandingan Praproses Teks:** *Raw Text* vs *Clean Text* beserta rincian perubahan *leetspeak* (`p3nipu → penipu`), kamus *slang*, dan URL/`@mention` yang dihapus.
  - **Distribusi Probabilitas** untuk ketiga kelas dan ringkasan statistik sesi.
- **Karantina Moderasi & *Human-in-the-Loop*:** Komentar `spam` dan `hate_speech` otomatis ditahan di tab **Karantina**. Admin dapat memeriksa ulang pipeline-nya (**Lihat Pipeline**), memulihkannya (**Pulihkan ke Publik**), atau menghapusnya (**Hapus**).
- **Persistensi SQLite & Mode Fallback:** Data komentar tersimpan otomatis di `backend/data/nusaguard.db`, dan backend memiliki mode `fallback_rule_based` otomatis jika file model `.joblib` tidak tersedia.

---

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| **Frontend** | Next.js (App Router), TypeScript, Tailwind CSS, `lucide-react`, Bun |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2 |
| **NLP & ML** | Scikit-Learn (`TfidfVectorizer` + `LogisticRegression`), Joblib, Pandas |
| **Database** | SQLite (`sqlite3` bawaan Python) |

---

## Struktur Direktori

```text
nusa-guard/
├── package.json                  # Script root (bun dev, dev:backend, dev:frontend, build)
├── tsconfig.json                 # Konfigurasi TypeScript untuk scripts/
├── scripts/
│   └── dev.ts                    # Runner untuk menjalankan FastAPI + Next.js bersamaan
├── docs/                         # Dokumentasi proyek (PRD.md, AGENTS.md, TODO.md, DEMO_GUIDE.md)
├── notebooks/                    # Tempat menyimpan notebook Google Colab (.ipynb)
├── backend/
│   ├── main.py                   # Entry point FastAPI, CORS, dan REST API endpoints
│   ├── preprocessing.py          # Pembersihan teks, leetspeak, & normalisasi kamus slang
│   ├── predictor.py              # Loader model (.joblib), hybrid guard & explainability
│   ├── database.py               # Persistensi SQLite (tabel comments + seed awal)
│   ├── requirements.txt          # Dependensi Python backend
│   ├── data/
│   │   └── kamus_slang.csv       # (Opsional) Kamus normalisasi slang tambahan (slang,formal)
│   └── models/
│       └── model_moderasi.joblib # Model Scikit-Learn hasil pelatihan Google Colab
└── frontend/
    ├── .env.local                # Konfigurasi NEXT_PUBLIC_API_URL
    ├── package.json
    ├── public/images/            # Aset gambar editorial artikel
    └── src/
        ├── app/                  # layout.tsx, globals.css, page.tsx
        ├── components/           # Navbar, FeedSidebar, PostCard, RightRail, AiInspectorDrawer
        ├── data/                 # Data artikel berita & komentar awal (posts.ts)
        └── types/                # Interface TypeScript kontrak API (moderation.ts)
```

---

## Instalasi & Menjalankan Lokal

### Prasyarat
- **Python 3.11+** (`python3`, `pip`, `venv`)
- **Bun** (`curl -fsSL https://bun.sh/install | bash`)

### 1. Setup Backend
```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd ..
```

### 2. Setup Frontend & Root
```bash
bun install
cd frontend
bun install
cd ..
```

Pastikan `frontend/.env.local` berisi:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. Jalankan Aplikasi
Jalankan *backend* dan *frontend* secara bersamaan dari direktori root:
```bash
bun dev
```
- **Portal Berita (`KabarKhatulistiwa.id`):** `http://localhost:3000`
- **Backend API & Swagger UI:** `http://localhost:8000/docs`

Atau jalankan secara terpisah:
- Backend saja: `bun run dev:backend`
- Frontend saja: `bun run dev:frontend`

---

## Integrasi Model & Kamus Slang dari Google Colab

Repositori ini sudah menyertakan model terlatih di `backend/models/model_moderasi.joblib`. Jika ingin mengganti atau memperbarui model dari Google Colab:

1. **Ekspor Pipeline dari Colab** (menggunakan 3 label eksak: `"aman"`, `"spam"`, `"hate_speech"`):
   ```python
   import joblib
   joblib.dump(pipeline, "model_moderasi.joblib")
   ```
2. **Letakkan File di Direktori yang Tepat:**
   - Model `.joblib` → `backend/models/model_moderasi.joblib` *(juga mendukung `model_pipeline.joblib`)*
   - Kamus slang CSV (`slang,formal`) → `backend/data/kamus_slang.csv` *(opsional, otomatis digabung dengan kamus bawaan)*
   - Notebook eksperimen (`.ipynb`) → `notebooks/`
3. **Verifikasi Model Aktif:** Restart `bun dev` dan buka `http://localhost:8000/api/health`:
   ```json
   {
     "status": "ok",
     "model_loaded": true,
     "mode": "ml_model"
   }
   ```

---

## Daftar Endpoint REST API

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/health` | Cek status server, pemuatan model `.joblib`, dan mode engine |
| `POST` | `/api/predict` | Praproses teks, klasifikasi, hitung latensi + *explanation*, dan simpan ke SQLite (`save: false` untuk pratinjau) |
| `GET` | `/api/comments` | Mengambil seluruh komentar publik dan karantina dari SQLite |
| `PATCH` | `/api/comments/{comment_id}/restore` | Memulihkan komentar karantina ke publik (*Admin Override*) |
| `DELETE` | `/api/comments/{comment_id}` | Menghapus komentar secara permanen dari SQLite |

---

## Panduan Demo Presentasi

Untuk skenario lengkap demonstrasi aplikasi saat presentasi, lihat [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md).
