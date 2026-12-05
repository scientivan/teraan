# Teraan — Protokol Evaluasi dan Catatan Hasil

**[Fakta]** File ini memuat rencana evaluasi. Run pembanding dan bukti end-to-end belum dicatat. Gunakan [kriteria produk](../PRODUCT.md#definisi-metrik-dan-uji-penerimaan) dan [paket build langsung](IMPLEMENTATION_PLAN.md#workflow-build-langsung) sebagai acuan.

## Protokol Sebelum Menyetel Agent

**[Inferensi]** Pisahkan episode pengembangan dari episode uji. Bekukan manifest uji, mandat, posisi awal, horizon, waktu keputusan, jalur harga/likuiditas, aturan biaya, dan definisi metrik sebelum menyetel strategi atau memilih jasa baseline. Beri setiap run identitas versi kode, model, konfigurasi, dan dataset. Dalam replay, setiap mode hanya melihat informasi yang tersedia pada waktu keputusan. Pertahankan data publik, anggaran, mandat, dan kemampuan eksekusi yang sebanding.

| Mode | Kebijakan pembelian |
|---|---|
| **Mandiri** | Agent menggunakan data publik, perhitungan stres, dan quote yang tersedia. Pembelian jasa dinonaktifkan. |
| **Pembelian tetap** | Kunci satu versi jasa yang dipilih dari kasus pengembangan. Pada setiap titik yang memenuhi batas biaya, cakupan, dan waktu, coba jasa itu dengan verifikasi dan retry yang sama. |
| **Teraan** | Agent memilih kapan membutuhkan jasa, jenis dan versi yang tepat, dan apakah perlu merangkai hasil dengan jasa kedua. Semua biaya jasa dihitung. |

**[Inferensi]** Jalankan ketiga mode pada episode yang sama. Sertakan kasus data publik cukup, perubahan komposisi LP yang memengaruhi keputusan, serta pergeseran likuiditas atau quote yang mengubah pembagian aksi. Simpan kasus yang merugikan atau gagal dalam hasil. Jika memakai replay sintetis untuk menguji aritmetika, beri label fixture dan catat sumber data untuk evaluasi yang akan diklaim.

| Metrik | Pelaporan |
|---|---|
| **Pelanggaran eksposur** | Jumlah dan proporsi episode yang melampaui batas, dihitung sekali per episode pada titik evaluasi yang sudah dibekukan. |
| **Aset terjual berlebih** | Selisih positif terhadap jumlah minimum yang layak pada replay dengan kendala yang sama. Nyatakan satuannya dan laporkan episode yang targetnya tidak layak secara terpisah. |
| **Biaya total** | Fee jasa yang diselesaikan, gas, fee DEX, dan selisih eksekusi terhadap acuan dalam satu mata uang. Hindari menghitung dua kali fee yang sudah tercermin pada harga eksekusi. |

**[Inferensi]** Teraan vs Mandiri menunjukkan manfaat akses ke jasa. Teraan vs Pembelian tetap menguji manfaat memilih jasa. Untuk kasus yang disorot, simpan **data yang sama → pertanyaan yang tersisa → jawaban yang dipakai → perubahan aksi → hasil dan biaya**. Jika quote baru menyebabkan perubahan dan tersedia bagi semua mode, atribusikan perubahan pada quote. Catat manfaat yang belum terbukti bila hasil tidak mendukung klaim. Jika ingin mengklaim dampak pemilihan penjual, ulangi dengan jenis jasa serta waktu yang sama dan versi penjual lain yang memenuhi syarat.

## Matriks Penerimaan

| Uji | Prosedur dan hasil yang diharapkan | Status | Bukti aktual |
|---|---|---|---|
| **U01 Mandat terpandu** | Baca portfolio, pilih tujuan, jawab pertanyaan lanjutan, dan edit anggaran. Cek mandat ambigu tanpa otorisasi dan persetujuan dana yang terpisah. | Belum diuji | — |
| **U02 Nama, wewenang, dan pencabutan** | Resolve dua versi dari ENS. Uji penjual biasa mencoba menerbitkan status verifier. Cabut satu versi dan cek bahwa penawaran tersebut tidak lagi dipakai. | Belum diuji | — |
| **U03 Mandiri versus membeli** | Gunakan snapshot publik yang cukup dan kasus sulit. Catat keputusan awal, dua kemungkinan, perbedaan aksi, pilihan jasa atau alasan tidak membeli, dan fee. | Belum diuji | — |
| **U04 Fee setelah bukti** | Jalankan hasil sah dan bukti yang tidak sesuai. Cocokkan status pembayaran serta receipt atau riwayat saldo yang mendukung setiap kesimpulan. | Belum diuji | — |
| **U05 Retry dan status ambigu** | Coba permintaan yang sama dua kali, uji reservasi bersamaan, lalu cek receipt sebelum retry saat status submission belum pasti. Periksa fee atau aksi ganda. | Belum diuji | — |
| **U06 Persetujuan dan perubahan quote** | Ubah quote, ukuran, atau revisi mandat setelah preview. Cek bahwa wallet meminta persetujuan baru bila perlu dan menolak aksi di luar batas. | Belum diuji | — |
| **U07 Tindakan Uniswap ke Hedera** | Gunakan hasil aktual Uniswap untuk menghitung ulang ukuran Hedera. Periksa receipt kedua tindakan pada kasus yang memakai dua jaringan. | Belum diuji | — |
| **U08 Replay pembanding** | Jalankan ketiga mode, simpan hasil per episode, dan hitung ulang tiga metrik serta dua perbandingan. | Belum diuji | — |
| **U09 Run demo** | Cocokkan katalog, proof, fee, persetujuan, transaksi, hasil uji, dan penutup partner dengan artefak yang dipakai dalam video. | Belum diuji | — |

## Manifest Run

| Run ID | Commit, model, dan konfigurasi | Lingkungan dan dataset | Mandat, versi jasa, horizon | Bukti setup/log | Status |
|---|---|---|---|---|---|
| — | — | — | — | — | Belum dijalankan |

## Hasil yang Bisa Dikutip

| Metrik | Mandiri | Pembelian tetap | Teraan | Bukti sumber |
|---|---|---|---|---|
| Episode melampaui batas / total episode | — | — | — | — |
| Aset terjual berlebih, unit | — | — | — | — |
| Biaya total termasuk jasa, mata uang | — | — | — | — |

**[Fakta]** Belum ada hasil untuk kedua perbandingan. Tambahkan kesimpulan setelah tabel dapat direproduksi dari hasil per episode. Tautkan build dan bukti yang dipakai ke [DEMO.md](../DEMO.md).

## Catatan Saat Pengujian

| Tanggal/WIB | ID uji atau run | Hasil aktual | Ketidakpastian atau kegagalan | Bukti dan tindak lanjut |
|---|---|---|---|---|
| — | — | — | — | — |
