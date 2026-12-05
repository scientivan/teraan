# Teraan — Hedera Smartest DeFi Agent

**[Fakta]** Track meminta agent AI memutuskan dan mengeksekusi minimal satu aksi DeFi di Hedera testnet atau mainnet, dengan repo publik dan README yang menjelaskan setup, arsitektur, serta keputusan agent. Data live, guardrail, audit HCS, koordinasi agent, pembayaran informasi via x402, dan identitas onchain dicantumkan sebagai poin tambahan. `HEDERA.md` adalah catatan kerja Teraan untuk mengumpulkan bukti itu. [Ketentuan Hedera](https://ethglobal.com/events/agenticmarkets/prizes#hedera) · [README](README.md)

**[Inferensi]** Cerita Teraan adalah agent pembeli yang memakai data publik dahulu, memilih jasa bila perlu, lalu mengubah hasilnya menjadi aksi SaucerSwap setelah pengguna menyetujui rencana. Pembayaran jasa yang lolos verifikasi dan aksi DeFi dicatat tersendiri. Jelaskan ukuran aksi sebelum dan sesudah jasa, termasuk pengaruh hasil Uniswap bila dua jaringan dipakai. [Rancangan agent](PRODUCT.md#rancangan-agent-hedera)

## Bukti yang Diisi Saat Development

| Pemeriksaan | Data yang perlu ditulis saat tersedia | Status awal |
|---|---|---|
| Setup dan konfigurasi Hedera | Jaringan, SDK, adapter, fasilitas x402, pasangan token, alamat publik, perintah setup, dan lokasi kode | Akun, token, dan topic HCS tercatat di Log Integrasi. x402 belum |
| Cara agent mengambil keputusan | Snapshot, mandat, kandidat aksi, pilihan jasa, rencana sebelum/sesudah, dan hasil validasi | Belum diuji |
| Pembayaran x402 yang berhasil | ID keputusan, versi jasa, jumlah, penerima, verdict, dan URL receipt | Belum diuji |
| Fee tertahan saat bukti gagal | Kasus metode/model berubah, versi atau bukti tak valid, serta bukti status transaksi atau pemeriksaan saldo/riwayat yang sesuai | Belum diuji |
| Aksi DeFi Hedera | Persetujuan, quote, ukuran trade. Catat receipt klik-buka di HashScan dan lokasi kode yang membentuk keputusan. | Belum diuji |
| Audit dan pembanding | ID keputusan, ID topik atau pesan HCS, receipt yang terkait, serta hasil replay tiga kebijakan | Topic `0.0.11750452` dibuat. Log keputusan dan replay belum |

## Log Integrasi

| Tanggal/WIB | Perubahan atau run | Hasil aktual dan batas yang ditemukan | Commit, log, atau HashScan |
|---|---|---|---|
| 6 Des 2026 03:40 | Setup akun dan log HCS (`scripts/hedera/setup.ts`) | **[Fakta]** Akun demo: buyer `0.0.11749791`, seller A `0.0.11749800`, seller B `0.0.11749802`, Teraan `0.0.11749804` (semua ECDSA). Seller A dan B menandatangani transaksi pertama sehingga akun hollow menjadi lengkap. Buyer di-associate dengan USDC testnet SaucerSwap `0.0.5449`. Topic HCS `0.0.11750452` dibuat dengan submit key milik Teraan. | [aktivasi seller A](https://hashscan.io/testnet/transaction/0.0.11749800@1796497939.200821836) · [aktivasi seller B](https://hashscan.io/testnet/transaction/0.0.11749802@1796497939.421522603) · [association USDC](https://hashscan.io/testnet/transaction/0.0.11749791@1796497944.531830659) · [topic HCS](https://hashscan.io/testnet/topic/0.0.11750452) · [pesan pertama](https://hashscan.io/testnet/transaction/0.0.11749804@1796497944.601421692) |
| 6 Des 2026 03:50 | Quote dan swap SaucerSwap V2 (`lib/hedera/saucerswap.ts`, `scripts/hedera/swap.ts`) | **[Fakta]** Quote QuoterV2 `0.0.1390002` untuk pool WHBAR/USDC fee 0,3%: 1 HBAR → 1,599 USDC, 10 → 15,97, 100 → 158,33, 1.000 → 1.456,35. Harga per unit turun saat ukuran naik. Swap 20 HBAR lewat SwapRouter `0.0.1414040` (`multicall(exactInput, refundETH)`) dengan minimum hasil 1% di bawah quote menghasilkan **31,914124 USDC** untuk buyer. | [swap di HashScan](https://hashscan.io/testnet/tx/0x48e418319fa2cf33012ab13873eaa53c11d0efe1627e20cea5709125e278a232) · `deployments/hedera-testnet.json` |
| 6 Des 2026 | Pemilihan aset demo | **[Fakta]** Pool USDC Circle testnet (`0.0.429274`) di SaucerSwap V1 hanya berisi sekitar 0,78 USDC, dan tidak ada pool V2. USDC testnet SaucerSwap `0.0.5449` punya pool V2 yang cukup dalam. **[Inferensi]** Demo memakai `0.0.5449`. Di testnet, USDC di Hedera dan USDC di Unichain berasal dari penerbit berbeda. Di mainnet keduanya USDC Circle. | Hasil `cast call` ke QuoterV2 dan `getReserves` pair V1 |
