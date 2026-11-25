import type { CommentItem, NewsPost } from "@/types/moderation";

export const NEWS_POSTS: NewsPost[] = [
  {
    id: "post-nlp-moderasi",
    category: "Teknologi & AI",
    title:
      "Menjaga Kualitas Diskusi Daring di Tengah Derasnya Komentar Otomatis dan Bahasa Campuran",
    excerpt:
      "Portal berita nasional mulai mengadopsi normalisasi teks leetspeak dan kamus slang real-time untuk menyaring spam tanpa membungkam aspirasi pembaca.",
    paragraphs: [
      "JAKARTA — Ruang kolom komentar pada portal berita daring di Indonesia kerap menjadi titik temu gagasan warga, namun di saat yang sama rentan disusupi promosi massal, tautan mencurigakan, hingga serangan personal yang merusak kualitas dialog publik.",
      "Tantangan utama moderasi otomatis di Indonesia terletak pada variasi bahasa sehari-hari yang sangat dinamis. Pengguna sering mencampurkan singkatan, kata tidak baku, maupun penggantian huruf dengan angka (leetspeak) untuk mengelabui penyaring kata kunci konvensional.",
      "Melalui integrasi sistem pemrosesan bahasa alami seperti NusaGuard AI, setiap komentar yang masuk dinormalisasi terlebih dahulu sebelum diklasifikasikan secara real-time. Komentar konstruktif langsung tayang di ruang publik, sementara spam dan ujaran kebencian otomatis masuk ke karantina redaksi.",
    ],
    imageUrl: "/images/post-nlp.jpg",
    imageAlt: "Ilustrasi editorial meja kerja jurnalis dan moderasi komentar digital",
    author: "Nadia Kusuma",
    authorRole: "Editor Teknologi",
    publishedAt: "25 Nov 2026 · 14:20 WIB",
    readTime: "4 menit baca",
    likes: 184,
  },
  {
    id: "post-qris-umkm",
    category: "Ekonomi Digital",
    title:
      "Transaksi QRIS Lintas Daerah Tumbuh 42 Persen, Pelaku UMKM Dorong Keamanan Akun Pedagang",
    excerpt:
      "Peningkatan adopsi pembayaran digital di pasar tradisional memicu kebutuhan edukasi keamanan siber agar pedagang tidak terjebak tautan phishing.",
    paragraphs: [
      "BANDUNG — Adopsi pembayaran berbasis kode QR di sentra kuliner dan pasar rakyat terus mencatat lonjakan signifikan sepanjang kuartal keempat tahun ini.",
      "Meski mempermudah pencatatan kas harian, sejumlah asosiasi pedagang kecil menyoroti maraknya pesan promosi palsu dan tautan penipuan yang menyasar grup komunitas usaha mikro di media sosial.",
      "Pengamat ekonomi digital menilai kolaborasi antara penyedia platform, perbankan, dan sistem moderasi komentar otomatis sangat krusial untuk memutus rantai penyebaran tautan berbahaya di ruang diskusi publik.",
    ],
    imageUrl: "/images/post-qris.jpg",
    imageAlt: "Pembayaran digital QRIS di gerai kopi UMKM Indonesia",
    author: "Bagas Prakoso",
    authorRole: "Jurnalis Ekonomi",
    publishedAt: "25 Nov 2026 · 11:05 WIB",
    readTime: "3 menit baca",
    likes: 129,
  },
  {
    id: "post-literasi-digital",
    category: "Kebijakan Publik",
    title:
      "Regulasi Ruang Digital 2026: Platform Berita Wajib Sediakan Mekanisme Banding Moderasi",
    excerpt:
      "Kebijakan baru menekankan transparansi alasan pemblokiran komentar serta hak pemulihan oleh moderator manusia bila terjadi salah deteksi.",
    paragraphs: [
      "SURABAYA — Kementerian terkait menegaskan bahwa penggunaan kecerdasan buatan dalam moderasi konten wajib disertai mekanisme peninjauan ulang oleh manusia (human-in-the-loop).",
      "Langkah ini diambil untuk mencegah terjadinya false positive pada komentar kritis warga yang menggunakan gaya bahasa daerah atau istilah populer yang belum dikenal model.",
      "Dengan adanya panel karantina dan fitur pemulihan komentar oleh admin redaksi, keseimbangan antara keamanan ruang publik dan kebebasan berpendapat diharapkan tetap terjaga.",
    ],
    author: "Rendra Mahendra",
    authorRole: "Koresponden Kebijakan",
    publishedAt: "24 Nov 2026 · 19:40 WIB",
    readTime: "5 menit baca",
    likes: 247,
  },
];

export const INITIAL_COMMENTS: CommentItem[] = [
  {
    id: "init-1",
    postId: "post-nlp-moderasi",
    author: "Rina_Wijayanti",
    text: "Setuju sekali dengan poin normalisasi bahasa slang. Banyak komentar warga yang sebenarnya baik tapi pakai singkatan.",
    label: "aman",
    confidence: 0.96,
    timestamp: "10 menit lalu",
  },
  {
    id: "init-2",
    postId: "post-nlp-moderasi",
    author: "Dimas_Pratama",
    text: "Semoga media nasional lain juga mulai pakai filter komentar seperti ini biar diskusi beritanya lebih sehat.",
    label: "aman",
    confidence: 0.94,
    timestamp: "4 menit lalu",
  },
  {
    id: "init-3",
    postId: "post-qris-umkm",
    author: "Sari_Kuliner",
    text: "Di pasar tempat saya jualan hampir semua sudah pakai QRIS, memang sangat membantu pencatatan omzet.",
    label: "aman",
    confidence: 0.95,
    timestamp: "22 menit lalu",
  },
  {
    id: "init-4",
    postId: "post-literasi-digital",
    author: "Hendra_Law",
    text: "Fitur pemulihan oleh moderator manusia itu wajib ada supaya kritik konstruktif tidak ikut terhapus otomatis.",
    label: "aman",
    confidence: 0.93,
    timestamp: "1 jam lalu",
  },
];
