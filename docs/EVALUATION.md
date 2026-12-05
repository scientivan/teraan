# Teraan — Protokol Evaluasi dan Catatan Hasil

**[Fakta]** File ini memuat protokol evaluasi dan hasil replay tiga mode (6 Des 2026). Bukti end-to-end testnet ada di [HEDERA.md](../HEDERA.md). Gunakan [kriteria produk](../PRODUCT.md#definisi-metrik-dan-uji-penerimaan) dan [paket build langsung](IMPLEMENTATION_PLAN.md#workflow-build-langsung) sebagai acuan.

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
| `eval-6da3b5f` | Commit `6da3b5f`; kebijakan `lib/agent/policy.ts`; jawaban penjual dari kode tersegel asli di sandbox QuickJS yang sama | Replay sintetis `eval/episodes.json` (60 episode, seed 1000–1059), kuotasi dikalibrasi ke kuotasi testnet | Mandat per episode (batas 1,02–1,7× eksposur awal, horizon 24 jam, 30% mewajibkan path replay); katalog stress-a, stress-b, exit | `eval/test-manifest.json` sha256 `d0f8b020…7d361127` di-commit `9593eb4` sebelum kebijakan dijalankan; hasil `eval/results/6da3b5f.json` | Selesai |

## Hasil yang Bisa Dikutip

| Metrik | Mandiri | Pembelian tetap | Teraan | Bukti sumber |
|---|---|---|---|---|
| Episode melampaui batas / total episode (test) | 11/40 | 4/40 | 4/40 | `eval/results/6da3b5f.json` |
| Dikembalikan ke pengguna (rencana tidak layak) | 18/40 | 5/40 | 5/40 | sama |
| Aset terjual melebihi minimum mandat, unit | 1094,93 | 0 | 0 | sama |
| Jawaban tanpa skenario wajib mandat | 0 | 12 | 0 | sama |
| Fee jasa, HBAR (jumlah pembelian) | 0 (0) | 12 (40) | 16,8 (42) | sama |
| Biaya total, unit USDC (eksekusi + fee, 1 HBAR = 1,6 unit) | 3,67 | 22,81 | 30,49 | sama |

**[Fakta]** Hasil di atas direproduksi dengan `npx tsx eval/generate.ts` lalu `npx tsx eval/run.ts all` (perlu `MOCK_SEAL_KEY` untuk membuka kode penjual). Halaman `/app/eval` menampilkan angka yang sama.

**[Inferensi] Teraan vs Mandiri.** Akses ke jawaban terverifikasi menurunkan pelanggaran dari 11 ke 4 dan pengembalian ke pengguna dari 18 ke 5. Sebabnya, batas atas publik (sensitivitas LP linear) terlalu longgar, sehingga sering menuntut pengurangan di atas batas jual 150 unit. Mandiri yang tidak dikembalikan menjual 1094,93 unit lebih dari yang dituntut mandat.

**[Inferensi] Teraan vs Pembelian tetap.** Rencana dan hasilnya identik di 40 episode. Teraan membayar 4,8 HBAR lebih karena membeli stress-b (yang menguji jalur harga) saat mandat mewajibkannya. Pembelian tetap memakai jawaban tanpa skenario wajib itu di 12 episode. Di set ini batas publik selalu membuat rencana terbuka, jadi Teraan tidak pernah melewatkan pembelian. Klaim "membeli hanya bila perlu" **belum terbukti** oleh eval ini.

**[Fakta]** Dari empat pelanggaran Teraan, tiga (ep-32, ep-44, ep-51) adalah episode yang dikembalikan ke pengguna karena pengurangan yang dituntut (236–278 unit) melebihi batas jual 150, jadi agent tidak bertindak. Satu (ep-58) menjual tepat minimum stres (119,11 unit), tetapi jalur terealisasi menuntut 141,8 unit, yaitu di luar skenario stres mandat. Tautkan build dan bukti yang dipakai ke [DEMO.md](../DEMO.md).

## Catatan Saat Pengujian

| Tanggal/WIB | ID uji atau run | Hasil aktual | Ketidakpastian atau kegagalan | Bukti dan tindak lanjut |
|---|---|---|---|---|
| 6 Des 02:54 | `eval-generate` | 60 episode dibuat; manifest test dibekukan (`9593eb4`) | Data sintetis, bukan histori pasar | `eval/test-manifest.json` |
| 6 Des 02:56 | `eval-dev` | Dua perbaikan dari 20 episode dev: lewati pembelian exit bila pengurangan melebihi batas jual; ukur kelebihan jual terhadap minimum stres mandat, bukan jalur yang terealisasi | Definisi metrik diubah setelah melihat dev, sebelum test dijalankan | `6da3b5f` |
| 6 Des 02:57 | `eval-6da3b5f` | Test dijalankan sekali, hasil di tabel atas | Teraan tidak lebih murah dari pembelian tetap | `eval/results/6da3b5f.json` |

## Eval v2: Harga ETH Nyata dan Mode Gemini

**[Fakta]** v2 mengganti jalur harga sintetis dengan candle ETH-USD per jam dari Coinbase (1 Des 2025 sampai 1 Des 2026, `eval/data/eth-usd-1h.json`). Posisi, mandat, dan kuotasi tetap dibangkitkan dengan seed yang sama seperti v1. Episode dev diambil dari paruh pertama tahun, episode test dari paruh kedua. Manifest test v2 (sha256 `e7a08a42…88ba6184`) di-commit `4a22142` sebelum kebijakan mana pun dijalankan. Mode baru **Teraan + Gemini** memakai `lib/agent/proposer.ts`: Gemini mengusulkan pembelian dan rencana, kode wallet menolaknya bila melanggar mandat.

| Metrik, 40 episode test | Mandiri | Pembelian tetap | Teraan (aturan) | Teraan + Gemini |
|---|---|---|---|---|
| Melampaui batas | 4 | 2 | 2 | 2 |
| Dikembalikan ke pengguna | 18 | 5 | 5 | 5 |
| Jual melebihi minimum mandat, unit | 1094,93 | 0 | 0 | 0 |
| Jawaban tanpa skenario wajib | 0 | 12 | 0 | 0 |
| Fee jasa, HBAR (pembelian) | 0 (0) | 12 (40) | 16,8 (42) | 16,3 (41) |
| Biaya total, unit | 3,67 | 22,81 | 30,49 | 29,69 |

**[Fakta]** Sumber: `eval/results/v2-5b17ee2-test.json`, dijalankan sekali. Gemini menolak membeli exit plan pada 31 dari 33 pertanyaan dengan alasan kedua kemungkinan menghasilkan rencana yang sama. Lima "override" seluruhnya adalah episode tanpa rencana yang memenuhi mandat (dikembalikan ke pengguna), bukan usulan Gemini yang ditolak. Gemini dan mode aturan memilih rencana yang sama di 39 episode. Di v2-38, Gemini melewatkan exit plan dan mencapai batas yang sama dengan biaya 0,75 unit, sementara mode aturan 1,55 unit.

**[Fakta]** Di v2-42, kedua mode Teraan tidak membeli apa pun karena puncak publik 246,76 sudah di bawah batas 261. Ini satu-satunya kasus "data publik cukup" di set test.

**[Inferensi]** Dengan harga nyata, pergerakan 24 jam terbesar hanya 8,89%, jauh di bawah skenario stres ±20%. Karena itu pelanggaran semua mode lebih sedikit dibanding v1. Manfaat Gemini atas aturan masih kecil (hemat 0,5 HBAR di satu episode). Klaim yang bisa dipertahankan: Gemini mengambil keputusan sendiri tanpa sekali pun melanggar mandat, dan menghindari pembelian yang tidak mengubah tindakan.

| Tanggal/WIB | ID uji atau run | Hasil aktual | Ketidakpastian atau kegagalan | Bukti |
|---|---|---|---|---|
| 6 Des 03:55 | `eval-v2-test` | Tabel di atas | Rate limit Gemini terjadi 8 kali dan semuanya tertangani oleh pergantian model. Jawaban Gemini tidak deterministik, jadi run ulang bisa sedikit berbeda | `eval/results/v2-5b17ee2-test.json` |
