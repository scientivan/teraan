# Teraan

**[Fakta]** Teraan berasal dari *tanda tera*. Rancangannya adalah marketplace tempat agent AI membeli keahlian yang bisa diverifikasi, dengan bukti asal-usul dari perangkat keras dan privasi dua sisi. DeFi adalah katalog pertama. [Rancangan produk](PRODUCT.md)

**[Fakta]** Status awal repo di workspace ini adalah dokumentasi perancangan. Implementasi, deployment publik, receipt, dan hasil evaluasi belum tercatat. Isi bagian berikut saat masing-masing tersedia.

## Cara Menjalankan dan Memeriksa

| Yang diperlukan juri | Catatan yang diisi saat development |
|---|---|
| Versi runtime dan dependency | — |
| Cara instalasi dan menjalankan aplikasi | — |
| Konfigurasi contoh dan jaringan demo | — |
| Cara menjalankan pengujian dan replay | — |
| URL live demo | — |
| Versi build atau commit yang didemokan | — |
| Video yang diunggah di Hacker Dashboard | — |

**[Inferensi]** Isi tabel dengan perintah yang sudah dicoba dari lingkungan bersih. Berikan nama variabel melalui konfigurasi contoh. Gunakan alamat, ID transaksi, nama ENS, dan fixture yang aman untuk pemeriksaan publik.

## Arsitektur dan Keputusan Agent

**[Inferensi]** Agent membaca portfolio dan quote, lalu mencoba menyusun rencana dari data publik. Ia membeli keahlian bila jawaban berpotensi mengubah aksi secara material dalam anggaran dan tenggat yang diizinkan. ENSv2 mengikat versi jasa dan statusnya. Bukti TEE menggerbangi fee x402 di Hedera. Wallet meminta persetujuan sebelum tindakan dana. Untuk jalur dua jaringan, hasil Uniswap yang terkonfirmasi menjadi input perhitungan ulang di Hedera. [Spesifikasi teknis](docs/TECHNICAL_DESIGN.md)

## Integrasi Partner

| Track | Kode atau lokasi yang bisa diperiksa | Bukti yang ditautkan saat tersedia |
|---|---|---|
| **Hedera Smartest DeFi Agent** | — | Keputusan agent, aksi DeFi Hedera dan receipt, settlement x402, bukti penolakan, serta log HCS. [Catatan Hedera](HEDERA.md) |
| **ENSv2** | — | Nama Sepolia yang resolve dari data aktual, versi jasa, hasil perubahan status, dan tautan live demo. [Ketentuan dan catatan bukti ENS](ENS.md) |
| **Uniswap Build with Uniswap** | Posisi LP v3 #418394 di Unichain Sepolia dibaca lewat `positions()` + `slot0()` (`lib/uniswap/unichain.ts` `readPosition`), quote bertingkat lewat QuoterV2 (`quoteUsdcToWeth`), dan aksi remove liquidity + swap dengan minimum hasil (`reduceUsdcOnUniswap`). [mint](https://sepolia.uniscan.xyz/tx/0x8e0bb69be342702f99899194ec9d094b5347fc8400955838bfd09d482f47135c) · [swap](https://sepolia.uniscan.xyz/tx/0x02b20afc5930deb4575cd981c025664e0f1c89f60e6da5fe45a160fc4d1664a4) | Lokasi file dan baris kode atau kontrak yang membaca posisi, memperoleh quote, menyusun atau mengeksekusi aksi, dan memakai hasilnya. [Feedback](FEEDBACK.md) |

## Dokumen Pengerjaan dan Submission

- [Produk](PRODUCT.md) dan [Demo](DEMO.md)
- [Rencana build langsung](docs/IMPLEMENTATION_PLAN.md), [Evaluasi](docs/EVALUATION.md), dan [Rancangan teknis awal](docs/TECHNICAL_DESIGN.md)
- [Disclosure AI](AI_USAGE.md) dan [Catatan prompt perancangan](docs/prompts/README.md)

**[Fakta]** ETHGlobal meminta dokumentasi penggunaan AI serta pembedaan pekerjaan yang baru dan yang digunakan ulang. Use case ENS wajib dapat diuji lewat live demo dengan resolusi aktual. Form Uniswap membutuhkan tautan ke `FEEDBACK.md`. [Aturan submission](https://ethglobal.com/events/agenticmarkets/info/details) · [Ketentuan partner](https://ethglobal.com/events/agenticmarkets/prizes) · [Form Uniswap](https://developers.uniswap.org/hackathon-feedback)

| Yang harus siap sebelum submit | Status awal atau bukti |
|---|---|
| Repo publik, lisensi untuk kode yang diajukan sebagai open source, setup, dan riwayat pengerjaan | Belum diverifikasi dari workspace ini |
| Matriks kontribusi, aturan track yang dipilih, dan atribusi reuse | Belum dicatat |
| Lokasi integrasi serta URL live demo yang diperiksa dari browser bersih | Belum tersedia |
| Hasil evaluasi, video 2–4 menit, dan receipt yang sesuai | Belum tersedia |
| Disclosure AI dan artefak perencanaan yang digunakan | Disclosure diisi selama pengerjaan. Artefak perancangan yang sudah ada tercatat. |
| `FEEDBACK.md` terisi dan form Uniswap disubmit dengan URL file | Belum disubmit |

## Pekerjaan Baru dan Reuse

| Bagian | Baru selama acara atau reused | Sumber, lisensi, commit, atau bukti |
|---|---|---|
| — | — | — |

## Status TEE

**[Fakta]** TEE di demo ini masih **mock**: kuncinya kunci software, bukan hardware. Alasannya biaya, karena kami tidak menemukan layanan TEE yang bisa dipakai gratis. Bentuk alurnya meniru TEE sungguhan, dan batasnya kami tulis terbuka di [docs/MOCK_TEE.md](docs/MOCK_TEE.md).
