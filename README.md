# tugas2 - Website Deteksi Wajah

Website sederhana untuk mendeteksi wajah menggunakan kamera atau file gambar.

## Files

- `index.html` — halaman utama dan antarmuka pengguna.
- `styles.css` — gaya tampilan responsif.
- `script.js` — logika deteksi wajah dengan `face-api.js`.

## Cara menjalankan

1. Buka folder `tugas2`.
2. Jalankan server lokal sederhana, misalnya:
   - `python3 -m http.server 8000`
3. Buka `http://127.0.0.1:8000` di browser.

## Fitur

- Deteksi wajah real-time dari kamera.
- Unggah gambar untuk mendeteksi wajah.
- Menampilkan kotak deteksi di atas wajah.

## Catatan

Model `face-api.js` dimuat dari CDN. Pastikan koneksi internet tersedia saat pertama kali membuka halaman.
