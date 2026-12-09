# e-MMI EduShare

Aplikasi web pusat sumber pengurusan dan perkongsian bahan **Menggantikan Masa Instruksional (MMI)** bagi sekolah menengah Malaysia (Tingkatan 1 hingga Tingkatan 5).

## 1. Prasyarat
- Node.js v18 atau v20+
- Akaun Firebase ([console.firebase.google.com](https://console.firebase.google.com))
- Firebase CLI (`npm install -g firebase-tools`)

## 2. Pemasangan & Menjalankan Aplikasi
1. Pasang dependencies:
   ```bash
   npm install
   ```
2. Salin templat pemboleh ubah persekitaran:
   ```bash
   cp .env.example .env
   ```
3. Jalankan pelayan pembangunan:
   ```bash
   npm run dev
   ```
   > **Nota:** Jika konfigurasi Firebase belum diisi dalam `.env` atau `firebase-applet-config.json`, aplikasi berjalan dalam **Mod Pratonton (DEMO)** menggunakan data contoh berlabel `DEMO` dan menyekat operasi tulis/muat naik dengan selamat.

## 3. Konfigurasi Firebase (Authentication, Firestore & Storage)
1. Cipta projek di **Firebase Console** (atau gunakan ID projek sedia ada yang anda miliki).
2. Aktifkan **Authentication > Sign-in method > Google**.
   - Tambah domain aplikasi anda (cth: `localhost` dan domain Cloud Run/Firebase Hosting) di **Authorized domains**.
3. Aktifkan **Cloud Firestore** (Production mode).
4. Aktifkan **Firebase Storage**.
5. Daftar aplikasi Web di *Project Settings* dan masukkan nilai ke dalam `.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_MAX_FILE_SIZE_MB=20
   ```
6. Deploy aturan keselamatan & indeks:
   ```bash
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
7. Konfigurasi CORS Storage untuk ciri **Simpan untuk Akses Offline**:
   ```bash
   gsutil cors set cors.json gs://<NAMA_BUCKET_STORAGE_ANDA>
   ```
8. Selepas log masuk pertama kali, buka modul **Mata Pelajaran** dan klik **"Muat Senarai Subjek Asas KSSM"** untuk mengisi koleksi `subjects`.

## 4. Integrasi Google Apps Script & Google Drive (`BAHAN MMI`)
Untuk membolehkan semua guru memuat naik fail terus ke folder Google Drive `BAHAN MMI` (`1P81qnDoVko7Q4DKTBOdvBmd5JHLgUKzx`) tanpa had pengguna ujian OAuth atau akses Editor peribadi:
1. Log masuk ke [script.google.com](https://script.google.com) menggunakan akaun pemilik folder `BAHAN MMI` (`sekolah-5098-pgb@moe-dl.edu.my`).
2. Cipta projek baharu dan tampal keseluruhan kod daripada `google-apps-script/Code.gs`.
3. (Pilihan) Jika mahu log rekod automatik ke Google Sheets, tetapkan `SHEET_ID` di **Project Settings > Script Properties**.
4. Klik **Deploy > New deployment > Web app**:
   - **Execute as**: `Me (sekolah-5098-pgb@moe-dl.edu.my)`
   - **Who has access**: `Anyone`
5. Salin Web App URL (`/exec`) dan tetapkan sebagai `VITE_GAS_WEBHOOK_URL` dalam `.env` atau Environment Variables / Secrets aplikasi.

## 5. Build Pengeluaran
```bash
npm run build
```
