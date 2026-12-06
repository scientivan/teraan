# Video Demo Teraan

## Naskah Final Bahasa Inggris

**[Inferensi]** Potongan target **3:50**, mengikuti [tujuh segmen storyboard](PRODUCT.md#storyboard-demo). Kalimat tentang run baru mengikuti hasil klip S15–S20. Cocokkan angka, versi, jumlah cek, dan status eksekusi dengan footage serta receipt sebelum Dien merekam narasi. Label bukti tetap berbahasa Indonesia sesuai permintaan.

| Segmen dan waktu | Narasi Dien | Gambar dan bukti |
|---|---|---|
| 1 · 0:00–0:25 | Teraan comes from *tanda tera*, a stamp certifying a scale. This marketplace lets AI agents buy expertise with hardware-backed proof. Sellers list private methods, a verifier signs their status, agents buy with private inputs, and wallet owners approve trades. Our first catalog is DeFi, starting with stress tests, exit plans, LP ranges, and debt repayment. | S01, S02. Judul di atas Market. Sorot lima listing inti dan empat peran. Label **Ilustrasi** untuk pengenalan alur. Judul **Teraan** dan subjudul **Verified expertise for AI agents**. |
| 2 · 0:25–0:55 | This demo wallet holds USDC on Hedera and in a Uniswap liquidity position. I choose to limit stablecoin exposure. When the cap is at risk, I want the agent to prepare a plan for me to approve. The mandate sets what counts toward the cap, how long it applies, and the budget for expert answers. Confirming it gives the agent a budget. Trading takes a separate approval. | S03, S04, S14. Sorot saldo, pilihan tujuan, satu jawaban lanjutan, ringkasan, dua batas belanja yang terpisah, lalu **Confirm mandate**. **Ilustrasi**. |
| 3 · 0:55–1:15 | At 350 USDC, both public estimates say hold. The agent pays zero. At 170, the question is how much USDC the LP will hold if ETH rises. The lower estimate says hold. The upper estimate leaves no feasible trade. | S13, S15. Bedakan dua mandat. Tahan tampilan **Public Data Is Enough**, lalu batas bawah dan atas dari run cap 170. **Eksekusi testnet**, dengan sublabel keputusan saja pada S13. |
| 4 · 1:15–1:58 | Two stress tests answer the same kind of question with different methods. My favored expert covers this price shock. The agent resolves its active ENS version, one point zero point zero, priced at point three HBAR. A Phala confidential VM runs the sealed method on encrypted input. Nine checks pass, including the Intel TDX quote, before x402 settles the fee on Hedera. In a separate test, a seller switched models. The gate refused it before payment and logged the rejection on Hedera. Assay is related work that challenges public claims after a response. | S05, S06, S16, S17, S07. Listing **Ilustrasi**. Pembelian dan penolakan historis **Eksekusi testnet**. Bedakan receipt fee x402 dan HCS #47. |
| 5 · 1:58–2:38 | The public estimate could not size a feasible trade, so it proposed no swap. The verified peak gives the agent a size. The owner limited this run to Hedera. I review the SaucerSwap amount, minimum output, and fresh quote before approving. Here is the swap receipt on HashScan. The expert fee and the decision log have separate records. In an earlier testnet run, a stress test and an exit plan led to a Uniswap action. Here is that separate receipt on Uniscan. | S18, S19, S08. Tampilkan ukuran aktual sebelum dan sesudah. Jika rencana publik eskalasi, tulis **No feasible swap → [ukuran aktual] USDC**. Label klip lama **Eksekusi testnet · Earlier Uniswap run**. Tampilkan explorer untuk HashScan aksi dan Uniscan sebagai insert edit. |
| 6 · 2:38–3:22 | We replayed forty frozen test episodes over twenty-four-hour horizons, with the same prices, portfolios, and mandates. Only the buying policy varied. The order is standalone, fixed purchase, and Teraan. Exposure-limit violations were two in each. Oversold units were nine hundred twenty-three point two one, zero, zero. Total cost including expert fees was eleven point six eight, twenty-seven point nine eight, and twenty-nine point three seven units. Access to answers cut hand-backs from twenty to six and eliminated overselling in this replay. Teraan matched fixed purchase on those outcomes at a higher total cost. The benefit of the agent choosing services is not proven yet. | S10 dan kartu **Replay** v3. 2:38–2:50 tampilkan manifest beku, run yang selesai, dan kebijakan. 2:50–3:22 tampilkan tabel empat metrik dan sorot singkat episode v3-136. |
| 7 · 3:22–3:50 | Uniswap reads liquidity positions, resets ranges, and swaps for loan repayment. ENS gives sellers identities and versions. A separate verifier can revoke their status. Hedera settles verified answers over x402, logs decisions through HCS, and executes through SaucerSwap. The grey options are planned for after the hackathon. More venues later. Every expert answer is still paid and logged on Hedera. | S09, S11, S12, S20. Sisipkan detail LP dari tail S03, listing dan status verifier dari S06, serta receipt range reset dan revoke dalam edit. Sertakan label **Ilustrasi** atau **Eksekusi testnet** pada tiap potongan. |

**[Fakta]** Tabel di layar memakai tepat tiga mode dari [eval v3](docs/EVALUATION.md#eval-v3-gas-terukur-di-dalam-kebijakan). Replay berjalan pada 40 episode uji yang dibekukan dengan harga ETH per jam, posisi serta mandat sintetis, dan horizon mandat 24 jam. Sumber proses ialah [manifest](eval/test-manifest-v3.json), [kode replay](eval/run.ts), dan [hasil run](eval/results/v3-c49dd15-test.json).

| Replay v3 · 40 episodes | Standalone | Fixed purchase | Teraan |
|---|---:|---:|---:|
| Exposure-limit violations | 2 | 2 | 2 |
| Handed back to owner | 20 | 6 | 6 |
| Oversold, units | 923.21 | 0 | 0 |
| Total cost incl. expert fees, units | 11.68 | 27.98 | 29.37 |

**[Fakta]** Contoh v3-136 untuk inset pada tabel. Pembelian tetap memakai stress test lalu merencanakan split dengan **10 unit Hedera** dan biaya **2.96 unit**. Teraan memakai stress test dan exit plan, memindahkan leg Hedera ke Uniswap, dengan **0 unit Hedera** dan biaya **1.46 unit**. Ini satu episode replay. [Hasil per episode](eval/results/v3-c49dd15-test.json) · [Eval v3](docs/EVALUATION.md#eval-v3-gas-terukur-di-dalam-kebijakan)

**[Inferensi]** Sisipkan caption singkat **24-hour horizons · Frozen v3 test split**. Pertahankan tabel terbaca saat inset episode muncul. Jika artefak hasil tidak dapat ditampilkan saat review, beri status **Evaluasi belum diuji** pada potongan sementara dan tahan ekspor final. Kartu judul, label bukti, sorotan, dan tabel memakai Inter, kaca abu netral, foto gelap, serta angka tabular. Potong waktu tunggu pada kecepatan asli. Ekspor MP4 1920×1080, H.264/AAC. [DESIGN.md](DESIGN.md) · [Storyboard](PRODUCT.md#storyboard-demo) · [Aturan acara](reference.md#aturan-acara-dan-penjurian)

## Daftar Adegan untuk Claude

**[Inferensi]** Rekam berurutan S01–S20 dengan Chrome sekitar **1470×808**. Simpan satu klip layar per ID di `~/Movies/Teraan-demo/<ID>-<nama>.mov`. Pakai tab dan profil browser yang sama untuk S13–S19. Mulai klip dengan UI stabil, tahan bukti sesuai tabel, dan biarkan jeda asli. Codex akan memotong waktu tunggu dan menambahkan label, zoom, kartu replay, serta insert explorer. Rekam area app live saja. Catat target link explorer tanpa merekam tab explorer. Jaga kursor jauh dari teks kecuali untuk klik atau hover yang diminta.

**[Inferensi]** Semua klip memakai **wallet tidak terhubung** dan akun demo testnet. Status **Wallet Owner** berlaku kecuali S09 (**Expert**). Untuk S01–S12, preset, cap, dan jaringan mandat tidak menentukan adegan. Biarkan favored experts sesuai pilihan Dien. Jalur yang disiapkan mempertahankan hanya **stress-a.teraan.eth**. Jika Dien memilih mengosongkannya, tunggu pembaruan naskah dan harga sebelum S15. Semua klip memakai state sekarang tanpa menjalankan `reset.ts` atau `reborrow.ts`. Untuk S13–S20 ikuti state pada baris masing-masing.

**[Inferensi]** **Batas transaksi.** Dien harus memberi izin di chat sebelum klik **Run the agent** pada S13 atau S15. Klik S15 dapat menyelesaikan x402 dan menulis HCS sebelum ada persetujuan swap. Pada S19 hentikan rekaman saat Dien mengetik passcode. Rekam klik persetujuan hanya jika perekam bisa menyembunyikan seluruh field passcode. Jika tidak, simpan tampilan rencana sebelum input, biarkan Dien menyetujui di luar rekaman, lalu rekam hasil. Dien sendiri menekan **Approve and execute**. Jika halaman meminta tanda tangan wallet, berhenti karena state yang diminta adalah akun demo. Laporkan kegagalan, harga atau versi yang berubah, bukti kurang dari 9/9, plan berbeda, quote kedaluwarsa, atau status transaksi ambigu. Jangan klik **Run again**, mengubah cap, atau mengulang transaksi untuk memperbaiki take.

**[Inferensi]** **Cek baca saja sebelum S13 dan ulang sebelum S15.** Ambil snapshot baru dari [API live](https://teraan.vercel.app/api/snapshot). Jalankan perhitungan `stressQuestion`, `lpUsdcExact`, `otherUsdc`, `publicUniCap`, `bestPlan`, dan `exitQuestion` pada data itu seperti di [rencana persiapan](#rencana-persiapan-state-untuk-dien), tanpa memanggil API Agent. Pada S13 kedua estimasi harus **hold**. Pada S15 harus **hold / escalate → hedera only** setelah stress test, dengan saldo, quote, dan toleransi yang cukup. Cek [listing stress-a](https://teraan.vercel.app/app/market/stress-a) untuk status verifier, versi, dan fee yang disetujui. Jika dry-run berbeda, berhenti dan lapor. `scripts/demo/reset.ts --dry` dapat memeriksa preset 350/230/185, sedangkan cap 170 perlu perhitungan terpisah. `scripts/agent.ts` dapat membayar jasa dan menulis HCS, termasuk saat dipanggil tanpa `--execute`.

| ID · segmen | URL awal | Kondisi awal | Aksi rekaman | Bukti yang harus terbaca dan ditahan | Label | Pengulangan dan transaksi | Mentah → potong |
|---|---|---|---|---|---|---|---|
| S01 · 1 | [Market](https://teraan.vercel.app/app/market) | Wallet Owner, profil belum mengubah favorite. | Klik **All**. Tahan grid, lalu klik **Stress test** dan arahkan kursor ke `stress-a.teraan.eth` dan `stress-b.teraan.eth`. Kembali **All**. | Empat kategori dan lima listing inti 8 dtk. Dua stress test inti 5 dtk. Kategori abu-abu 3 dtk. Listing tambahan boleh tetap terlihat. | Ilustrasi | Ulang, baca saja. | 25 → 14 dtk |
| S02 · 1 | [Market](https://teraan.vercel.app/app/market) | Wallet Owner, **All**. | Klik ikon **Who does what**. Setelah menahan tampilan, klik **Close details**. | **Seller**, **Verifier**, **Buyer Agent**, **Wallet Owner**, dan batas peran 12 dtk. | Ilustrasi | Ulang, baca saja. | 17 → 11 dtk |
| S03 · 2, 7 | [Portfolio](https://teraan.vercel.app/app) | Wallet Owner, data saldo selesai dimuat. | Pilih **All**, tahan. Tunjuk **More venues for the agent**. Klik **Position details** di **Uniswap Liquidity**, tahan, lalu **Close details**. | Eksposur dan komponen saldo Hedera, Unichain, LP 7 dtk. Venue abu-abu 3 dtk. Posisi aktual dan rentang Uniswap 5 dtk untuk insert partner. | Ilustrasi | Ulang, baca saja. | 25 → 8 dtk + tail untuk S09 |
| S04 · 2 | [Agent](https://teraan.vercel.app/app/agent) | Wallet Owner, **Choose a Goal**. | Tahan tiga pilihan aktif dan tiga contoh abu-abu. Klik **Limit Stablecoin Exposure** → **Continue**. Berhenti di langkah 2. | Pilihan tujuan dan **Coming later** 6 dtk. Judul **Describe Your Goal** 2 dtk. | Ilustrasi | Ulang, perubahan browser saja. | 14 → 6 dtk |
| S05 · 4 | [Listing stress-b](https://teraan.vercel.app/app/market/stress-b) | Wallet Owner, listing selesai dimuat. | Tunjuk header versi dan harga, lalu arahkan kursor ke cakupan metode. | Nama, versi, harga, dan cakupan price paths 5 dtk. | Ilustrasi | Ulang, baca saja. | 9 → 4 dtk |
| S06 · 4, 7 | [Listing stress-a](https://teraan.vercel.app/app/market/stress-a) | Wallet Owner, listing selesai dimuat. | Tunjuk versi dan harga. Hover **Signed by** tanpa membuka link. Arahkan kursor ke **Verifier** dan **Versions Buyers Used**. | Nama, versi 1.0.0, 0.3 HBAR, status verifier dan riwayat versi 8 dtk. Biarkan header **Payments land in** terbaca. | Ilustrasi | Ulang, baca saja. | 15 → 6 dtk + tail untuk S11 |
| S07 · 4 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, keputusan HCS historis. | Klik **Refused** → pilih keputusan `buy-1796518803110`. Hover **no fee** dan simpan target **#47**. | `stress-b.teraan.eth`, tooltip **failed: model_version**, **no fee**, **Fees paid 0 HBAR**, **#47** 12 dtk. | Eksekusi testnet · Historical refusal | Ulang, baca saja. | 22 → 11 dtk |
| S08 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, run terdahulu yang membeli dua jasa. | Klik **Traded** → pilih keputusan dengan awalan `dec-mxbjfql7`. Sorot kedua pembelian, rencana **seller split 56.31 uniswap + 0 hedera**, dan **tx 2**. Catat link **tx 2** dan **#94**. | **rabbystress** dan **exit**, fee terpisah, **unichain done**, **#94**, target Uniscan `0x1120…706b` 12 dtk. | Eksekusi testnet · Earlier Uniswap run | Ulang, baca saja. | 23 → 10 dtk |
| S09 · 7 | [Sell](https://teraan.vercel.app/app/sell) | Expert, wizard baru dan tanpa wallet. | Isi **Method name** dengan `Demo stress test` → **Next**. Isi **Description for buyers** dengan `Estimate USDC exposure after an ETH price shock.` → **Next**. Tahan daftar **Category**. Klik **Stress test** → **Next**. Tahan **ENS Name** singkat → **Next**. Scroll ke jenis metode, klik **Test on sample input** → **Next**. Tahan daftar payout, lalu selesai. | Kategori abu-abu, **More ways to write a method**, **More ways to get paid**, masing-masing 4 dtk. Framing contoh draft, tanpa menyorot kode. | Ilustrasi | Ulang, hanya draft dan uji template di browser. Berhenti sebelum **Publish**. | 45 → 8 dtk termasuk insert LP S03 |
| S10 · 6 | [Evaluation](https://teraan.vercel.app/app/eval) | Wallet Owner, halaman hasil v3. | Tahan judul dan kartu hasil. Scroll ke **Replay Method**, tahan, lalu kembali ke hasil. | **Replay Method**, hash manifest `f4dfb8d37a7e26ac`, commit `c49dd15` 12 dtk. Tiga kartu kebijakan 8 dtk untuk referensi edit. | Replay | Ulang, baca artefak final. Tidak rerun eval. | 27 → 12 dtk, diikuti kartu edit 32 dtk |
| S11 · 7 | [Profil seller](https://teraan.vercel.app/app/market/seller/0x3D3645529277091Fc12ee3eA9c8E2cA6F3390E49) | Wallet Owner, profil seller rabbystress. | Tahan signer dan daftar. Klik **View** pada `rabbystress.teraan.eth`, arahkan kursor ke **Signed by**, **Verifier**, dan **Versions Buyers Used**. | Akun signer, identitas seller, verifikasi dan versi 8 dtk. | Ilustrasi | Ulang, baca saja. | 18 → 5 dtk termasuk insert ENS S06 |
| S12 · 7 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, gunakan run lama dengan utang yang sudah lunas. | Klik **Traded** → pilih keputusan dengan awalan `repay-mxb6b4hj`. Sorot aksi dan catat **tx 1**, **tx 2**, serta **#61**. | **Loan repayment**, **swap done**, **repay done** 7 dtk. | Eksekusi testnet · Earlier loan repayment | Ulang, baca saja. | 15 → 5 dtk |
| S13 · 3 | [Agent](https://teraan.vercel.app/app/agent) | Wallet Owner. Preset **Public data is enough**, cap 350, kedua jaringan aktif, semua saldo dihitung, favorite sesuai pilihan Dien. | **Limit Stablecoin Exposure** → **Continue** → klik contoh yang diawali **Keep my USDC under 350 units** → **Draft the mandate**. Di review pastikan **Exposure cap** 350 dan **Slippage limit** 1%, lalu pilih **Every place the wallet found USDC**, **Prepare a plan for me to approve**, isi **Budget per answer** dan **Budget per session** dengan 0. Di **Advanced Settings** pastikan **Wake-up trigger** 0, **Replay price paths** mati, kedua jaringan aktif, serta skenario shock sampai +20%. **Confirm mandate**. Setelah izin chat Dien, **Run the agent** sekali → **Review the plan**. | **Public Data Is Enough** dan kedua rencana **hold** 6 dtk. **No Trade Needed**, **Fees paid 0 HBAR** 6 dtk. Catat HCS plan. | Eksekusi testnet · Decision only | Sekali take untuk klik Run. HCS plan dan gas HCS. Fee jasa dan trade nol. | 50–140 → 9 dtk |
| S14 · 2 | [Agent](https://teraan.vercel.app/app/agent) | Wallet Owner. Mandat baru untuk contoh utama. Cap 170 kustom. Jaringan eksekusi hanya Hedera, semua saldo dihitung, stress-a satu-satunya favorite sesuai izin. | **Limit Stablecoin Exposure** → **Continue**. Isi **What should the agent do?** dengan `Keep my USDC under 170 units for 24 hours. Sell at most 150 USDC with up to 1% slippage. Spend up to 0.3 HBAR total and per answer.` → **Draft the mandate**. Pilih **Every place the wallet found USDC** dan **Prepare a plan for me to approve**. Cek **Your Favored Experts**. Cek **Exposure cap** 170, **Horizon** 24, **Sell limit** 150, **Slippage limit** 1%, kedua budget 0.3. Buka **Advanced Settings** → matikan **Unichain Sepolia, Uniswap** dan biarkan **Hedera testnet, SaucerSwap** aktif. Cek tiga sumber saldo aktif, trigger 0, toleransi 3, quote age 600 detik, decision deadline 180 detik, path replay mati, shock sampai +20%. Tahan aksi abu-abu. Tutup **Advanced Settings**, sorot ringkasan, klik **Confirm mandate**. | Pertanyaan dan jawaban 5 dtk. Ringkasan cap, anggaran, 24 jam, alamat demo otomatis dan izin Hedera 7 dtk. Aksi abu-abu 3 dtk. **Confirm mandate** 2 dtk. | Ilustrasi | Ulang sampai tahap konfirmasi saja. Konfirmasi menyimpan mandat di browser. | 60–150 → 16 dtk |
| S15 · 3 | [Agent](https://teraan.vercel.app/app/agent), tab S14 | Wallet Owner, **Run the Agent**. Preset kustom 170, Hedera saja untuk trade, semua saldo dihitung, stress-a favorit, budget 0.3/0.3. | Sesudah cek baca saja dan izin chat Dien untuk x402/HCS, klik **Run the agent** sekali. Scroll ke **Worth Paying for an Answer** dan sorot **Lower Estimate** serta **Upper Estimate**. Tetap di langkah 4. | Pertanyaan puncak eksposur LP, lower **hold**, upper **escalate** dan alasan, angka live, cap 170. Tahan 13 dtk. | Eksekusi testnet | Sekali take. Run otomatis dapat membayar **0.3 HBAR** via x402, menulis HCS pembelian dan plan. | 25–180 → 11 dtk |
| S16 · 4 | [Agent](https://teraan.vercel.app/app/agent), tab S15 | Wallet Owner, gunakan hasil run S15 yang sama. | Scroll ke **Choosing a Seller on ENS**. Sorot `stress-a.teraan.eth`, alasan **chosen: one of your favored experts**, harga dan alasan untuk seller lain. Jangan klik tautan seller. | Seller dipilih, alasan, alternatif, biaya 0.3 HBAR 11 dtk. Catat ID keputusan dari log. | Eksekusi testnet | Fragmen run S15, boleh merekam ulang tampilan tanpa reload dan tanpa run baru. | 16 → 9 dtk |
| S17 · 4 | [Agent](https://teraan.vercel.app/app/agent), tab S16 | Wallet Owner, run S15 yang sama. | Scroll ke **Accepted and Paid**. Tahan sembilan baris, cap **Settled**, dan **See it on HashScan**. Catat link dan HCS purchase dari **Live Log**. | **All 9 checks passed**, **Intel TDX quote from the Phala CVM is genuine**, **0.3 HBAR**, link pembayaran 15 dtk. | Eksekusi testnet · x402 fee | Fragmen run S15. Boleh merekam ulang tampilan tanpa transaksi. | 20 → 13 dtk |
| S18 · 5 | [Agent](https://teraan.vercel.app/app/agent), tab S17 | Wallet Owner, run S15 selesai dan quote berlaku. Dien siap di komputer. | Klik **Review the plan**. Sorot **Plan from Public Data** dan **Plan After Verified Answers**, lalu baris **SaucerSwap, Hedera testnet** dan minimum HBAR. | Eskalasi tanpa swap → ukuran USDC SaucerSwap aktual. Risiko sebelum dan sesudah, fee jasa, estimasi gas, masa berlaku quote 16 dtk. | Eksekusi testnet · Proposed action | Fragmen run S15. Boleh merekam ulang tampilan selama quote berlaku. | 21 → 15 dtk |
| S19 · 5 | [Agent](https://teraan.vercel.app/app/agent), tab S18 | Wallet Owner, quote berlaku. Plan **hedera only** dan perkiraan sekitar 15 USDC pada snapshot awal. | Tahan panel persetujuan. Jeda perekam untuk **Operator passcode**. Dien memeriksa nominal dan menekan **Approve and execute**. Lanjutkan sesuai aturan passcode di atas. Setelah **Executed in Stages**, tahan **SaucerSwap on Hedera** dan simpan target tautan transaksi. Jika ada dua hash, identifikasi swap lewat receipt dan pisahkan approval token. | Langkah **done**, ukuran aktual, link HashScan aksi, label **Testnet execution** 10 dtk. HCS swap dari log 5 dtk. | Eksekusi testnet · SaucerSwap | Sekali take. Swap USDC → HBAR dan HCS swap. Approval token hanya jika allowance berubah dan Dien telah mengizinkan. | 25–120 → 15 dtk |
| S20 · 7 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, tab yang sama supaya keputusan S15 muncul di **Started here**. | Klik **Started here** → pilih ID S15. Jika mirror belum muncul, klik **Read the log again** setelah beberapa detik. Sorot secara terpisah link biaya HBAR, **tx** aksi dan nomor **#** HCS. Tahan **Export CSV** dan label abu-abu di atas tabel. | Tiga jenis record dari keputusan yang sama 10 dtk. Export **Coming later** 3 dtk. Catat ID, HCS purchase/plan/swap dan URL. | Eksekusi testnet untuk receipt, Ilustrasi untuk export | Ulang, baca saja. Jangan gunakan link Uniscan yang salah untuk hash Hedera. Ambil link HashScan aksi dari S19. | 25–60 → 10 dtk |

**[Fakta]** Rujukan untuk memilih receipt: [penolakan CVM #47](https://hashscan.io/testnet/topic/0.0.11750452/message/47), [run dua jasa #94](https://hashscan.io/testnet/topic/0.0.11750452/message/94), [swap Uniswap dari run dua jasa](https://sepolia.uniscan.xyz/tx/0x1120aec2455d53d5156cf4781bedfddc6a2942d9b476937684b25a208408706b), [repay #61](https://hashscan.io/testnet/topic/0.0.11750452/message/61), [reset rentang LP](https://sepolia.uniscan.xyz/tx/0xfdd8b39b4d73d25b280e7205fadf1da2a9dc7bca109f3edd321d8a757dc1ddcc), dan [pencabutan verifier ENS](https://sepolia.etherscan.io/tx/0x140897b4e2dc5b3aeea4d95ed4989ba67adeb4d72ef8924344f59e444079d217). HCS menautkan transaksi berdasarkan ID atau hash. Untuk aksi Hedera, pakai HashScan dari panel eksekusi karena pembaca Receipts dapat menganggap hash EVM sebagai Unichain. [Kode pembaca](lib/hedera/log-read.ts) · [Kode panel aksi](app/app/agent/page.tsx)

**[Inferensi]** Jika S13 atau S15 gagal, simpan status dan screenshot diagnostik di luar repo, lalu kirim ID keputusan, status, serta link publik yang ada ke Dien dan Codex. Pertahankan rekaman aman yang sudah berhasil. Bila reserve tercatat tetapi pembayaran belum pasti, periksa receipt dan HCS sebelum meminta persetujuan baru untuk retry.

## Rencana Persiapan State untuk Dien

**[Fakta]** Snapshot live **16:14:01 WIB, blok Unichain 69696011** mencatat 28.738931 USDC di Hedera dan utang Morpho 0. Perhitungan dari snapshot itu memberi batas publik **133.93–240.53**, puncak eksak **184.99** dan hasil berikut. [Snapshot live](https://teraan.vercel.app/api/snapshot) · [Perhitungan](lib/agent/policy.ts)

| Cap dan jaringan | Hasil perhitungan dari snapshot |
|---|---|
| **350**, kedua jaringan | Batas bawah dan atas sama-sama **hold**. |
| **230**, kedua jaringan | Rencana publik dapat mengusulkan Uniswap di batas atas. Puncak eksak di bawah cap, jadi hasil akhirnya **hold**. |
| **185**, kedua jaringan, slippage 0.3% | Puncak eksak di bawah cap, sehingga tidak ada pengurangan atau kebutuhan exit plan. |
| **170**, semua saldo dihitung, trade hanya Hedera, slippage 1% | Batas bawah **hold**, batas atas **escalate**. Pada puncak eksak, rencana **hedera only** sebesar **14.99 USDC** dengan minimum sekitar **10.687 HBAR**. Tidak ada exit plan. |

**[Fakta]** Pembacaan Mirror Node untuk akun demo `0.0.11749791` menunjukkan allowance SaucerSwap sudah cukup pada saat dicek. Kode swap mengirim approval ERC-20 hanya jika allowance kurang dari ukuran aktual. [Allowance di Mirror Node](https://testnet.mirrornode.hedera.com/api/v1/accounts/0.0.11749791/allowances/tokens?spender.id=0.0.1414040&token.id=0.0.5449) · [Kode swap](lib/hedera/saucerswap.ts#L89)

| Urutan | Persetujuan dan tindakan | Nilai atau batas |
|---|---|---|
| 1 | **[Inferensi]** Rekam S01–S12 dan cek snapshot, quote, allowance, versi, serta status verifier dengan baca saja. Gunakan preferred **stress-a** pada S15 jika Dien setuju. | **[Fakta]** API live mencatat **stress-a v1.0.0, 0.3 HBAR**, aktif dan proof valid. Ada dua listing stress test aktif lain di **0.2 HBAR**. [API Market](https://teraan.vercel.app/api/market) |
| 2 | **[Inferensi]** Dien mengizinkan satu run mudah S13. | **[Fakta]** Mandat anggaran 0 menutup pembelian. Run tetap dapat menulis satu pesan plan HCS, dengan biaya jaringan. [Kode keputusan](lib/agent/decide.ts#L241) |
| 3 | **[Inferensi]** Dien mengizinkan satu run S15 dalam mandat 170. Anggaran 0.3 membatasi checkout ke satu stress test pada harga yang diperiksa. | **[Inferensi]** Maksimum **0.3 HBAR** fee jasa dan gas testnet untuk settlement dan pesan HCS pembelian/plan. |
| 4 | **[Inferensi]** Dien memeriksa rencana dan menyetujui satu eksekusi S19 dari akun demo dengan passcode. Jika allowance kurang, berhenti untuk persetujuan approval token sebelum klik. | **[Inferensi]** Perkiraan **14.99 USDC → HBAR**, gas swap diperkirakan UI dari receipt terukur (**2.32 unit**), ditambah biaya pesan HCS. Nominal dan minimum output mengikuti quote yang Dien setujui. |
| Cadangan | **[Inferensi]** Pertimbangkan reset atau buka pinjaman hanya jika bukti yang sudah tersedia gagal memenuhi kebutuhan video. Hitung ulang snapshot dan minta izin terpisah. | **[Fakta]** `reset.ts` menukar HBAR untuk menambah sekitar **55.01 USDC** pada snapshot ini. Input HBAR dihitung dari quote saat itu. `reborrow.ts` meminjam **5 USDC**, dapat mentransfer **4 USDC**, dan dapat menambah **0.0005 WETH** bila saldo WETH rendah. [Reset](scripts/demo/reset.ts) · [Reborrow](scripts/morpho/reborrow.ts) |

**[Inferensi]** Ulangi dry-run baca saja dengan cara ini. Jalankan dari root repo. Perintah memakai hasil GET, kebijakan lokal, dan quote yang sudah ada pada snapshot.

```sh
rtk proxy curl -fsS https://teraan.vercel.app/api/snapshot -o /tmp/teraan-demo-snapshot.json &&
rtk proxy node --import tsx <<'NODE'
const { readFileSync } = require("node:fs");
const { DEFAULT_MANDATE } = require("./lib/agent/defaults.ts");
const {
  bestPlan, exitQuestion, HBAR_IN_UNITS, lpUsdcExact,
  otherUsdc, publicUniCap, stressQuestion,
} = require("./lib/agent/policy.ts");
const { snapshot } = JSON.parse(readFileSync("/tmp/teraan-demo-snapshot.json", "utf8"));
const peakLp = lpUsdcExact(snapshot.unichain.lp, snapshot.unichain.lp.p * 1.2);
const peak = otherUsdc(snapshot) + peakLp;
console.log({ takenAt: snapshot.takenAt, block: snapshot.unichain.block, hederaUsdc: snapshot.hedera.usdc });
for (const cap of [350, 170]) {
  const mandate = structuredClone(DEFAULT_MANDATE);
  mandate.goal.maxUnits = cap;
  if (cap === 170) mandate.limits.allowedActions = ["saucer_swap"];
  const question = stressQuestion(snapshot, mandate);
  const after = bestPlan(snapshot, mandate, peak, peakLp, publicUniCap(snapshot, mandate, peakLp)).best;
  const exit = exitQuestion(snapshot, mandate, peak, peakLp, 0.5 * HBAR_IN_UNITS);
  console.log({
    cap, bounds: question.bounds, lower: question.planIfLo.label, upper: question.planIfHi.label,
    wouldBuyStress: question.material, peak, after: after.label, steps: after.steps,
    wouldNeedExit: exit.material,
  });
}
NODE
```

**[Inferensi]** Jadwal WIB. Selesaikan capture baca saja dahulu, lalu S13–S20 dengan Dien dan satu run utama. Setelah take, Dien merekam satu trek WAV/M4A atau tujuh klip narasi dalam urutan tabel. Sasaran handoff klip **19:00**, suara **19:45**, potongan awal **21:15**, ekspor dan cek **22:30**. Gunakan sisa waktu untuk dashboard, form Uniswap yang diisi Dien, dan buffer menuju **00:00**.

## Catatan Rekaman

**[Fakta]** Tabel diisi Claude setelah tiap take. Isi link publik atau ID transaksi serta sequence HCS bila tersedia, dan **OK / ulang / gagal** dengan alasan. Pakai SHA deployment app dari metadata Vercel atau commit yang dikonfirmasi Dien.

| ID | File | Commit app | Receipt atau tx yang muncul | Durasi mentah | Status |
|---|---|---|---|---|---|
| S01 | | | | | |
| S02 | | | | | |
| S03 | | | | | |
| S04 | | | | | |
| S05 | | | | | |
| S06 | | | | | |
| S07 | | | | | |
| S08 | | | | | |
| S09 | | | | | |
| S10 | | | | | |
| S11 | | | | | |
| S12 | | | | | |
| S13 | | | | | |
| S14 | | | | | |
| S15 | | | | | |
| S16 | | | | | |
| S17 | | | | | |
| S18 | | | | | |
| S19 | | | | | |
| S20 | | | | | |
