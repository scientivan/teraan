# Teraan — Hedera Smartest DeFi Agent

**[Fakta]** Track meminta agent AI memutuskan dan mengeksekusi minimal satu aksi DeFi di Hedera testnet atau mainnet, dengan repo publik dan README yang menjelaskan setup, arsitektur, serta keputusan agent. Data live, guardrail, audit HCS, koordinasi agent, pembayaran informasi via x402, dan identitas onchain dicantumkan sebagai poin tambahan. `HEDERA.md` adalah catatan kerja Teraan untuk mengumpulkan bukti itu. [Ketentuan Hedera](https://ethglobal.com/events/agenticmarkets/prizes#hedera) · [README](README.md)

**[Inferensi]** Cerita Teraan adalah agent pembeli yang memakai data publik dahulu, memilih jasa bila perlu, lalu mengubah hasilnya menjadi aksi SaucerSwap setelah pengguna menyetujui rencana. Pembayaran jasa yang lolos verifikasi dan aksi DeFi dicatat tersendiri. Jelaskan ukuran aksi sebelum dan sesudah jasa, termasuk pengaruh hasil Uniswap bila dua jaringan dipakai. [Rancangan agent](PRODUCT.md#rancangan-agent-hedera)

## Bukti yang Diisi Saat Development

| Pemeriksaan | Data yang perlu ditulis saat tersedia | Status awal |
|---|---|---|
| Setup dan konfigurasi Hedera | Jaringan, SDK, adapter, fasilitas x402, pasangan token, alamat publik, perintah setup, dan lokasi kode | Belum direkam |
| Cara agent mengambil keputusan | Snapshot, mandat, kandidat aksi, pilihan jasa, rencana sebelum/sesudah, dan hasil validasi | Belum diuji |
| Pembayaran x402 yang berhasil | ID keputusan, versi jasa, jumlah, penerima, verdict, dan URL receipt | Belum diuji |
| Fee tertahan saat bukti gagal | Kasus metode/model berubah, versi atau bukti tak valid, serta bukti status transaksi atau pemeriksaan saldo/riwayat yang sesuai | Belum diuji |
| Aksi DeFi Hedera | Persetujuan, quote, ukuran trade. Catat receipt klik-buka di HashScan dan lokasi kode yang membentuk keputusan. | Belum diuji |
| Audit dan pembanding | ID keputusan, ID topik atau pesan HCS, receipt yang terkait, serta hasil replay tiga kebijakan | Belum diuji |

## Log Integrasi

| Tanggal/WIB | Perubahan atau run | Hasil aktual dan batas yang ditemukan | Commit, log, atau HashScan |
|---|---|---|---|
| — | — | — | — |
