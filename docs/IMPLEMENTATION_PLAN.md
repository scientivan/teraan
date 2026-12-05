# Teraan — Rencana Pengerjaan

**[Fakta]** Dien memilih **build langsung tanpa workflow spec-driven**. Gunakan [PRODUCT.md](../PRODUCT.md) untuk tujuan produk, tabel di bawah untuk urutan pengerjaan, dan [EVALUATION.md](EVALUATION.md) untuk uji serta bukti aktual.

## Paket Kerja

| Paket | Pekerjaan | Kriteria selesai | Catatan yang diperbarui |
|---|---|---|---|
| **M0 — Fondasi dan jalur uji** | Siapkan repo, konfigurasi tanpa rahasia, dan lingkungan demo. Pastikan nama ENS Sepolia dapat di-resolve, satu posisi Uniswap dapat dibaca, dan pasangan dengan likuiditas uji tersedia di SaucerSwap. Bekukan pembagian data evaluasi sebelum menyetel agent. | Bukti baca untuk ketiga integrasi tersedia. Setup, versi, alamat publik, dan dependensi dapat diperiksa. | README, HEDERA, [ENS](../ENS.md), FEEDBACK, EVALUATION, AI_USAGE |
| **M1 — Satu penawaran terbukti** | Buat manifest versi jasa dan uji status verifier. Coba harness TEE, verifikasi metode dan model, lalu penyelesaian fee x402 testnet. | Satu hasil sah punya receipt. Jalur bukti gagal atau versi dicabut sebelum settlement menahan fee. Retry diuji tanpa fee ganda. | HEDERA, ENS, README, EVALUATION, AI_USAGE |
| **M2 — Mandat, agent, dan aksi dana** | Sambungkan keputusan mandiri versus membeli, persetujuan pengguna, serta adapter Uniswap dan SaucerSwap. | Agent mengusulkan dan menjalankan satu aksi DeFi Hedera setelah persetujuan. Dalam contoh dua jaringan, hasil Uniswap terkonfirmasi memengaruhi ukuran aksi Hedera. | README, HEDERA, FEEDBACK, EVALUATION, AI_USAGE |
| **M3 — Marketplace dan perangkaian** | Susun lima listing, dua penyedia stress test, portfolio, mandat terpandu, review, dan kuitansi. Sambungkan jasa kedua pada kasus ketika hasilnya diperlukan. | Pengguna bisa mulai dari portfolio. Agent dapat membandingkan dua seller dan memakai output jasa pertama saat membeli jasa kedua. Status setiap listing jelas. | PRODUCT bila ada perubahan cakupan, README, ENS, FEEDBACK, DEMO, AI_USAGE |
| **M4 — Evaluasi dan pengujian integrasi** | Jalankan tiga mode pada data uji yang sudah dibekukan. Uji penolakan bukti, perubahan quote, pemulihan aksi parsial, dan biaya sebenarnya. | Hasil mentah, hasil agregat, serta satu kasus demo yang dapat dijelaskan tersimpan. Catat juga hasil setara atau lebih buruk jika itu yang terjadi. | EVALUATION, HEDERA, FEEDBACK, DEMO, AI_USAGE |
| **M5 — Rekam dan siapkan submission** | Buka live demo dari browser bersih, cek resolver aktual, cocokkan README dengan kode dan receipt, lalu rekam mengikuti storyboard. Isi checklist submission dan form Uniswap yang merujuk ke `FEEDBACK.md`. | Semua tautan yang ditampilkan dapat diperiksa. Video sesuai durasi, hasil uji dapat dihitung ulang, dan disclosure mencerminkan proses yang benar-benar dipakai. | README, DEMO, ENS, FEEDBACK, AI_USAGE, HEDERA |

**[Inferensi]** Pekerjaan mitigasi paralel dapat dilakukan tanpa menunggu UI lengkap, seperti preflight ENS, uji quote, dan pembuktian pembayaran bersyarat. Saat bukti berbeda dari asumsi, catat batas yang ditemukan dan sesuaikan klaim demo. Purwarupa lokal dan fixture diberi labelnya sendiri.

## Workflow Build Langsung

