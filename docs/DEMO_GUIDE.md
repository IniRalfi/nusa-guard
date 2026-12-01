# Panduan Alur Demonstrasi Presentasi — NusaGuard AI (`KabarKhatulistiwa.id`)

Panduan ini disusun sebagai skenario demo berurutan (estimasi **3–5 menit**) untuk mempresentasikan proyek **NusaGuard AI Moderator** di hadapan dosen/penguji.

---

## 1. Persiapan Sebelum Presentasi (Cek 1 Menit Sebelum Mulai)

1. Jalankan backend dan frontend dari direktori root:
   ```bash
   bun dev
   ```
2. Buka `http://localhost:3000` di browser.
3. Pastikan di **Navbar** kanan atas tertulis **`NusaGuard AI · Model ML Aktif`** (menandakan `backend/models/model_moderasi.joblib` sudah termuat).
4. *(Opsional)* Jika ingin memulai dengan kondisi bersih tanpa riwayat uji coba sebelumnya, hentikan server, hapus `backend/data/nusaguard.db`, lalu jalankan ulang `bun dev` agar database kembali ke 4 komentar awal.

---

## 2. Skenario Alur Demo (Step-by-Step)

### Tahap 1 — Pengenalan Portal Berita (`± 30 detik`)
- **Apa yang ditunjukkan:** Halaman utama **KabarKhatulistiwa.id**.
- **Narasi singkat:**
  > *"Kami membuat simulasi portal berita nyata bernama KabarKhatulistiwa.id yang terhubung secara real-time dengan backend FastAPI dan model NLP NusaGuard. Di kiri ada filter kanal berita, di tengah ada artikel beserta kolom diskusi pembaca, dan di kanan ada ringkasan statistik moderasi serta panel samping Inspector AI."*

### Tahap 2 — Uji Komentar `Aman` (`± 45 detik`)
- **Aksi:**
  1. Pada kolom diskusi artikel pertama, klik tombol *Quick-Test* **`Contoh Aman`** (`"Semangat terus bang, konten beritanya selalu mengedukasi dan berimbang."`).
  2. Klik **`Kirim`**.
- **Apa yang ditunjukkan:**
  - Komentar langsung tayang di daftar **Komentar Publik** dengan badge **`Aman`**.
  - Panel samping **NusaGuard AI Inspector** terbuka otomatis dan menampilkan banner biru **`Lolos ke Publik`**, latensi pemrosesan (`ms`), badge **`ML Model (.joblib)`**, serta grafik probabilitas yang didominasi kelas **`Aman`**.

### Tahap 3 — Uji Komentar `Spam` (`± 45 detik`)
- **Aksi:**
  1. Klik tombol **`Contoh Spam`** (`"Slot gacor hari ini pasti maxwin, daftar sekarang di situsjudi bonus 100%!"`).
  2. Klik **`Kirim`**.
- **Apa yang ditunjukkan:**
  - Komentar **tidak muncul** di feed publik, melainkan masuk ke **Karantina** (angka pada badge `Karantina` bertambah).
  - Di **Pipeline Inspector**, tunjukkan banner **`Ditahan: Spam`**, probabilitas **`Spam / Promosi`** mendekati **100%**, dan daftar token pemicu dari TF-IDF (`situsjudi`, `maxwin`, dll.).

### Tahap 4 — Uji Komentar `Hate Speech` Bahasa Alay / *Leetspeak* (`± 1 menit`)
- **Aksi:**
  1. Klik tombol **`Contoh Hate Speech`** (`"Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!"`).
  2. Klik **`Kirim`**.
- **Apa yang ditunjukkan (Poin Utama NLP):**
  - Tunjukkan perbandingan **Teks Mentah (Raw)** vs **Teks Ternormalisasi (Clean)**:
    - Raw: `Dsar p3nipu, brani nya cuman ngumpet di blakang keyboard!!1!`
    - Clean: `dasar penipu berani nya cuman ngumpet di belakang keyboard`
  - Tunjukkan *chip* transformasi praproses (`p3nipu → penipu`, `dsar → dasar`, `brani → berani`, `blakang → belakang`).
  - Tunjukkan **Alasan Klasifikasi**, daftar token pemicu, dan penanda **`Perlu Tinjauan Admin`** (muncul otomatis jika skor keyakinan model `< 75%`).

### Tahap 5 — Demo *Hybrid Guard* (Opsional / Jika Ditanya Kasus di Luar Data Latih)
- **Aksi:** Di kotak uji cepat dalam panel **NusaGuard AI Inspector**, ketik:
  - `"kau super jelek, konten ga guna"` atau
  - `"Cek IG kita kak, sedia peninggi badan hub wa.me/628123"`
  lalu klik **`Uji`**.
- **Narasi singkat:**
  > *"Karena model TF-IDF memiliki keterbatasan pada kata di luar kosakata latihnya, kami menambahkan filter hibrida (ML + Rule Guard) untuk menangkap tautan promosi maupun kata penghinaan yang terlewat, dan alasannya ditampilkan secara transparan di Inspector."*

### Tahap 6 — Peran Moderator (*Human-in-the-Loop*) & Persistensi SQLite (`± 45 detik`)
- **Aksi:**
  1. Pindah ke tab **`Karantina`** di dalam panel **NusaGuard AI Inspector**.
  2. Klik **`Lihat Pipeline`** pada salah satu komentar karantina untuk membuktikan moderator bisa menginspeksi ulang proses NLP-nya.
  3. Klik **`Pulihkan ke Publik`** pada satu komentar → tunjukkan komentar tersebut pindah ke feed publik dengan badge **`Dipulihkan Admin`**.
  4. Klik ikon **Hapus** pada salah satu komentar.
  5. Tekan **`F5` (Refresh Browser)** → tunjukkan komentar dan statusnya tetap tersimpan karena sudah terhubung ke database **SQLite** (`backend/data/nusaguard.db`).

---

## 3. Antisipasi Pertanyaan Penguji

- **Kenapa memakai arsitektur terpisah (Next.js + FastAPI) daripada Streamlit/Gradio?**
  Agar menyerupai arsitektur portal berita produksi nyata yang *decoupled*, responsif, dan memiliki kontrak REST API yang jelas (`/api/health`, `/api/predict`, `/api/comments`).
- **Bagaimana kalau file `.joblib` belum ada?**
  Backend memiliki mode `fallback_rule_based` otomatis agar aplikasi tetap berjalan tanpa *error* saat pengembangan.
- **Kenapa menggunakan pendekatan Hybrid (ML + Rule Guard)?**
  Pada proses *preprocessing*, URL dihapus sebelum masuk ke vektor TF-IDF sehingga spam berbasis tautan bisa terlewat; selain itu, model TF-IDF terbatas pada kosakata data latihnya. Filter hibrida berfungsi sebagai pengaman tambahan sekaligus menjaga transparansi keputusan.
