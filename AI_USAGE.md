# Teraan — Pengungkapan Penggunaan AI

**[Fakta]** ETHGlobal meminta peserta menjelaskan di mana dan bagaimana AI membantu, termasuk file, kode, atau aset yang terdampak. Untuk workflow spec-driven, sertakan semua spesifikasi, prompt, dan artefak perencanaan yang digunakan dalam repo submission. [Aturan penggunaan AI](https://ethglobal.com/events/agenticmarkets/info/details)

**[Fakta]** Pada tahap ini, Dien menetapkan cakupan, track, alur demo, dan kriteria pembanding. Codex membantu merangkum keputusan dan menyusun paket dokumen development serta template submission. Entri ini mencatat kerja dokumentasi, dengan implementasi dan evaluasi masih menunggu bukti.

| Tanggal/WIB | Alat atau model yang dipakai | Tujuan dan file yang dibantu | Kontribusi dan keputusan manusia | Review, hasil, atau bukti | Prompt |
|---|---|---|---|---|---|
| Sesi perancangan | OpenAI Codex | Menyusun [spesifikasi](docs/TECHNICAL_DESIGN.md), [urutan kerja](docs/IMPLEMENTATION_PLAN.md), [protokol uji](docs/EVALUATION.md), dan kerangka submission | Dien memilih cakupan produk dan meminta pembuatan paket dokumen | Tautan dan konsistensi dokumen diperiksa pada tahap perancangan | [Prompt paket dokumen](docs/prompts/001-dokumen-development.md) |
| 6 Desember 2026 | OpenAI Codex | Memeriksa syarat sponsor untuk [ENS.md](ENS.md), menghubungkan bukti ENS ke dokumen kerja, dan membandingkan workflow development | Dien meminta catatan ENS terpisah dan kritik terhadap workflow spec-driven | Syarat dicocokkan dengan halaman resmi. Status bukti ENS masih kosong. | [Prompt catatan ENS dan workflow](docs/prompts/002-ens-dan-workflow.md) |
| 6 Desember 2026 | OpenAI Codex | Menyesuaikan [rencana pengerjaan](docs/IMPLEMENTATION_PLAN.md#workflow-build-langsung) dan panduan agent | Dien mengonfirmasi pilihan build langsung | Rencana aktif mencatat alur build dan pembuktian hasil. | Keputusan dalam percakapan |
| 6 Desember 2026 | Claude Code (Claude Opus) | Menulis dan menjalankan skrip integrasi `scripts/ens/*`, `scripts/hedera/*`, `lib/ens/*`, `lib/hedera/*`, `lib/networks.ts`, dan scaffold Next.js. Memeriksa alamat kontrak ENSv2, SaucerSwap, dan Uniswap langsung di jaringan. | Dien memilih stack Next.js dan TypeScript, ENS di Sepolia, TEE mock, dan Gemini. Dien juga membuat dan mengisi dana akun testnet serta memegang private key-nya. | Setiap skrip dijalankan di testnet dan hasilnya dicatat di [ENS.md](ENS.md) dan [HEDERA.md](HEDERA.md) beserta tautan transaksi | Instruksi dalam percakapan |
| — | — | — | — | — | — |

**[Inferensi]** Tambahkan entri saat AI membantu pekerjaan, lalu lengkapi dengan kontribusi serta bukti review yang benar-benar dilakukan. Catat alat lain beserta hasil yang dipakai jika kontribusinya masuk repo. Tautkan paket kerja, file, dan commit terkait saat tersedia. Gunakan konfigurasi contoh dan fixture publik untuk bukti yang dibagikan.
