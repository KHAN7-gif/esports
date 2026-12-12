# EFOOTBALL CONSOLE

Kumpulan A–D (A1–D4), liga sepusingan, dua teratas ke suku akhir. Jadual menggunakan mata, perbezaan gol, gol dijaringkan; admin memutuskan seri selebihnya. Keputusan kalah mati yang seri memerlukan keputusan penalti. Paparan awam baca sahaja. Borang awam meminta nama sahaja dan admin menetapkan pasukan; tiada nama peserta pada papan keputusan.

## Pratonton
Jalankan `python -m http.server 8000` di folder ini, kemudian buka http://localhost:8000. Dengan API kosong, semua perubahan hanya dalam pelayar yang sama. Kali pertama buka Admin, tetapkan kata laluan ujian pada pelayar. Ini bukan perlindungan keselamatan untuk laman awam. Jangan gunakan mod ini untuk keputusan rasmi. Ujian logik: `node --test tests.mjs`.

## Versi online (belum dikonfigurasi)
1. GitHub Pages sajikan fail `index.html`, `app.mjs`, `engine.mjs`, `config.mjs` daripada folder penerbitan.
2. Sediakan Worker + D1 dalam akaun Cloudflare pemilik; gunakan `wrangler.example.toml` sebagai templat dan jalankan `schema.sql` pada D1. Tetapkan PUBLIC_ORIGIN kepada asal laman GitHub Pages (tanpa laluan /repo). Worker API dan admin mesti di HTTPS.
3. Tetapkan `ADMIN_KEY` sebagai secret Worker; jana kunci rawak kuat (contoh `openssl rand -hex 32`). Jangan letak kunci dalam repo, fail JS atau chat. Isikan alamat HTTPS Worker dalam `config.mjs` tanpa garis miring di hujung.
4. Sebelum buka pendaftaran sebenar, tetapkan had permintaan untuk POST /register, tetapkan notis ringkas penggunaan/pelupusan nama mengikut polisi penganjur, dan tukar REGISTRATION_OPEN kepada "true" bila pendaftaran dibuka. Tutup semula selepas tarikh akhir. Asingkan data ujian daripada data peserta.
5. Uji pada dua peranti: daftar nama, semak nama hanya dalam admin, tetapkan pasukan, masukkan skor dan semak ia muncul pada paparan awam. Sahkan pengguna tanpa kunci tidak dapat menyunting atau membaca senarai peserta.

Pertukaran peserta dalam perlawanan kalah mati membatalkan skor bergantung yang tersimpan supaya skor lama tidak dikaitkan kepada pasukan baharu. Suntingan menggunakan semakan versi pada pelayan.
