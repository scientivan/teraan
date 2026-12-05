# Teraan — Spesifikasi Teknis

**[Fakta]** Dokumen ini berasal dari tahap perancangan. Dien kemudian memilih [build langsung](IMPLEMENTATION_PLAN.md#workflow-build-langsung). Untuk status perilaku aktual dan bukti uji, lihat [EVALUATION.md](EVALUATION.md).

## Alur dan Komponen

```mermaid
flowchart TD
    W["Portfolio, mandat, dan persetujuan wallet"] --> A["Agent pembeli dan pemeriksa batas"]
    A --> P["Snapshot saldo, posisi, dan quote publik"]
    A --> E["ENSv2 · penjual, versi, dan status"]
    A --> T["TEE · metode terenkripsi dan bukti eksekusi"]
    T --> V["Verifikasi versi, model, dan hasil"]
    V --> X["Settlement x402 di Hedera setelah lolos"]
    V --> R["Rencana terstruktur untuk review wallet"]
    R --> W
    W --> U["Adapter Uniswap · aksi LP dan swap"]
    W --> H["Adapter SaucerSwap · swap Hedera"]
    U --> A
    X --> L["Kuitansi dan jejak keputusan"]
    H --> L
```

**[Inferensi]** Pilihan awal adalah aplikasi wallet, orchestrator agent, dan harness TEE dengan tanggung jawab terpisah. Pertimbangkan TypeScript untuk berbagi tipe data antarbagian. Wallet, adapter, dan pemeriksa batas mengubah rencana menjadi tindakan yang dapat disetujui. Model AI mengusulkan pertanyaan dan rencana, sementara pemeriksa batas memvalidasi angka, aset, jaringan, serta izin. Deployment TEE dan skema settlement perlu lolos uji sebelum dipakai untuk klaim pembayaran bersyarat.

| Komponen | Kontrak perilaku |
|---|---|
| **Wallet pengguna** | Membaca portfolio, menyusun mandat dari pilihan pengguna, menampilkan ringkasan dengan satuan yang jelas, dan meminta persetujuan transaksi terpisah dari anggaran jasa. |
| **Agent pembeli** | Membuat rencana dari data publik dulu. Membeli jasa hanya bila jawaban dapat mengubah pilihan atau ukuran aksi secara material dalam waktu dan anggaran yang tersedia. |
| **ENSv2** | Resolve nama versi aktual dan baca manifest yang dirujuk. Penjual mengelola listing. Verifier berwenang menerbitkan atau mencabut status bukti secara terpisah. |
| **Harness TEE dan verifier** | Mengikat kunci sesi ke attestation, membuka input dan metode di lingkungan yang terukur, memvalidasi bukti metode dan model, dan menjaga output untuk pembeli. |
| **Pembayaran dan audit Hedera** | Menahan settlement sampai bukti lolos. Menyimpan hubungan antara keputusan, pembayaran, receipt aksi, dan ID publik di HCS atau HashScan tanpa payload privat. |
| **Adapter eksekusi** | Membaca posisi dan quote Uniswap, menyusun aksi dan swap yang disetujui, lalu membaca status aktual. Hedera menjalankan aksi lokal melalui adapter SaucerSwap setelah persetujuan dan pengecekan ulang. |

## Data dan Batas Kepercayaan

| Objek | Isi minimum dan aturan |
|---|---|
| **Mandat** | ID dan revisi, akun, jaringan, posisi, metrik dan satuan target, acuan dan tenggat, aset serta tindakan yang diizinkan, batas dana, slippage, toleransi perubahan ukuran, anggaran jasa per panggilan dan per sesi. Revisi baru membatalkan persetujuan lama untuk tindakan yang belum dikirim. |
| **Snapshot** | ID, waktu atau blok, saldo dan posisi per jaringan, quote yang terikat ukuran, minimum hasil, dan masa berlaku. Prototype lintas jaringan menilai saldo lokal masing-masing. |
| **Penawaran** | Nama ENS versi, identitas penjual, endpoint atau digest manifest, jenis jasa, format output, jaringan dan aset, harga, penerima, estimasi durasi, serta status verifier. |
| **Permintaan dan bukti jasa** | ID yang stabil, revisi mandat, referensi snapshot, versi jasa, hash metode, kunci sesi, model yang dijanjikan jika dipakai, digest output, penerima, nilai fee, dan expiry. Verifikasi juga bukti model aktual yang terikat ke request dan response bila klaimnya mencakup model tersebut. |
| **Rencana** | ID versi, tindakan per jaringan, token dan ukuran, minimum hasil, perkiraan biaya, quote dan expiry, serta referensi hasil jasa. Persetujuan mengikat rencana atau batas tindakan yang dipilih pengguna. Wallet menandatangani transaksi yang cocok dengan cakupan ini. |
| **Log** | ID keputusan, versi, kode alasan, digest yang aman dipublikasikan, verdict, dan receipt. Log pembanding atau review menyimpan detail tambahan di kanal privat atau fixture yang telah disiapkan untuk publikasi. |

## Aturan Gerbang sebelum Dana Bergerak

1. **[Inferensi] Pemilihan jasa.** Agent mengikat kandidat ke versi ENS yang aktif. Revalidasi status, penerima, harga, masa berlaku, dan metode/model sebelum settlement. Untuk status versi, lakukan pembacaan ulang sedekat mungkin dengan penandatanganan dan catat referensi bloknya. Dokumentasikan batas konsistensi lintas jaringan.
2. **[Inferensi] Pembelian.** Gunakan satu kunci permintaan untuk reservasi anggaran dan retry. Reservasi dibuat secara atomik terhadap batas sesi. State berjalan dari persiapan ke reservasi, hasil terverifikasi, kemudian otorisasi yang dapat diselesaikan. Bukti gagal, perubahan versi, atau permintaan kedaluwarsa menghentikan jalur pembayaran. Jika status pengiriman belum pasti, tahan reservasi dan cari receipt sebelum mencoba ulang.
3. **[Inferensi] Settlement.** Kandidat awal adalah x402 Hedera `exact` dengan penandatangan fee payer di bawah kendali harness TEE. Validasi bahwa otorisasi pembeli saja belum cukup untuk menyelesaikan transfer dan bahwa hasil yang tidak sesuai tidak memperoleh tanda tangan tambahan. Jika jalurnya belum teruji, beri status integrasi belum terbukti. [Cara kerja x402 Hedera](https://docs.hedera.com/solutions/ai/x402/how-it-works)
4. **[Inferensi] Eksekusi DeFi.** Perlakukan jawaban penjual sebagai input rencana. Adapter tepercaya menyusun transaksi yang dapat diperiksa wallet. Validasi mandat dan persetujuan, termasuk target, akun, jaringan, ukuran, expiry, minimum hasil, dan fee. Bila dua jaringan terlibat, baca receipt dan saldo setelah tindakan Uniswap, hitung ulang kebutuhan Hedera, dan minta persetujuan baru jika batas yang disetujui terlampaui. Jika kebutuhan Hedera menjadi nol, tindakan Hedera dilewati untuk kasus itu.
5. **[Inferensi] Pencatatan.** Pisahkan pembayaran jasa dari aksi dana. Jika tindakan kedua berhenti atau gagal, simpan receipt tindakan yang sudah terjadi dan tampilkan posisi aktual. Jaga payload privat dari log publik, file submission, serta prompt yang akan disertakan.

## Spesifikasi Penerimaan

**[Inferensi]** ID berikut mengikat rancangan, pengerjaan, dan pengujian. Rincian kasus uji serta format hasil ada di [EVALUATION.md](EVALUATION.md).

| ID | Perilaku yang dapat diperiksa |
|---|---|
| **S1 — Mandat** | Dari portfolio aktual, pengguna memilih tujuan, meninjau batas, dan mengonfirmasi mandat. Mandat ambigu hanya bisa dipreview. Anggaran jasa terpisah dari persetujuan transaksi dana. |
| **S2 — Discovery dan pencabutan** | Dua seller dan versi berbeda di-resolve dari ENS. Agent memilih penawaran yang sesuai, dan versi yang dicabut berhenti dipakai. Penjual biasa tidak dapat membuat status verifier yang diterima wallet. |
| **S3 — Keputusan membeli** | Satu kasus data publik cukup menghasilkan keputusan tanpa fee. Kasus sulit menunjukkan dua kemungkinan yang mengubah tindakan secara material. Jasa kedua hanya dibeli bila ada pertanyaan baru yang masih relevan. |
| **S4 — Bukti dan pembayaran** | Hasil sah bisa dibayar sekali. Metode atau model yang berubah, versi dicabut sebelum settlement, dan bukti kedaluwarsa harus menghentikan settlement. Bukti dan receipt publik tidak memuat metode, input, atau mandat privat. |
| **S5 — Aksi dan persetujuan** | Wallet menolak rencana di luar mandat atau di luar versi persetujuan. Pada kasus dua jaringan, ukuran swap Hedera dihitung ulang dari hasil Uniswap yang terkonfirmasi. Satu aksi DeFi Hedera yang diputuskan agent terlihat pada receipt testnet. |
| **S6 — Evaluasi kebijakan** | Tiga mode dijalankan pada kasus yang disisihkan sebelum tuning. Tiga metrik dan dua perbandingan bisa direkonstruksi dari hasil per kasus. |
| **S7 — Demo** | Lima listing, empat aktor, jalur mandat terpandu, keputusan mandiri dan beli, bukti lolos dan ditolak, aksi, hasil uji, lalu peran lintas produk tiga partner tampil sesuai storyboard. |

## Log Keputusan Teknis

**[Inferensi]** Tambahkan satu baris saat pilihan teknis berubah. Jika perubahan menyentuh perilaku produk, perbarui [PRODUCT.md](../PRODUCT.md), spesifikasi, dan kasus uji yang terdampak pada perubahan yang sama.

| Tanggal/WIB | ID keputusan | Pilihan dan alasan | Risiko/prasyarat | Bukti atau perubahan kode |
|---|---|---|---|---|
| — | — | — | — | — |
