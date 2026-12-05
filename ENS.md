# Teraan — Best Integration of AI Agents with ENSv2

**[Fakta]** Dokumen ini mencatat persyaratan sponsor ENS dan bukti selama development. Nama root `teraan.eth` sudah terdaftar di ENSv2 Sepolia dan lima listing sudah bisa di-resolve (lihat Catatan Pengerjaan). URL live demo belum tersedia. [Ketentuan resmi Agentic Markets](https://ethglobal.com/events/agenticmarkets/prizes)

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
| 6 Des 2026 03:00 | Registrasi `teraan.eth` dan resolver | **[Fakta]** `teraan.eth` terdaftar di ENSv2 Sepolia selama 1 tahun, dibayar 8 MockUSDC. PermissionedResolver `0x294167d434Fd980d9520C974b274C1bf83bF9485` di-deploy lewat VerifiableFactory. Operator hanya diberi hak admin, tanpa hak menulis text secara umum. | [deploy resolver](https://sepolia.etherscan.io/tx/0x7d1524f435ede58474f2800a104dec6494c2f977d857a7f932b5152389cb7a99) · [commit](https://sepolia.etherscan.io/tx/0xb4b70f5150dfb285c6071528130ad24a441709f9d8d9b8d654d5882bb4831d01) · [register](https://sepolia.etherscan.io/tx/0x169cdfe6723b325a6817eb8292f89a2ec42f55fcffd1e8932f5962c1a3d99f09) · `scripts/ens/register.ts` · commit `e6e7749` | Alamat kontrak diambil dari tabel Sepolia ENSv2 di docs ENS. Deployment di beberapa tag repo `contracts-v2` memakai alamat lain, jadi alamat docs dipastikan dengan `ETH_REGISTRY()` di registrar. |
| 6 Des 2026 03:20 | ENS-01, ENS-02: lima listing | **[Fakta]** `stress-a`, `stress-b`, `exit`, `lprange`, dan `repay` di bawah `teraan.eth` memuat key ENSIP-26 `agent-context` dan `agent-endpoint[x402]`, serta key `teraan.*` (versi, model, harga, akun Hedera penerima, cakupan, `method_hash`). Seller A dan B punya akun penerima berbeda. | [stress-a](https://sepolia.etherscan.io/tx/0xe2b66d3f6e103d56479971f248b2e323c5c91ddd99eda9d3c429080adff13b2d) · [stress-b](https://sepolia.etherscan.io/tx/0x86660da365a5fdb78ed5056e060b14ad13d054997b9e6ebe1a59309ae8305714) · `scripts/ens/records.ts` · commit `c4b55d0` | `method_hash` masih `pending` sampai metode tersegel dibuat. Endpoint memakai URL deploy yang direncanakan. Keduanya diperbarui dengan menjalankan ulang skrip. |
| 6 Des 2026 03:20 | ENS-03: pemisahan izin | **[Fakta]** Lewat `grantSetterRoles`, operator hanya boleh menulis key listing, dan verifier `0x0F028d200a26dA697b6e1FBAD0bC92F917158314` hanya boleh menulis `teraan.status` dan `teraan.proof`. Upaya operator menulis `teraan.status` **revert di jaringan**. | [role operator](https://sepolia.etherscan.io/tx/0x6935fd548558a8c9d907e6cd140b4396012d576c498e739a3a7e6a3939b978fd) · [role verifier](https://sepolia.etherscan.io/tx/0xe339b67724fdd7d73f18caf2e21d250d2857a6dc5b8806036919273b9a82e285) · [uji negatif revert](https://sepolia.etherscan.io/tx/0x1c16d189bef7aa3a0200b1f2081f96c835e24c89e51f269a6414aace7180152f) | **[Fakta]** Hak per key berlaku untuk semua nama di resolver yang sama. Pemegang hak admin tetap bisa memberi dirinya sendiri hak tersebut. Karena itu setiap listing juga membawa tanda tangan EIP-712 verifier, dan pembeli menolak listing yang tanda tangannya tidak cocok. |
| 6 Des 2026 03:30 | Resolusi aktual | **[Fakta]** `scripts/ens/read.ts` me-resolve kelima nama lewat Universal Resolver `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe` dan memulihkan penanda tangan bukti. Hasilnya `status=active proofValid=true` untuk semuanya. | `lib/ens/read.ts` · commit `e53ddd8` | ENS-04 (pencabutan) dan ENS-05 (live demo) belum diuji. |

**[Inferensi]** Saat melakukan perubahan ENS, isi log ini dan perbarui [README](README.md#integrasi-partner) dengan bukti yang bisa dibuka juri. Gunakan [U02 di matriks evaluasi](docs/EVALUATION.md#matriks-penerimaan) untuk hasil verifikasi. Referensi publik hanya memuat nama, record, transaksi, dan data yang aman dibagikan.
