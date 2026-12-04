# Everglow — Hias Pohon Natal 3D Bersama

Web app gamifikasi **Mobile-First 3D** untuk menghias pohon Natal bersama pasangan, teman, atau keluarga (**maksimal 4 orang per grup**). Di-host **100% static di GitHub Pages** dengan **custom domain** tanpa perlu server sendiri.

## Fitur Utama
- **Login Gmail (Google Sign-In)** & grup persisten lintas perangkat (HP/laptop).
- **Pohon Natal 3D Detail** (Three.js + React Three Fiber): putar 360°, zoom, lampu kabel melilit (*twinkle / steady / wave*), salju 3D, dan kado di bawah pohon.
- **Koleksi Ornamen 3D Lengkap**: bola kaca/metalik, lonceng, pita, permen tongkat, kue jahe, kristal salju, lentera, buah pinus, **Kartu Harapan (Wish Tag)**, dan **Bingkai Foto Polaroid 3D** langsung dari galeri HP.
- **5 Tema Berurutan (Level = Tema, Santai Semua)**: *Classic Cozy*, *Winter Wonderland*, *Candy & Gingerbread*, *Midnight Starlight*, dan *Rustic Nordic*.
- **Gamifikasi Santai**: *Christmas Spirit Meter*, 3 mini-quest per tema untuk membuka **Tree Topper 3D**, **Submit Bersama (Ready Check)**, **Galeri Kenangan 3D**, **Quick Reactions**, dan **Export Foto Kartu Ucapan (PNG)**.

---

## Cara Deploy 100% Gratis di GitHub Pages + Custom Domain (Tanpa Server)

### 1. Setup Firebase (Spark Plan / Gratis)
1. Buka [Firebase Console](https://console.firebase.google.com/) → buat project baru (misal `everglow-tree`).
2. **Aktifkan Login Gmail:** Buka **Authentication → Sign-in method → Google → Enable**.
3. **Daftarkan Domain Anda:** Buka **Authentication → Settings → Authorized domains** → tambahkan:
   - `stephenprasetyachrismawan.github.io`
   - Custom domain Anda (misal `everglow.domainanda.com`).
4. **Aktifkan Realtime Database:** Buka **Realtime Database → Create Database** (pilih lokasi terdekat, misal `asia-southeast1`).
5. **Pasang Security Rules:** Salin isi file `firebase.rules.json` ke tab **Rules** di Firebase Realtime Database lalu klik **Publish**.
6. **Ambil Web Config:** Buka **Project Settings → General → Your apps → Add Web App**, lalu catat 7 nilai config-nya.

### 2. Masukkan Secrets ke GitHub Repository
Di repo GitHub Anda, buka **Settings → Secrets and variables → Actions → New repository secret**, lalu tambahkan 7 secret berikut:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_DATABASE_URL`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### 3. Aktifkan GitHub Pages & Custom Domain
1. Di repo GitHub, buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Untuk **Custom Domain**:
   - Tambahkan file `public/CNAME` berisi domain Anda (misal `everglow.domainanda.com`), **atau** isi langsung di kolom **Custom domain** pada halaman Settings → Pages.
   - Di penyedia DNS domain Anda, buat record `CNAME` mengarah ke `stephenprasetyachrismawan.github.io` (untuk subdomain) atau 4 `A` record GitHub Pages (untuk apex domain).
   - Centang **Enforce HTTPS**.
3. Push ke branch `main` — workflow `.github/workflows/deploy.yml` akan otomatis build & publish!

---

## Pengembangan Lokal
```bash
npm install
npm run dev
```
*(Jika `.env.local` belum diisi, aplikasi otomatis berjalan dalam **Mode Preview Lokal** menggunakan `localStorage` sehingga semua fitur 3D, grup, tema, foto, dan galeri bisa langsung dicoba.)*
