# Everglow

Aplikasi menghias pohon Natal 3D bersama hingga empat anggota. Mode lokal menyimpan data di browser dan tidak menyinkronkannya ke perangkat lain. Mode Supabase disiapkan untuk autentikasi Google, grup, perubahan pohon, dan foto privat.

## Menjalankan lokal

```bash
npm ci
npm run dev
npm run build
npm run lint
npm run test:database
```

Tanpa konfigurasi cloud yang diaktifkan, aplikasi berjalan dalam mode lokal. Pengujian database memakai PostgreSQL lokal berbasis PGlite, bukan proyek Supabase online.

## Menyiapkan Supabase

1. Tinjau kedua file di `supabase/migrations`. Baseline membuat tabel dan kebijakan untuk proyek baru; migrasi kedua mengganti fungsi edit agar semua anggota harus siap sebelum tema selesai dan menambahkan tabel ke publikasi Realtime. Keduanya telah diterapkan pada proyek `christmas-tree` dan tercatat dalam riwayat migrasi. Jika proyek sudah memiliki tabel atau bucket, bandingkan terlebih dahulu strukturnya; jangan menjalankan migrasi lama dua kali atau memperbaiki riwayat secara membabi buta.
2. Di Supabase Authentication, aktifkan Google dengan kredensial OAuth yang dibuat pemilik proyek. Tambahkan URL aplikasi ke daftar redirect yang diizinkan. Jangan masukkan client secret atau service-role key ke aplikasi frontend.
3. Salin `.env.example` ke `.env.local`. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dengan nilai publik proyek. Setelah migrasi dan Google OAuth selesai dikonfigurasi, atur `VITE_SUPABASE_ENABLED=true`. Tombol main lokal tetap tersedia.
4. Untuk GitHub Pages, konfigurasi frontend publik tersedia di `.env.production`. Pastikan URL deployment diizinkan sebagai redirect Supabase dan domain disetujui di penyedia OAuth. Workflow membangun dan menerbitkan saat push ke `main`.

Tautan undangan berisi kode grup acak dan harus dibagikan hanya kepada orang yang hendak diundang. Foto disimpan sebagai JPEG di bucket privat `everglow-photos`, dengan kebijakan akses yang menggunakan keanggotaan grup. Semua anggota grup, termasuk yang offline, harus menandai siap sebelum tema dapat selesai. Saat ini belum ada fitur keluar dari grup, indikator kehadiran lintas perangkat, atau reaksi lintas perangkat di mode Supabase.

## Status aset

Aset model dan panorama pada `public/` berasal dari repository yang ada. Lisensi sumber individualnya belum ditemukan di repository; verifikasi hak pakai sebelum distribusi publik. Perubahan terbaru memakai aset yang sama, tanpa menambahkan aset pihak ketiga.
