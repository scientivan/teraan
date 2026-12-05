# Teraan — Best Integration of AI Agents with ENSv2

**[Fakta]** Dokumen ini mencatat persyaratan sponsor ENS dan tempat mengisi bukti selama development. Nama, deployment, dan URL live demo yang sudah diverifikasi masih belum dicatat. [Ketentuan resmi Agentic Markets](https://ethglobal.com/events/agenticmarkets/prizes)

## Yang Diminta Sponsor

| Ketentuan | Bukti yang akan dilampirkan | Status |
|---|---|---|
| **[Fakta]** ENSv2 harus jelas meningkatkan identitas atau kemudahan menemukan agent. | **[Inferensi]** Agent menemukan penawaran seller dari data resolusi ENSv2. Versi, endpoint, dan status yang dibaca menentukan langkah selanjutnya. | Belum diuji |
| **[Fakta]** Nama agent terdaftar dan berhasil di-resolve di **Sepolia atau Ethereum mainnet**. | **[Inferensi]** Catat nama lengkap, jaringan, registry atau resolver yang dipakai, transaksi registrasi, serta hasil resolusi aktual. | Belum tercatat |
| **[Fakta]** Integrasi dalam demo harus berfungsi dan memakai data aktual. | **[Inferensi]** Catat record atau rujukan manifest yang diambil saat runtime, dengan tautan kode yang menunjukkan pemakaiannya. | Belum diuji |
| **[Fakta]** Submission menyertakan **tautan live demo yang berfungsi**. Sponsor menyebut video saja belum memenuhi syarat. | **[Inferensi]** Buka dari sesi browser bersih dan jalankan langkah resolusi yang dapat diulang juri. Cantumkan URL serta instruksinya di README dan pengajuan. | URL belum tersedia |

**[Fakta]** Mainnet mendapat poin tambahan. Subname, Enhanced Access Control, dan metadata agent termasuk contoh penggunaan yang disebut sponsor. **[Inferensi]** Target Teraan adalah Sepolia, dengan versi jasa dan status verifier sebagai bagian dari keputusan pembelian. [Ketentuan sponsor](https://ethglobal.com/events/agenticmarkets/prizes) · [Rancangan ENSv2 Teraan](PRODUCT.md#ensv2-di-dalam-keputusan-pembelian)

## Bukti Teraan yang Dikumpulkan Selama Build

| Uji | Hasil yang diharapkan | Isi saat tersedia |
|---|---|---|
| **ENS-01 — Nama seller** | **[Inferensi]** Dua seller stress test dapat ditemukan dan dibedakan melalui nama dan versi ENSv2. | Nama seller A dan B, jaringan, registry/resolver, receipt registrasi, dan log hasil resolusi. |
| **ENS-02 — Manifest dan pilihan jasa** | **[Inferensi]** Agent membaca record versi, endpoint atau rujukan manifest, serta statusnya. Hasil resolusi memengaruhi penawaran yang dipakai atau dilewati. | Jenis record, hasil yang dibaca, versi manifest, lokasi kode, dan keputusan agent. |
| **ENS-03 — Pemisahan izin** | **[Inferensi]** Seller mengelola listing, sementara verifier dapat menerbitkan status bukti. Upaya seller menerbitkan status verifier ditolak oleh aturan yang diterapkan Teraan. | Akun publik tiap peran, aturan resolver atau pemeriksa tanda tangan, hasil uji positif dan negatif, serta commit. |
| **ENS-04 — Pencabutan** | **[Inferensi]** Perubahan status versi yang dicabut terbaca saat runtime dan membuat agent berhenti memakai penawaran itu. | Receipt perubahan record, referensi blok, hasil resolusi sebelum/sesudah, dan log keputusan pembelian. |
| **ENS-05 — Live demo** | **[Inferensi]** Juri membuka URL dan dapat memeriksa discovery serta resolusi aktual. Data fixture dan bagian yang sudah terhubung ke ENS memiliki status yang jelas. | URL publik, versi build, jaringan, nama yang perlu dicoba, langkah reproduksi, dan tanggal pemeriksaan. |

## Catatan Pengerjaan

| Tanggal/WIB | ID uji atau perubahan | Status dan hasil aktual | Commit, explorer, atau URL demo | Kendala dan tindak lanjut |
|---|---|---|---|---|
| — | — | Belum ada entri implementasi | — | — |

**[Inferensi]** Saat melakukan perubahan ENS, isi log ini dan perbarui [README](README.md#integrasi-partner) dengan bukti yang bisa dibuka juri. Gunakan [U02 di matriks evaluasi](docs/EVALUATION.md#matriks-penerimaan) untuk hasil verifikasi. Referensi publik hanya memuat nama, record, transaksi, dan data yang aman dibagikan.
