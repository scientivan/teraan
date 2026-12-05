# Teraan — Uniswap Developer Feedback

**[Fakta]** Track Build with Uniswap meminta `FEEDBACK.md` di repo publik dan tautannya di form sponsor. Status awal file ini adalah catatan hidup. Feedback integrasi aktual belum tercatat dan form belum dikirim. [Aturan track](https://ethglobal.com/events/agenticmarkets/prizes) · [Uniswap Developer Feedback Form](https://developers.uniswap.org/hackathon-feedback)

**[Inferensi]** Dalam rancangan Teraan, Uniswap menyediakan posisi LP, quote, dan aksi wallet yang dapat memengaruhi ukuran transaksi Hedera. Isi bagian berikut pada perubahan yang menyentuh Uniswap, setelah memperoleh pengalaman atau hasil yang bisa diperiksa.

| Area yang diuji | Paket, versi, jaringan, atau pool | Hasil aktual dan lokasi kode |
|---|---|---|
| Membaca posisi LP | — | — |
| Quote atau perbandingan ukuran | — | — |
| Menyiapkan atau menjalankan aksi yang disetujui | — | — |
| Memakai hasil aksi untuk keputusan berikutnya | — | — |

## Log Feedback

| Tanggal/WIB | Fitur dan skenario | Yang membantu atau menghambat | Ekspektasi dan hasil aktual | Langkah reproduksi, solusi, saran | Commit atau bukti |
|---|---|---|---|---|---|
| 6 Des 2026 02:29 | Mint posisi v3 WETH/USDC 0,3% di Unichain Sepolia lewat `NonfungiblePositionManager` | **[Fakta]** Alamat factory, QuoterV2, dan position manager dari docs Uniswap cocok dengan kontrak di jaringan. SwapRouter02 `0xd1AAE…B166` tidak ada di halaman yang kami pakai, jadi kami memverifikasinya lewat `factory()` dan `WETH9()`. | **[Fakta]** Ekspektasi: mint langsung setelah approve. Hasil: simulasi `mint` revert `STF` walau approve sudah terkonfirmasi. | **[Inferensi]** RPC publik `sepolia.unichain.org` di-load-balance, sehingga node yang menjawab `eth_estimateGas` bisa tertinggal satu blok. Solusi kami: ulangi simulasi beberapa kali dengan jeda 3 detik. Saran: sebut perilaku ini di docs testnet, atau sediakan endpoint RPC yang konsisten. | `scripts/uniswap/setup.ts` · [mint](https://sepolia.uniscan.xyz/tx/0x8e0bb69be342702f99899194ec9d094b5347fc8400955838bfd09d482f47135c) |
| 6 Des 2026 02:30 | Membaca posisi tepat setelah mint, lalu remove liquidity + swap | **[Fakta]** `positions(tokenId)` revert `Invalid token ID` beberapa detik setelah mint terkonfirmasi, dan swap setelah `collect` revert `STF`. Keduanya berhasil saat diulang. | **[Fakta]** Token ID dari simulasi kebetulan sama dengan yang ter-mint, tetapi itu tidak dijamin. Kami beralih ke log `Transfer` ERC-721 di receipt. | **[Inferensi]** Saran untuk docs: contoh mint yang mengambil `tokenId` dari event, bukan dari nilai return simulasi. | `lib/uniswap/unichain.ts` (`withLagRetry`) · [remove](https://sepolia.uniscan.xyz/tx/0x69d4ccafdef07a23f846978ce3ed62a49831e3da540d9da7a75983df23f0bc1b) · [swap](https://sepolia.uniscan.xyz/tx/0x02b20afc5930deb4575cd981c025664e0f1c89f60e6da5fe45a160fc4d1664a4) |
| 6 Des 2026 02:28 | Harga pool testnet WETH/USDC | **[Fakta]** Pool `0x8F46…B34e` berada di tick 173236, setara sekitar 29.978 USDC per WETH, dengan likuiditas aktif kecil. Quote 0,1 WETH hanya menghasilkan sekitar 2.371 USDC. | **[Inferensi]** Harga testnet jauh dari harga pasar, jadi angka dolar di demo kami sebut "unit testnet". Untuk demo, harga ini tetap berguna karena slippage-nya nyata dan terukur di quote bertingkat. | **[Inferensi]** Saran: daftar pool testnet yang dipelihara dengan likuiditas wajar akan memudahkan builder membuat demo realistis. | `scripts/uniswap/read.ts` |
| 6 Des 2026 02:39 | Swap `exactInputSingle` di SwapRouter02 langsung setelah `decreaseLiquidity` + `collect` | **[Fakta]** Transaksi tertambang tetapi gagal dengan `OutOfGas` (gas limit 124.115, terpakai 122.677). Trace menunjukkan pool sudah mentransfer WETH dan menerima USDC, lalu kehabisan gas di akhir callback. | **[Fakta]** Ekspektasi: estimasi gas viem cukup. Hasil: estimasi dibuat dari state node yang tertinggal (sebelum `collect`), sehingga terlalu rendah. | **[Inferensi]** Solusi: gas limit eksplisit 400.000 untuk swap dan 500.000 untuk multicall LP. Saran: docs Unichain bisa menyarankan buffer gas di testnet. | [tx gagal](https://sepolia.uniscan.xyz/tx/0x9263e5ee482b7bd5df7ba7b54510ac54f1f67f2af74f5c736eb3f799924f0e97) · commit `fix(uniswap): explicit gas limits` |
| 6 Des 2026 03:48 | Reset rentang LP: `decreaseLiquidity` + `collect`, lalu `mint` | **[Fakta]** Tx penutupan berhasil, tetapi membaca `balanceOf` pada blok tx itu langsung sesudahnya gagal dengan "Requested resource not found" dari RPC publik Unichain Sepolia. Mint dilanjutkan dengan membaca jumlah dari event `Collect` di receipt. `eth_getLogs` juga menolak rentang 3.000 blok (status 400), jadi pencarian dipecah per 450 blok. **[Inferensi]** Ambil jumlah hasil dari event receipt, bukan dari saldo, setiap kali tx berikutnya bergantung padanya. | [close](https://sepolia.uniscan.xyz/tx/0xfeb351b5a71402b05e08d0e4696013ff7c176a5f97b514cf66edad7f702c3e9c), [mint](https://sepolia.uniscan.xyz/tx/0x92141055f16828a866589ffb1bcf16d7dc6b5bde1dc3a806233c23cbfc7d24e7) |

## Sebelum Mengisi Form

- [ ] Ringkas manfaat dan hambatan dari log aktual.
- [ ] Tautkan kontrak dan baris kode integrasi dari [README](README.md).
- [ ] Salin URL publik file ini ke [form sponsor](https://developers.uniswap.org/hackathon-feedback).
- [ ] Catat waktu submit dan referensinya jika tersedia.
