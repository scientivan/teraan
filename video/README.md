# Remotion Demo Teraan

**[Fakta]** Folder ini berisi tiga frame review dan komposisi 1920×1080 pada 30 fps. Naskah dan urutan klip ada di [DEMO.md](../DEMO.md).

## Frame review

Gunakan Node 24. Simpan tangkapan Portfolio 1470×808 dari app live di `public/clips/portfolio-preview.png`, lalu jalankan dari folder `video`.

~~~sh
npm ci
npm run typecheck
npm run stills
~~~

Lihat `out/opening.png`, `out/app.png`, dan `out/evaluation.png`. `npm run studio` membuka proyek di browser.

## Potongan app

**[Fakta]** Komposisi `AppPictureEdit` memakai [daftar potongan](src/app-cut.json) dari rekaman di [catatan demo](../DEMO.md#catatan-rekaman). Bagian ini berlangsung 152 detik dan menempati 0:20 sampai 2:52 di video lengkap.

Jalankan `npm run prepare:footage` untuk menautkan file asli dari `~/Movies/Teraan-demo` ke `public/clips`. Bila sumber berada di volume lain, gunakan `npm run prepare:footage -- /path/ke/rekaman`. Tautan tersebut tidak menggandakan ukuran klip. Buka `AppPictureEdit` di Studio untuk memeriksa detail potongan.

## Render tanpa audio

**[Fakta]** `TeraanDemo` menampilkan [cue bahasa Inggris](src/captions-en.json) dari naskah final di bar caption. `npm run subtitles` mengekspor cue yang sama ke `out/teraan-demo-en.srt`. Untuk ekspor Remotion tanpa audio, jalankan `npm run render:silent`. MP4 ditulis ke `out/teraan-demo-silent.mp4`.

## Menyesuaikan dengan narasi aktual

Jalankan `npm run hook:stills` untuk merender frame 2, 5, dan 11 detik dari komposisi `Hook`. `TeraanDemo` memakai hook pada 0:00–0:12 dan slide pembuka ringkas pada 0:12–0:20. Isi `edit.hookPartnerCues` dengan detik relatif hook untuk onset `ens`, `hedera`, dan `uniswap` pada narasi Dien. Komposisi mandiri `Hook` memakai caption review.

1. Tautkan rekaman dengan `npm run prepare:footage`. Komposisi penuh menggunakan daftar potongan app secara default. Jika perlu geser potongan mengikuti narasi, salin daftar itu ke `edit.clips` di `out/edit.json`. Pertahankan total 4.560 frame dan kecepatan asli.
2. Isi `edit.narration` dengan path suara Dien, misalnya `audio/dien.wav`. Isi `edit.captions` dengan cue teks, `startMs`, `endMs`, `timestampMs`, dan `confidence` sesuai suara aktual. Tinjau tiap cue agar maksimal dua baris.
3. Periksa ruang kosong untuk keluaran dan berkas sementara. Setelah itu, jalankan `npm run render` dan periksa format, durasi 230 detik, serta audio dengan `ffprobe` dan pemutaran.

`out/edit.json` membungkus `narration`, `captions`, `hookPartnerCues`, dan penggantian `clips` opsional dalam objek `edit`. File media dan render berada di luar Git.