**[Inferensi]** Untuk satu putaran pengerjaan, pilih pertanyaan yang bisa dijawab dengan percobaan kecil. Contoh M0: “Bisakah aplikasi membaca endpoint dan status versi jasa dari nama ENS Sepolia yang sebenarnya?” Jalankan percobaan, simpan input perangkat uji serta hasilnya, lalu ubah satu hal jika gagal agar penyebabnya bisa dilacak.

1. **[Inferensi]** Pilih paket aktif dan tentukan hasil kecil yang ingin diperlihatkan.
2. **[Inferensi]** Implementasikan jalur terkecil yang menjawab pertanyaan. Uji nominal dan transaksi di testnet untuk percobaan pembayaran serta aksi DeFi.
3. **[Inferensi]** Periksa hasil berhasil dan gagal. Jika penyebabnya belum jelas, perkecil kasus uji atau ubah satu variabel sebelum mencoba lagi.
4. **[Inferensi]** Catat hasil aktual, kegagalan, dan keputusan berikutnya di log. Tautkan commit, output, atau receipt saat tersedia. Perbarui catatan partner dan [AI_USAGE.md](../AI_USAGE.md) ketika kontribusinya terjadi.

**[Fakta]** Disclosure AI tetap diminta oleh ETHGlobal. Ketentuan khusus menyertakan spesifikasi, prompt, dan artefak perencanaan berlaku ketika workflow spec-driven dipakai. Dokumen perancangan yang sudah ada disimpan sebagai rekam kerja. [Aturan ETHGlobal](https://ethglobal.com/events/agenticmarkets/info/details)

## Riwayat Commit dan Repo GitHub

**[Fakta]** Dien meminta nama produk dibahas sebelum repo GitHub dibuat. Repo `scientivan/teraan` dibuat lalu diubah menjadi **public** atas keputusan Dien pada 5 Desember 2026.

**[Inferensi]** Setelah repo lokal siap, buat satu commit saat sebuah perubahan yang punya tujuan jelas selesai diperiksa. Contoh batas perubahan yang wajar adalah setup proyek, satu integrasi ENS yang berhasil dibaca, satu perbaikan wallet, atau hasil satu paket uji. Isi pesan commit dengan apa yang benar-benar berubah dan catat bukti uji yang tersedia.

**[Inferensi]** Buat commit selama proses build dan sebelum beralih ke perubahan berikutnya. Saat remote tersedia, push commit lokal secara berkala dengan urutan aslinya sehingga riwayat GitHub menunjukkan perkembangan pekerjaan dari waktu ke waktu. Untuk submission, ikuti syarat visibilitas repo tiap track dan minta arahan Dien sebelum mengubahnya.

## Log Pengerjaan

| Tanggal/WIB | Paket kerja | Yang dicoba | Hasil, risiko, atau keputusan | Bukti dan dokumen yang diperbarui |
|---|---|---|---|---|
| 6 Des 01:45–02:13 | M0 | Scaffold Next.js. Registrasi `teraan.eth`, lima listing, dan pemisahan izin di ENSv2 Sepolia. Setup akun Hedera, topic HCS, quote, dan swap SaucerSwap. | **[Fakta]** Ketiga langkah berhasil di testnet. Resolusi ENS dan swap Hedera sudah bisa diperiksa. Integrasi Uniswap belum. | [ENS.md](../ENS.md) · [HEDERA.md](../HEDERA.md) · commit `61de9b2` sampai commit terbaru |
| 6 Des 02:15–02:31 | M1–M2 | Mock TEE harness (sandbox QuickJS, metode tersegel, quote dan receipt mock), wrapper Gemini, endpoint penjual dengan gerbang x402 Hedera, dan posisi LP Uniswap di Unichain Sepolia. | **[Fakta]** Pembelian jujur ter-settle (0,3 HBAR ke seller A). Penjual yang menukar model ditolak sebelum `settle`, dan vonisnya tercatat di HCS. Posisi #418394 ter-mint, dibaca, di-quote, lalu sebagian likuiditas ditarik dan 5 USDC di-swap. **[Inferensi]** Langkah berikutnya: agent yang merangkai semua ini. | [HEDERA.md](../HEDERA.md), [ENS.md](../ENS.md), [FEEDBACK.md](../FEEDBACK.md), [MOCK_TEE.md](MOCK_TEE.md) |
| 6 Des 02:32–02:45 | M3 | Agent pembeli: snapshot dua jaringan, policy deterministik, pemilihan penjual dari ENS, guardrail, penjelasan Gemini, eksekusi bertahap, serta route API streaming. | **[Fakta]** Tiga run nyata: beli lalu eksekusi dua jaringan, penjual curang ditolak lalu agent memakai rencana konservatif, dan stress test yang membalik rencana menjadi tahan. **[Inferensi]** Risiko: saldo demo sekarang di batas mandat, jadi sebelum merekam perlu skrip reset posisi. | [HEDERA.md](../HEDERA.md), [FEEDBACK.md](../FEEDBACK.md) |
| 6 Des 02:46–02:53 | M4 | Landing page dan app (Portfolio, Mandate, Market, Agent, Receipts) di atas design system terang yang disetujui. | **[Fakta]** `pnpm build` lolos, detektor desain 0 temuan, alur draf mandat sampai pembelian ter-settle berjalan di browser. **[Inferensi]** Perubahan desain dari pemilik produk menyusul. | `de47643`, `DESIGN.md` |
| 6 Des 02:54–02:57 | M5 | Replay 60 episode (20 dev, 40 test) untuk tiga kebijakan pembelian, manifest test dibekukan sebelum kebijakan dijalankan, halaman `/app/eval`. | **[Fakta]** Pelanggaran test 11/40 (mandiri) vs 4/40 (pembelian tetap dan Teraan). Teraan sama hasilnya dengan pembelian tetap dan membayar 4,8 HBAR lebih. | `9593eb4`, `6da3b5f`, [EVALUATION.md](EVALUATION.md) |
| 6 Des 02:57–03:00 | M6 | Deploy Vercel (`https://teraan.vercel.app`), Node 24, skrip salin env runtime tanpa kunci penjual dan verifier. | **[Fakta]** Halaman statis live. Record ENS `agent-endpoint[x402]` sudah menunjuk ke domain ini. Route API menunggu env var produksi. | `scripts/vercel-env.sh` |
| 6 Des 03:01–03:35 | M7 | Model Gemini dipilih dari daftar model yang tersedia, dengan cooldown, timeout, dan record ENS model sebagai daftar berurutan. | **[Fakta]** Pembelian jujur lulus, penjual dengan model di luar daftar ditolak tanpa settle. | `ENS.md`, `lib/llm/gemini.ts` |
| 6 Des 03:36–03:44 | M8 | Agent hybrid: Gemini mengusulkan pembelian dan rencana, kode wallet menegakkan mandat (`lib/agent/proposer.ts`). Setup Phala dstack disiapkan subagent. | **[Fakta]** Run live: Gemini memilih stress-a dan pembelian ter-settle (HCS 24). Deploy Phala menunggu login pemilik akun. | `docs/PHALA_TEE.md` |
| 6 Des 03:44–03:55 | M9 | Eval v2 dengan harga ETH nyata dan mode Gemini; reset rentang LP dieksekusi di Unichain Sepolia. | **[Fakta]** Test v2: pelanggaran 4/40 mandiri vs 2/40 untuk mode pembeli. Posisi uji 418395 dipindah ke 418396. | [EVALUATION.md](EVALUATION.md), `FEEDBACK.md` |
| 6 Des 2026 04:30–08:00 | M2–M4 | Passcode demo, uji ENS pencabutan dan perubahan endpoint, preset dua cabang dan skrip reset, mandat terpandu, cadangan anggaran, retry dengan cek mirror node, tenggat keputusan, harness dan facilitator x402 untuk CVM Phala, tujuan LP range dan repay, rescore gas, pemilihan penjual tetap di dev | **[Fakta]** U01–U08 lolos dengan bukti di [EVALUATION.md](EVALUATION.md). Deposit Bonzo testnet ditolak `CALLER_NOT_AUTHORIZED`, jadi repay dilewati dengan alasan tertulis. Gas SaucerSwap lewat relay sekitar 1,67 HBAR, jauh di atas asumsi. | Commit di `main`, [HEDERA.md](../HEDERA.md), [ENS.md](../ENS.md), [README.md](../README.md) |
