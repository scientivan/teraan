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
| **U01 Mandat terpandu** | Baca portfolio, pilih tujuan, jawab pertanyaan lanjutan, dan edit anggaran. Cek mandat ambigu tanpa otorisasi dan persetujuan dana yang terpisah. | ✅ Lolos | `app/app/mandate/page.tsx`: dua pertanyaan lanjutan (saat batas terancam: rencana atau hanya beri tahu; cakupan: semua atau Hedera saja), field kosong atau bertentangan ditandai dan tombol Confirm nonaktif, tombol End session. Mode "hanya beri tahu" diuji `scripts/test/guards.ts` (outcome `notify`, eksekusi ditolak guard `outcome`). Eksekusi dana butuh passcode terpisah (`/api/agent/execute` 401 tanpa passcode). |
| **U02 Nama, wewenang, dan pencabutan** | Resolve dua versi dari ENS. Uji penjual biasa mencoba menerbitkan status verifier. Cabut satu versi dan cek bahwa penawaran tersebut tidak lagi dipakai. | ✅ Lolos | `scripts/ens/revoke.ts`, hasil di `deployments/sepolia-ens.json` `permissionTest`. Verifier mencabut stress-a ([tx](https://sepolia.etherscan.io/tx/0x140897b4e2dc5b3aeea4d95ed4989ba67adeb4d72ef8924344f59e444079d217)), agent menolak dengan alasan "ENS status revoked" dan memilih stress-b. Penjual mengubah endpoint tanpa proof baru ([tx](https://sepolia.etherscan.io/tx/0x62a26b93af14d14ad93e0b9d61e91e3adb46fcccaf39b121d20c11aee6c4bd30)), agent menolak dengan alasan "verifier proof missing or stale". Operator gagal menulis status verifier (uji negatif di [ENS.md](../ENS.md)). Repay naik ke v1.1.0, lalu ke v1.2.0 saat pindah ke Morpho di Unichain Sepolia ([listing](https://sepolia.etherscan.io/tx/0x488e356c6c5a8f6794345b9b5d15a2464e0baecd4081c262f49663cf80af1a05), [proof](https://sepolia.etherscan.io/tx/0xc9359d1c5e5a72cd69c664739302b20991ed74e679f39b37d4ebb0ac781c9308)). |
| **U03 Mandiri versus membeli** | Gunakan snapshot publik yang cukup dan kasus sulit. Catat keputusan awal, dua kemungkinan, perbedaan aksi, pilihan jasa atau alasan tidak membeli, dan fee. | ✅ Lolos | Preset "Demo, public data is enough" (batas 350): tahan, fee 0, tanpa pembelian. Preset "Demo, hard case" (batas 230): batas publik 157,72–328,25 mengapit batas, agent membeli stress-a 0,3 HBAR (HCS seq 33), puncak sebenarnya 240, rencana mengurangi 10 unit di Hedera (HCS seq 34). `scripts/demo/reset.ts --dry` memeriksa ketiga cabang sebelum rekaman. Preset "Demo, two services" (batas 185, slippage 0,3%): agent membeli stress-a 0,3 HBAR, lalu exit plan 0,5 HBAR karena jawabannya bisa menghemat 2,3 unit. Rencana berubah dari "split 45,51 Uniswap + 10 Hedera" (2,38 unit) ke "seller split 55,52 Uniswap + 0 Hedera" (0,085 unit), run `dec-mxb5s06f-4cd2` lewat CVM. |
| **U04 Fee setelah bukti** | Jalankan hasil sah dan bukti yang tidak sesuai. Cocokkan status pembayaran serta receipt atau riwayat saldo yang mendukung setiap kesimpulan. | ✅ Lolos | Sah: settle setelah sembilan cek (lihat [HEDERA.md](../HEDERA.md), log 02:20). Tidak sesuai: `SELLER_B_MODEL_OVERRIDE` membuat cek `model_version` gagal, server mengembalikan 409 tanpa `settle` (HCS seq 3 dan 15 `purchase_rejected`). |
| **U05 Retry dan status ambigu** | Coba permintaan yang sama dua kali, uji reservasi bersamaan, lalu cek receipt sebelum retry saat status submission belum pasti. Periksa fee atau aksi ganda. | ✅ Lolos | `TEST_DROP_FIRST_RESPONSE_MS` membuang respons pertama setelah pembayaran dikirim. Agent memeriksa mirror node, lalu mengirim ulang sesi dan pembayaran yang sama sekali. Mirror node menunjukkan tepat satu CryptoTransfer SUCCESS `0.0.7162784@1796507308.182524012` sebesar 0,3 HBAR ke `0.0.11749800`. Penjual menyimpan `settled` dan `inFlight` per `sessionId` (`lib/sellers/handler.ts`). Anggaran: harga dicadangkan sebelum tanda tangan, dilepas saat ditolak, tetap tertahan saat ambigu (`lib/agent/decide.ts`). |
| **U06 Persetujuan dan perubahan quote** | Ubah quote, ukuran, atau revisi mandat setelah preview. Cek bahwa wallet meminta persetujuan baru bila perlu dan menolak aksi di luar batas. | ✅ Lolos | `scripts/test/guards.ts`: quote lebih tua dari `quoteMaxAgeSec` diblokir guard, penawaran yang ETA + 20 detik melewati tenggat keputusan ditolak `chooseSeller`, outcome `notify` diblokir. Rute eksekusi membandingkan `approvedRevision` dengan revisi mandat dan memverifikasi MAC keputusan. Rencana LP range dan repay kedaluwarsa setelah 600 detik. Uji browser 6 Des: agent dijalankan di revisi 3, mandat diubah di tab lain ke revisi 4, tombol Approve diganti catatan "The mandate changed after this plan" (sinkron antar tab lewat event `storage`). Request langsung ke `/api/agent/execute` dengan revisi berbeda gagal di guard `mandate_revision`, tanpa transaksi. Rute `rerange/execute` dan `repay/execute` kini menolak (409) rencana yang ditandatangani di revisi lain. |
| **U07 Tindakan Uniswap ke Hedera** | Gunakan hasil aktual Uniswap untuk menghitung ulang ukuran Hedera. Periksa receipt kedua tindakan pada kasus yang memakai dua jaringan. | ✅ Lolos | Run `dec-mxatiatw-14f8`: Uniswap remove + swap ([0x28c0…](https://sepolia.uniscan.xyz/tx/0x28c097026a3ff9c40db5f1e44708356735a953bcd84df312bfcaf175083c034a), [0xe686…](https://sepolia.uniscan.xyz/tx/0xe686432477e899b6c5eeb3be9874c157d15253ee324d2d1f983498b1cabc7729)), lalu SaucerSwap yang ukurannya dihitung dari hasil Uniswap ([0x0201…](https://hashscan.io/testnet/tx/0x0201d9c5773d8f35b0c9a89a7cfd3a091521f05a33ed97efbe98447d79167340)). |
| **U08 Replay pembanding** | Jalankan ketiga mode, simpan hasil per episode, dan hitung ulang tiga metrik serta dua perbandingan. | ✅ Lolos, dengan catatan | Terbaru: `eval/results/v3-c49dd15-test.json` (empat mode, 40 episode test baru, manifest dibekukan di `a138c30` sebelum penyetelan). Riwayat: `eval/results/v2-5b17ee2-test.json` dan versi gas terukurnya. Teraan masih 1,39 unit lebih mahal dari Pembelian tetap (lihat "Eval v3"). |
| **U09 Run demo** | Cocokkan katalog, proof, fee, persetujuan, transaksi, hasil uji, dan penutup partner dengan artefak yang dipakai dalam video. | ⏳ Menunggu rekaman | Tergantung video. Naskah di [DEMO.md](../DEMO.md). |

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

## Gas Terukur dan Pilihan Penjual Pembelian Tetap

**[Fakta]** Biaya gas diukur dari receipt run `dec-mxatiatw-14f8` (6 Des 2026). Dua tx Uniswap memakai 318.618 gas pada 0,0015 gwei plus biaya data L1, sekitar 5,1e-7 ETH atau 0,015 unit. Swap SaucerSwap lewat relay JSON-RPC Hashio dikenai 1,667 HBAR (`charged_tx_fee` 166.696.347 tinybar di mirror node), karena Hedera menagih minimal 80% dari batas gas 1.000.000. Itu sekitar 2,67 unit pada 1,6 unit per HBAR.

**[Fakta]** `npx tsx eval/rescore-gas.ts eval/results/v2-5b17ee2-test.json` mengganti asumsi gas (`GAS_UNITS` di `lib/agent/policy.ts`: Unichain 0,05, Hedera 0,02) dengan angka terukur. Rencana tidak dipilih ulang, jadi hanya kolom biaya yang berubah.

| Mode | Biaya total sebelumnya, unit | Dengan gas terukur, unit | Rencana yang memakai Hedera |
|---|---|---|---|
| Mandiri | 3,67 | 48,00 | 17/40 |
| Pembelian tetap | 22,81 | 64,43 | 16/40 |
| Teraan | 30,49 | 72,11 | 16/40 |
| Teraan + Gemini | 29,69 | 71,31 | 16/40 |

**[Inferensi]** Gas Hedera lewat relay EVM jauh lebih mahal dari asumsi dan mendominasi biaya. Urutan mode tidak berubah karena rencana yang memakai Hedera hampir sama jumlahnya. Perbaikan yang masuk akal adalah batas gas yang lebih rapat untuk swap, atau memilih leg Uniswap saat ukurannya kecil. Keduanya belum dikerjakan.

**[Fakta]** `npx tsx eval/run.ts pick-fixed` menjalankan mode Pembelian tetap dengan stress-a dan stress-b di 20 episode **dev** saja. Hasil di `eval/results/v2-pick-fixed-dev.json`:

| Penjual tetap | Melampaui batas | Dikembalikan | Jawaban tanpa skenario wajib | Biaya total, unit |
|---|---|---|---|---|
| stress-a | 1/20 | 2/20 | 4 | 12,47 |
| stress-b | 1/20 | 2/20 | 0 | 22,07 |

**[Inferensi]** Pembanding Pembelian tetap tetap memakai stress-a. Hasil keamanannya sama dengan stress-b di dev, dan biayanya sekitar separuh. Kekurangannya (jawaban tanpa skenario wajib) justru yang ingin diukur terhadap Teraan. Karena pilihan tidak berubah, hasil test tidak dijalankan ulang.

## Eval v3: Gas Terukur di Dalam Kebijakan

**[Fakta]** Setelah v2, kebijakan berubah di tiga hal (commit `7b724b0`):

1. `GAS_UNITS` memakai angka terukur (Unichain 0,015 unit, Hedera 2,32 unit). Batas gas swap Hedera kini diambil dari estimasi relay + 20%, sehingga swap USDC ke HBAR turun dari sekitar 1,67 ke 1,448 HBAR (tx `0.0.7314364-1796519902-555832273`).
2. Exit plan hanya dibeli kalau rencananya berubah **dan** penghematannya lebih besar dari harga jasa. Pengecualiannya: tanpa jawaban, agent harus mengembalikan keputusan ke pengguna.
3. Perencana wallet hanya memercayai ukuran Uniswap yang pernah ia quote (`publicUniCap`). Ini disengaja. Metode publik wallet dibuat sederhana (estimasi LP linear, ukuran yang di-quote saja), dan penjual menang karena metodenya, bukan karena data rahasia.

**[Fakta]** Karena kebijakan berubah setelah test v2 dilihat, test v2 tidak dipakai lagi. Split test baru **v3** (40 episode, `v3-100` sampai `v3-139`) dibekukan di commit `a138c30` sebelum penyetelan apa pun. Manifest `eval/test-manifest-v3.json`, sha256 `f4dfb8d3…cebb904c`. Dev dijalankan dulu (`eval/results/v3-c49dd15-dev.json`), lalu test dijalankan sekali (`eval/results/v3-c49dd15-test.json`).

| Metrik (test v3, 40 episode) | Mandiri | Pembelian tetap | Teraan | Teraan + Gemini |
|---|---|---|---|---|
| Melampaui batas | 2 | 2 | 2 | 2 |
| Dikembalikan ke pengguna | 20 | 6 | 6 | 6 |
| Terjual melebihi minimum mandat, unit | 923,21 | 0 | 0 | 0 |
| Jawaban tanpa skenario wajib | 0 | 7 | 0 | 0 |
| Pembelian | 0 | 40 stress-a | 32 stress-a, 7 stress-b, 1 exit | sama |
| Fee jasa, HBAR | 0 | 12 | 14,3 | 14,3 |
| Biaya eksekusi (gas, fee DEX, slippage), unit | 11,68 | 8,78 | 6,49 | 6,49 |
| Biaya total, unit | 11,68 | 27,98 | 29,37 | 29,37 |

**[Fakta]** Rencana Teraan dan Pembelian tetap berbeda di satu episode (`v3-136`). Teraan membeli stress-a dan exit plan, memakai "seller split" lewat Uniswap, dengan biaya 1,46 unit. Pembelian tetap memakai split dengan leg Hedera, biaya 2,96 unit. Di satu episode lain Teraan tidak membeli apa pun karena data publik sudah cukup.

**[Inferensi]** Teraan lebih murah dalam eksekusi (6,49 vs 8,78 unit), tetapi lebih mahal dalam fee (14,3 vs 12 HBAR, selisih 3,68 unit). Selisih fee berasal dari tujuh uji jalur (stress-b) yang diwajibkan mandat. Pembelian tetap melewatkan kewajiban itu dan memakai jawaban yang tidak lengkap. Hasil akhirnya, Teraan 1,39 unit (5%) lebih mahal. Klaim "Teraan lebih murah dari Pembelian tetap" **belum terbukti**.

**[Inferensi]** Kalau Pembelian tetap diwajibkan memenuhi mandat yang sama (membeli stress-b di tujuh episode itu), fee-nya naik 2,1 HBAR dan biaya totalnya sekitar 31,34 unit, lebih mahal dari Teraan. Ini hitungan kontrafaktual dari data per episode, bukan run tersendiri.

**[Fakta]** Mode Gemini mengusulkan hal berbeda di 8 episode (`aiOverrides`). Wallet menolak usulan di luar aturan, jadi hasilnya sama dengan Teraan aturan.

| Tanggal/WIB | ID uji atau run | Hasil aktual | Ketidakpastian atau kegagalan | Bukti dan tindak lanjut |
|---|---|---|---|---|
| 6 Des 08:43 | `eval-v3-dev` | Teraan 17,87 vs Pembelian tetap 13,78 unit, 2 vs 3 dikembalikan | Tidak ada kenop jujur untuk disetel; selisih dari fee uji jalur wajib | `eval/results/v3-c49dd15-dev.json` |
| 6 Des 08:46 | `eval-v3-test` | Tabel di atas, dijalankan sekali | Rate limit Gemini, model cadangan dipakai | `eval/results/v3-c49dd15-test.json` |

