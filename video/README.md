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

## Rakit setelah persetujuan

Jalankan `npm run hook:stills` untuk merender frame 2, 5, dan 11 detik dari komposisi `Hook`. `TeraanDemo` memakai hook pada 0:00–0:12 dan slide pembuka ringkas pada 0:12–0:20. Isi `edit.hookPartnerCues` dengan detik relatif hook untuk onset `ens`, `hedera`, dan `uniswap` pada narasi Dien. Komposisi mandiri memakai cue dan caption sementara untuk review.

1. Simpan rekaman di `public/clips/`. Ambil dimensi setiap klip pakai `ffprobe`. Gunakan ukuran piksel file asli untuk kalkulasi crop.
2. Potong jeda dengan beberapa potongan dari sumber yang sama. Setiap elemen `clips` di `out/edit.json` memakai `id`, `src` relatif terhadap `public/`, `width`, `height`, `startFrame`, `durationInFrames`, dan `proof`. Gunakan `detail` untuk konteks bukti. Opsional, isi `crop` dengan `left`, `top`, `right`, dan `bottom` dalam piksel sumber. `logo` bernilai `phala` untuk bukti TEE. Jumlah potongan app harus 4.560 frame. Urutan adalah urutan edit.
3. Isi `edit.narration` dengan path trek suara Dien, misalnya `audio/dien.wav`. Isi `edit.captions` dengan cue teks, `startMs`, `endMs`, `timestampMs`, dan `confidence` sesuai suara aktual. Tinjau tiap cue agar maksimal dua baris.
4. Jalankan `npm run render`. Periksa format, durasi 230 detik, audio, serta isi akhir dengan `ffprobe` dan pemutaran.

`out/edit.json` membungkus `clips`, `narration`, dan `captions` dalam objek `edit`. Jangan gunakan still review sebagai pengganti klip live pada ekspor. File media dan render berada di luar Git.
