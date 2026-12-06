# Video Demo Teraan

## Naskah Final Bahasa Inggris

**[Inferensi]** Target **3:50**. Tiga bagian memakai slide Remotion. Bagian utama tampil sebagai **2:32 rekaman app live**, termasuk saat membuka receipt lama di dalam app. Alokasi baru mengikuti arahan Dien dan [workshop ETHGlobal](Transcript/what-to-expect.md). Uji durasi suara Dien sebelum mengunci cut. Cocokkan harga, versi, jumlah cek, dan status eksekusi run baru dengan klip dan receipt sebelum take narasi.

| Segmen dan waktu | Format | Narasi Dien | Gambar dan bukti |
|---|---|---|---|
| Hook · 0:00–0:12 | Animasi Remotion | Half of Uniswap v3 LPs lost money versus holding. On Teraan, agents find experts by ENS name, pay on Hedera only after proof, and act on Uniswap, without either side exposing secrets. | Temuan sampel 2021 → metode tersegel dan input privat → ENS, Hedera, Uniswap. Lihat storyboard hook. |
| 1 · 0:12–0:20 | Slide | Teraan comes from *tanda tera*, a stamp certifying a scale. Sellers, verifiers, agents, and wallet owners power four DeFi services. | Judul **Teraan**, empat aktor, empat jenis jasa. Label **Ilustrasi**. |
| 2 · 0:20–1:08 | App live | Here are two stress tests with different methods. The listing shows the seller, verifier, and versions buyers used. I can favor a seller for the services they offer. My portfolio counts USDC on Hedera and in Uniswap. I can describe a goal in my own words. Here I choose exposure protection and ask for a plan if the cap is at risk. I start with a cap of 350 USDC and confirm my mandate. Any trade still needs my approval. The grey options are planned for after the hackathon. | **0:20–0:41** S01, S05, S06, S11 (Market, favorit, metode, ENS dan profil). **0:41–1:08** S03, S04, bagian awal S13 (portfolio, tujuan, prompt Gemini, jawaban lanjutan, ringkasan dan konfirmasi cap 350). |
| 3 · 1:08–1:34 | App live | At 350 USDC, both public estimates say hold, so the agent buys nothing. I tighten the same mandate to 170 and allow trades on Hedera. The lower estimate still says hold. The upper estimate leaves no feasible trade. What will the LP hold if ETH rises? | Hasil S13 → revisi S14 melalui **Review and Confirm** → S15. Pertahankan urutan tindakan dan kedua kandidat. Potong waktu tunggu. |
| 4 · 1:34–1:52 | App live | My favored expert covers this price shock. The agent selects the active ENS version, one point zero point zero, for point three HBAR. A Phala confidential VM runs the sealed method on encrypted input. Nine checks pass, including the hardware quote, before x402 pays. | S16 → S17. Sorot alasan, versi yang tadi terlihat di S06, sembilan cek, Phala TDX dan x402. |
| 5 · 1:52–2:52 | App live | The public estimate gave no feasible swap. The verified answer gives us a size. The owner limited this run to Hedera. I review the amount and minimum output, then approve. In Receipts, I can check the SaucerSwap trade on HashScan, the x402 fee, and the HCS decision. A separate test logged a model mismatch before any fee moved. Assay is related work on challenging public claims. Past testnet runs show Uniswap execution, a range reset, and a loan repayment. Sellers can draft a listing, run a sample test, and see published methods. Grey options, including other payouts and exports, are planned for later. | **1:52–2:19** S18, S19, S20. Tampilkan ukuran sebelum/sesudah dan tujuan tautan HashScan tanpa tab explorer. **2:19–2:40** S07, S08, S22, S12. Beri label test terdahulu dan tampilkan ID HCS atau Uniscan yang terkait di atas klip app. **2:40–2:52** S09, S21. Perlihatkan draft Sell, uji sampel dan metode dari wallet penjual bila tersedia. |
| 6 · 2:52–3:30 | Slide | We replayed forty frozen episodes over twenty-four hours with the same prices, positions, and mandates. In standalone, fixed purchase, and Teraan order, exposure-limit violations were two each. Oversold units were nine hundred twenty-three point two one, zero, zero. Total cost including fees was eleven point six eight, twenty-seven point nine eight, and twenty-nine point three seven. Access to answers cut hand-backs from twenty to six and eliminated overselling. Teraan matched fixed purchase on these outcomes at higher cost. The benefit of the agent choosing services is not proven yet. | **Replay**. Mulai dengan proses, manifest, sumber harga dan tiga kebijakan. Tampilkan empat baris tabel saat angka dibacakan. Sisipkan v3-136 singkat dan S10 opsional dalam slide. |
| 7 · 3:30–3:50 | Slide | Uniswap handles LP positions, range resets, and repayment swaps. ENS gives sellers versioned identities. A separate verifier can revoke listing status. Hedera settles verified fees, logs decisions, and executes SaucerSwap trades. The grey options are post-hackathon plans. More venues later. Every expert answer is still paid and logged on Hedera. | Tiga kartu Uniswap, ENS, dan Hedera. Gunakan ikon partner dari app. Label **Ilustrasi** untuk peta fungsi. |

**[Fakta]** Tabel di layar memakai tepat tiga mode dari [eval v3](docs/EVALUATION.md#eval-v3-gas-terukur-di-dalam-kebijakan). Replay berjalan pada 40 episode uji yang dibekukan dengan harga ETH per jam, posisi serta mandat sintetis, dan horizon mandat 24 jam. Sumber proses ialah [manifest](eval/test-manifest-v3.json), [kode replay](eval/run.ts), dan [hasil run](eval/results/v3-c49dd15-test.json).

| Replay v3 · 40 episodes | Standalone | Fixed purchase | Teraan |
|---|---:|---:|---:|
| Exposure-limit violations | 2 | 2 | 2 |
| Handed back to owner | 20 | 6 | 6 |
| Oversold, units | 923.21 | 0 | 0 |
| Total cost incl. expert fees, units | 11.68 | 27.98 | 29.37 |

**[Fakta]** Contoh v3-136 untuk inset pada tabel. Pembelian tetap memakai stress test lalu merencanakan split dengan **10 unit Hedera** dan biaya **2.96 unit**. Teraan memakai stress test dan exit plan, memindahkan leg Hedera ke Uniswap, dengan **0 unit Hedera** dan biaya **1.46 unit**. Ini satu episode replay. [Hasil per episode](eval/results/v3-c49dd15-test.json) · [Eval v3](docs/EVALUATION.md#eval-v3-gas-terukur-di-dalam-kebijakan)

**[Inferensi]** Sisipkan caption **24-hour horizons · Frozen v3 test split**. Pertahankan tabel terbaca saat inset episode muncul. Jika artefak hasil tidak dapat ditampilkan saat review, beri status **Evaluasi belum diuji** pada potongan sementara dan tahan ekspor final. Remotion memakai kanvas terang bergrid samar, tipografi gelap, kartu putih, aksen kuning-oranye dan lilac, serta caption hitam maksimal dua baris di kiri bawah. Jendela app gelap tetap sesuai [DESIGN.md](DESIGN.md), dengan sudut membulat dan bayangan pada kanvas video. Pakai identitas Teraan dan cut yang mengikuti aksi. Pakai fade singkat hanya untuk elemen slide. Video memakai suara Dien dan framing layar tanpa kartu kamera. Ekspor 1920×1080, 30 fps, H.264/AAC. [Storyboard](PRODUCT.md#storyboard-demo) · [Aturan acara](reference.md#aturan-acara-dan-penjurian)

## Storyboard Hook

**[Fakta]** Loesch, Hindman, Richardson, dan Welch melaporkan bahwa pada 17 pool Uniswap v3 yang mencakup 43% TVL dalam studi 2021, LP menerima **$199,3 juta** fee dan mengalami **$260,1 juta** impermanent loss. Secara agregat hasil mereka **$60,8 juta** di bawah strategi memegang aset. Studi itu melaporkan **49,5%** LP dalam sampelnya memiliki hasil negatif terhadap acuan tersebut. [Studi dan metode](https://arxiv.org/abs/2111.09192) · [Temuan 49,5%, halaman 4](https://arxiv.org/pdf/2111.09192#page=4)

**[Fakta]** Studi dikaitkan dengan Bancor dan Topaze Blue. Heimbach dkk. mengkritik cakupan faktor yang dipakai Loesch dkk. dan menunjukkan hasil LP sangat bervariasi. Evaluasi Teraan v3 mengukur keputusan, eksposur, penjualan berlebih, dan biaya. [Pemberitaan studi](https://cryptobriefing.com/half-uniswap-v3-liquidity-providers-underperform-holding-bancor-study/) · [Studi lanjutan](https://arxiv.org/abs/2205.08904) · [Eval v3](docs/EVALUATION.md#eval-v3-gas-terukur-di-dalam-kebijakan)

**[Inferensi]** Kaitkan angka bersejarah itu dengan kebutuhan menganalisis risiko sebelum mengubah posisi LP. Pasar memberi agent akses ke analisis ahli. Metode penjual tersegel, input pembeli dikirim terenkripsi ke TEE, fee menunggu cek bukti, dan tindakan dana menunggu persetujuan owner. Istilah *private input* mengacu pada input yang dikirim ke layanan. Data on-chain mengikuti visibilitas jaringannya. Klaim video terbatas pada akses dan verifikasi analisis risiko. [Arsitektur dan status TEE](README.md#tee-status) · [Peran partner](PRODUCT.md#peran-partner-di-seluruh-produk)

| Waktu | Animasi | Teks layar |
|---|---|---|
| 0:00–0:03,5 | Hitung naik ke **49.5%**. Dua bar memakai satu skala. Bar impermanent loss tumbuh melewati fee. | **In the 2021 sample** · **of LPs underperformed holding** · **Fees $199.3M** · **Impermanent loss $260.1M**. Sumber **Loesch et al., Impermanent Loss in Uniswap v3, 2021 · 17 pools · 43% of TVL**. |
| 0:03,5–0:06 | Paket metode dan input bergembok menetap di sisi masing-masing. Jawaban bercentang bergerak ke agent terlebih dahulu. Koin baru bergerak ke seller setelah jawaban tiba. | **Teraan · A private marketplace for DeFi expertise** · **Method stays sealed** · **Position input stays private** · **Paid only after proof**. |
| 0:06–0:12 | Kartu **Find → Pay → Act** muncul saat nama partner diucapkan. Tahan ketiganya sekitar satu detik. | Gunakan tiga kartu di bawah. |

| Partner | Aksi | Baris utama | Baris kedua |
|---|---|---|---|
| ENS | Find | Find experts by ENS name | Listing versions and verifier revocation |
| Hedera | Pay | x402 settles after 9 checks pass | Decision records on HCS |
| Uniswap | Act | Approve LP changes and swaps | Range resets and swaps for repayment |

**[Fakta]** Bukti aplikasi mencakup pencabutan listing ENSv2, checkout Phala dengan sembilan cek sebelum settlement x402, aksi LP dan swap Uniswap, serta swap Uniswap untuk pelunasan di Morpho pada HCS #61. [ENS](ENS.md) · [Hedera](HEDERA.md) · [Receipt Uniswap dan Morpho](README.md#partner-integrations)

**[Inferensi]** Ukur suara Dien terlebih dahulu. Jika lebih dari 12,5 detik, pakai versi pendek dari brief dengan menghapus *versus holding* dari suara dan pertahankan acuan *underperformed holding* di layar. Jaga durasi natural. Posisi cue ENS, Hedera, dan Uniswap di frame review bersifat sementara. Geser masing-masing ke onset kata itu setelah trek suara tersedia. Slide arti nama dan aktor mendapat delapan detik, lalu app masuk pada **0:20**.

## Daftar Adegan untuk Claude

**[Fakta]** Dien menyetujui tampilan dan daftar adegan, mempertahankan **stress-a.teraan.eth**, memakai receipt lama untuk LP dan Morpho, serta mengizinkan masing-masing satu run **S13** dan **S15** sesuai batas di bawah. **S19** menunggu Dien melihat quote dan menyetujui swap sendiri. Sumber keputusan ialah persetujuan Dien di chat.

**[Inferensi]** Rekam alur pengguna berkelanjutan dari [Teraan](https://teraan.vercel.app) di Chrome sekitar **1470×808**. Masuk lewat **Open the app**, lalu pakai navigasi app dan state yang benar-benar dihasilkan klik pengguna. Ikuti urutan **S01 → S05 → S06 → S11 → S03 → S04 → S13 → S14 → S15 → S16 → S17 → S18 → S19 → S20 → S07 → S08 → S22 → S12 → S09 → S21**. **S02 pensiun**. **S10 opsional** untuk inset eval. URL di tabel membantu bila perlu memulihkan tampilan. Pakai satu tab dan akun demo dari Market sampai Receipts, sertakan klik yang membawa pengguna ke layar berikutnya, dan tahan hasil pada klip yang sama. Sisipkan test historis setelah receipt run baru. Setelah itu pindah peran ke **Expert** melalui UI untuk Sell.

**[Inferensi]** Simpan satu klip layar per ID di `~/Movies/Teraan-demo/<ID>-<nama>.mov`. S13 mencakup konfirmasi mandat dan hasil run yang sama. S14 mengedit mandat S13 lewat **Review and Confirm**. S15 menjalankan revisi yang dikonfirmasi. Pertahankan susunan klik asli. Rekam UI saat memuat dan tahan hasil, lalu Codex memotong waktu tunggu dengan cut pada kecepatan asli. Tetap di domain app live. Catat resolusi piksel klip, potongan area browser, dan target tautan explorer. Gunakan zoom hanya untuk menunjukkan bagian yang sedang dibaca pengguna.

**[Inferensi]** S01–S20 dan S22 memakai akun demo testnet dengan wallet tidak terhubung. S21 boleh memakai wallet testnet yang memang menandatangani listing, setelah Dien menyetujui koneksinya. Tunjukkan favorit yang sudah ada tanpa mematikannya untuk membuat adegan. Gunakan **View** dan profil untuk membandingkan penjual. Pertahankan state UI di antara klip dan jangan memalsukan checkout, data, atau tampilan. Reset dan reborrow tetap cadangan dengan izin terpisah.

**[Inferensi]** **Batas transaksi.** S13 dan S15 masing-masing punya satu klik run yang disetujui Dien. S15 dapat menyelesaikan x402 hingga **0.3 HBAR** dan menulis HCS sebelum ada persetujuan swap. Pada S19 hentikan rekaman saat Dien mengetik passcode. Rekam klik persetujuan hanya jika perekam bisa menyembunyikan seluruh field passcode. Jika tidak, simpan tampilan rencana sebelum input, biarkan Dien menyetujui di luar rekaman, lalu rekam hasil. Dien sendiri menekan **Approve and execute** setelah mengizinkan quote itu. Jika wallet meminta tanda tangan, berhenti karena run ini memakai akun demo. Laporkan kegagalan, harga atau versi berubah, cek kurang dari 9/9, plan berbeda, quote kedaluwarsa, atau status transaksi ambigu. **Run again** pada S15 adalah satu run yang disetujui untuk mandat yang baru dikonfirmasi. Pengulangan karena gagal perlu izin baru.

**[Inferensi]** **Cek baca saja sebelum S13 dan ulang sebelum S15.** Ambil snapshot baru dari [API live](https://teraan.vercel.app/api/snapshot). Jalankan perhitungan `stressQuestion`, `lpUsdcExact`, `otherUsdc`, `publicUniCap`, `bestPlan`, dan `exitQuestion` pada data itu seperti di [rencana persiapan](#rencana-persiapan-state-untuk-dien), tanpa memanggil API Agent. Pada S13 kedua estimasi harus **hold**. Pada S15 harus **hold / escalate → hedera only** setelah stress test, dengan saldo, quote, dan toleransi yang cukup. Cek [listing stress-a](https://teraan.vercel.app/app/market/stress-a) untuk status verifier, versi, dan fee yang disetujui. Jika dry-run berbeda, berhenti dan lapor. `scripts/demo/reset.ts --dry` dapat memeriksa preset 350/230/185, sedangkan cap 170 perlu perhitungan terpisah. `scripts/agent.ts` dapat membayar jasa dan menulis HCS, termasuk saat dipanggil tanpa `--execute`.

| ID · segmen | URL awal | Kondisi awal | Aksi rekaman | Bukti yang harus terbaca dan ditahan | Label | Pengulangan dan transaksi | Mentah → potong |
|---|---|---|---|---|---|---|---|---|
| S01 · 2 | [Landing](https://teraan.vercel.app) | Wallet Owner, stress-a dipertahankan bila sudah ada. | Masuk dari landing melalui **Open the app** lalu klik **Market**. Tahan katalog **All**, klik **Stress test** untuk membandingkan dua penawaran inti. Tunjukkan badge **Favored** milik stress-a. Jika belum aktif di profil ini, klik bintang **Add stress-a.teraan.eth to my favored experts** sekali. Buka **Favored (1)**, lalu kembali ke **Stress test** untuk S05. | Empat kategori dan lima listing inti 8 dtk. Dua stress test inti 5 dtk. Kategori abu-abu 3 dtk. Listing tambahan boleh tetap terlihat. | Ilustrasi | Ulang, perubahan favorit hanya di browser. | 27 → 9 dtk |
| S03 · 2 | [Portfolio](https://teraan.vercel.app/app) | Wallet Owner, data saldo selesai dimuat. | Klik **Portfolio** pada navigasi. Bila filter saldo **All** sudah aktif, langsung baca total dan komponennya. Tunjuk **More venues for the agent**. Klik **Position details** di **Uniswap Liquidity**, tahan, lalu **Close details**. | Eksposur dan komponen saldo Hedera, Unichain, LP 7 dtk. Venue abu-abu 3 dtk. Posisi aktual dan rentang Uniswap 5 dtk. | Ilustrasi | Ulang, baca saja. | 25 → 8 dtk |
| S04 · 2 | [Agent](https://teraan.vercel.app/app/agent) | Wallet Owner, **Choose a Goal**. | Dari Portfolio klik **Limit Exposure**. Tahan pilihan yang tersedia dan pilihan abu-abu. Isi **Want something else? Describe it** dengan `Keep my USDC under 350 units for the next 24 hours.`. Klik **Find a matching goal**, tahan hasil **This fits Limit Stablecoin Exposure**, klik **Use it**. Berhenti di langkah 2. | Pilihan tujuan dan **Coming later** 6 dtk. Kecocokan tujuan dan **Describe Your Goal** 6 dtk. Laporkan hasil berbeda atau error Gemini. | Ilustrasi | Ulang, hanya Gemini dan browser. | 22–60 → 7 dtk |
| S05 · 2 | [Listing stress-b](https://teraan.vercel.app/app/market/stress-b) | Wallet Owner, listing selesai dimuat. | Dari kartu stress-b pada Market, klik **View** → **Open the full listing page**. Tunjuk versi, harga, dan cakupan. Gunakan **Market** untuk kembali. | Nama, versi, harga, dan cakupan price paths 5 dtk. | Ilustrasi | Ulang, baca saja. | 9 → 3 dtk |
| S06 · 2 | [Listing stress-a](https://teraan.vercel.app/app/market/stress-a) | Wallet Owner, listing selesai dimuat. | Dari kartu stress-a, klik **View** → **Open the full listing page**. Baca versi, harga, serta **Verifier** dan **Versions Buyers Used**. Gunakan **Market** untuk kembali. | Nama, versi 1.0.0, 0.3 HBAR, status verifier dan riwayat versi 8 dtk. Biarkan header **Payments land in** terbaca. | Ilustrasi | Ulang, baca saja. | 15 → 6 dtk |
| S07 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, keputusan HCS historis. | Setelah S20, klik **Refused** → pilih keputusan `buy-1796518803110`. Hover **no fee** dan simpan target **#47**. | `stress-b.teraan.eth`, tooltip **failed: model_version**, **no fee**, **Fees paid 0 HBAR**, **#47** 12 dtk. | Eksekusi testnet · Historical refusal | Ulang, baca saja. | 22 → 9 dtk |
| S08 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, run terdahulu yang membeli dua jasa. | Klik **Traded** → pilih keputusan dengan awalan `dec-mxbjfql7`. Sorot kedua pembelian, rencana **seller split 56.31 uniswap + 0 hedera**, dan **tx 2**. Catat link **tx 2** dan **#94**. | **rabbystress** dan **exit**, fee terpisah, **unichain done**, **#94**, target Uniscan `0x1120…706b` 12 dtk. | Eksekusi testnet · Earlier Uniswap run | Ulang, baca saja. | 23 → 4 dtk |
| S09 · 5 | [Sell](https://teraan.vercel.app/app/sell) | Expert, wizard baru dan tanpa wallet. | Klik **Expert** untuk membuka **Sell a Method**. Isi **Method name** dengan `Demo stress test` → **Next**. Isi **Description for buyers** dengan `Estimate USDC exposure after an ETH price shock.` → **Next**. Tahan daftar **Category**. Klik **Stress test** → **Next**. Tahan **ENS Name** singkat → **Next**. Scroll ke jenis metode, klik **Test on sample input** → **Next**. Tahan daftar payout, lalu buka **Your Methods** dari header bila melakukan S21. | Kategori abu-abu, **More ways to write a method**, **More ways to get paid**, masing-masing 4 dtk. Framing contoh draft, tanpa menyorot kode. | Ilustrasi | Ulang, hanya draft dan uji template di browser. Berhenti sebelum **Publish**. | 45 → 9 dtk |
| S10 · 6 · Opsional | [Evaluation](https://teraan.vercel.app/app/eval) | Wallet Owner, halaman hasil v3. | Tahan judul dan kartu hasil. Scroll ke **Replay Method**, tahan, lalu kembali ke hasil. | **Replay Method**, hash manifest `f4dfb8d37a7e26ac`, commit `c49dd15` 12 dtk. Tiga kartu kebijakan 8 dtk untuk referensi edit. | Replay | Ulang, baca artefak final. Tidak rerun eval. | 27 → 0–4 dtk di dalam slide |
| S11 · 2 | [Profil seller](https://teraan.vercel.app/app/market/seller/0x3D3645529277091Fc12ee3eA9c8E2cA6F3390E49) | Wallet Owner, profil seller rabbystress. | Di Market, temukan `rabbystress.teraan.eth` dan klik tautan **by 0x3D36…0E49** pada kartunya. Tahan signer dan daftar. Klik **View** pada listing bila perlu, lalu lanjut ke Portfolio lewat navigasi. | Akun signer, identitas seller, verifikasi dan versi 8 dtk. | Ilustrasi | Ulang, baca saja. | 18 → 3 dtk |
| S12 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, gunakan run lama dengan utang yang sudah lunas. | Klik **Traded** → pilih keputusan dengan awalan `repay-mxb6b4hj`. Sorot aksi dan catat **tx 1**, **tx 2**, serta **#61**. | **Loan repayment**, **swap done**, **repay done** 7 dtk. | Eksekusi testnet · Earlier loan repayment | Ulang, baca saja. | 15 → 4 dtk |
| S13 · 2, 3 | [Agent](https://teraan.vercel.app/app/agent), lanjutan S04 | Wallet Owner, **Describe Your Goal** dengan teks dari S04. Cap 350, dua jaringan, semua saldo, stress-a favorit. | Pertahankan teks tujuan dari S04 dan klik **Draft the mandate**. Di review pilih **Every place the wallet found USDC** dan **Prepare a plan for me to approve**. Pastikan **Exposure cap** 350, **Horizon** 24, **Sell limit** 150, **Slippage limit** 1%, dan shock sampai +20%. Atur **Budget per answer** dan **Budget per session** ke 0. Cek di **Advanced Settings** bahwa kedua jaringan aktif, trigger 0 dan path replay mati. Klik **Confirm mandate** → **Run the agent** sekali. Saat selesai, tunjukkan **Public Data Is Enough** → **Review the plan**. | Pertanyaan, ringkasan, anggaran, dan **Confirm mandate** 12 dtk. **Public Data Is Enough**, kedua rencana **hold**, **No Trade Needed** dan **Fees paid 0 HBAR** total 12 dtk. Catat HCS plan. | Ilustrasi untuk mandat, Eksekusi testnet untuk keputusan | Sekali take untuk klik Run. HCS plan dan biaya jaringan. Fee jasa dan swap nol. | 50–140 → 20 dtk (12 mandat + 8 keputusan) |
| S14 · 3 | [Agent](https://teraan.vercel.app/app/agent), tab S13 | Wallet Owner, berada di hasil **No Trade Needed**. Revisi mandat yang sama. | Klik **Review and Confirm** di panel langkah. Ubah **Exposure cap** dari 350 ke 170 dan kedua budget ke 0.3. Di **Advanced Settings** matikan **Unichain Sepolia, Uniswap**, biarkan **Hedera testnet, SaucerSwap** aktif, dan pastikan semua sumber saldo tetap dihitung. Pertahankan horizon 24 jam, limit jual 150, slippage 1%, trigger 0, toleransi 3, quote age 600 detik, deadline 180 detik, path replay mati, shock sampai +20% dan stress-a favorit. Tahan aksi abu-abu, kembali ke ringkasan, dan klik **Confirm mandate**. | Perubahan cap dan budget, sakelar jaringan, ringkasan dan konfirmasi revisi total 13 dtk. | Ilustrasi | Ulang sampai konfirmasi saja. Konfirmasi menyimpan mandat di browser. | 30–90 → 9 dtk |
| S15 · 3 | [Agent](https://teraan.vercel.app/app/agent), tab S14 | Wallet Owner, **Run the Agent**. Preset kustom 170, Hedera saja untuk trade, semua saldo dihitung, stress-a favorit, budget 0.3/0.3. | Sesudah cek baca saja, klik **Run again** sekali untuk revisi yang baru dikonfirmasi. Bila tombol menunjukkan **Run the agent**, gunakan tombol itu. Scroll ke **Worth Paying for an Answer** dan sorot **Lower Estimate** serta **Upper Estimate**. Tetap di langkah 4. | Pertanyaan puncak eksposur LP, lower **hold**, upper **escalate** dan alasan, angka live, cap 170. Tahan 13 dtk. | Eksekusi testnet | Sekali take. Run otomatis dapat membayar **0.3 HBAR** via x402, menulis HCS pembelian dan plan. | 25–180 → 9 dtk |
| S16 · 4 | [Agent](https://teraan.vercel.app/app/agent), tab S15 | Wallet Owner, gunakan hasil run S15 yang sama. | Scroll ke **Choosing a Seller on ENS**. Sorot `stress-a.teraan.eth`, alasan **chosen: one of your favored experts**, harga dan alasan untuk seller lain. Jangan klik tautan seller. | Seller dipilih, alasan, alternatif, biaya 0.3 HBAR 11 dtk. Catat ID keputusan dari log. | Eksekusi testnet | Fragmen run S15, boleh merekam ulang tampilan tanpa reload dan tanpa run baru. | 16 → 7 dtk |
| S17 · 4 | [Agent](https://teraan.vercel.app/app/agent), tab S16 | Wallet Owner, run S15 yang sama. | Scroll ke **Accepted and Paid**. Tahan sembilan baris, cap **Settled**, dan **See it on HashScan**. Catat link dan HCS purchase dari **Live Log**. | **All 9 checks passed**, **Intel TDX quote from the Phala CVM is genuine**, **0.3 HBAR**, link pembayaran 15 dtk. | Eksekusi testnet · x402 fee | Fragmen run S15. Boleh merekam ulang tampilan tanpa transaksi. | 20 → 11 dtk |
| S18 · 5 | [Agent](https://teraan.vercel.app/app/agent), tab S17 | Wallet Owner, run S15 selesai dan quote berlaku. Dien siap di komputer. | Klik **Review the plan**. Sorot **Plan from Public Data** dan **Plan After Verified Answers**, lalu baris **SaucerSwap, Hedera testnet** dan minimum HBAR. | Eskalasi tanpa swap → ukuran USDC SaucerSwap aktual. Risiko sebelum dan sesudah, fee jasa, estimasi gas, masa berlaku quote 16 dtk. | Eksekusi testnet · Proposed action | Fragmen run S15. Boleh merekam ulang tampilan selama quote berlaku. | 21 → 10 dtk |
| S19 · 5 | [Agent](https://teraan.vercel.app/app/agent), tab S18 | Wallet Owner, quote berlaku. Plan **hedera only** dan perkiraan sekitar 15 USDC pada snapshot awal. | Tahan panel persetujuan. Jeda perekam untuk **Operator passcode**. Dien memeriksa nominal dan menekan **Approve and execute**. Lanjutkan sesuai aturan passcode di atas. Setelah **Executed in Stages**, tahan **SaucerSwap on Hedera** dan simpan target tautan transaksi. Jika ada dua hash, identifikasi swap lewat receipt dan pisahkan approval token. | Langkah **done**, ukuran aktual, link HashScan aksi, label **Testnet execution** 10 dtk. HCS swap dari log 5 dtk. | Eksekusi testnet · SaucerSwap | Sekali take. Swap USDC → HBAR dan HCS swap. Approval token hanya jika allowance berubah dan Dien telah mengizinkan. | 25–120 → 9 dtk |
| S20 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, tab yang sama supaya keputusan S15 muncul di **Started here**. | Dari hasil swap klik **All receipts** → **Started here** → pilih ID S15. Jika mirror belum muncul, klik **Read the log again** setelah beberapa detik. Sorot secara terpisah link biaya HBAR, **tx** aksi dan nomor **#** HCS. Tahan **Export CSV** dan label abu-abu di atas tabel. | Tiga jenis record dari keputusan yang sama 10 dtk. Export **Coming later** 3 dtk. Catat ID, HCS purchase/plan/swap dan URL. | Eksekusi testnet untuk receipt, Ilustrasi untuk export | Ulang, baca saja. Jangan gunakan link Uniscan yang salah untuk hash Hedera. Ambil link HashScan aksi dari S19. | 25–60 → 8 dtk |
| S21 · 5 | [Your Methods](https://teraan.vercel.app/app/sell/listings) | Expert. Wallet testnet yang pernah memublikasikan listing sudah terhubung atau Dien menyetujui koneksinya. Contoh signer `0x3D36…0E49` untuk rabbystress. | Buka **Your Methods**. Tunjuk versi dan status, lalu klik judul listing atau **Details of rabbystress.teraan.eth** jika memakai signer tersebut. Jika tampil **Connect Your Wallet** atau **No Published Methods**, laporkan dan pakai S11 sebagai bukti listing publik. | Daftar metode, versi, status, dan detail 6 dtk. Tidak ada tanda tangan atau publish. | Ilustrasi | Ulang, hanya baca ENS. Putuskan koneksi app setelah selesai jika wallet penjual hanya dipakai untuk rekaman. | 15–30 → 3 dtk |
| S22 · 5 | [Receipts](https://teraan.vercel.app/app/receipts) | Wallet Owner, bukti terdahulu. | Klik **All** → pilih `lp-mxayfpgl-36bd`. Sorot `lprange.teraan.eth` dan rencana pada **#40**. Catat referensi close dan mint dari README untuk overlay. | Plan range, HCS #40 dan referensi Uniscan posisi #418396 → #418397. Beri label berbeda pada plan dan receipt eksekusi. | Eksekusi testnet · Earlier LP range | Ulang, baca saja. | 18 → 4 dtk |

**[Fakta]** Rujukan untuk memilih receipt: [penolakan CVM #47](https://hashscan.io/testnet/topic/0.0.11750452/message/47), [run dua jasa #94](https://hashscan.io/testnet/topic/0.0.11750452/message/94), [swap Uniswap dari run dua jasa](https://sepolia.uniscan.xyz/tx/0x1120aec2455d53d5156cf4781bedfddc6a2942d9b476937684b25a208408706b), [repay #61](https://hashscan.io/testnet/topic/0.0.11750452/message/61), [reset rentang LP](https://sepolia.uniscan.xyz/tx/0xfdd8b39b4d73d25b280e7205fadf1da2a9dc7bca109f3edd321d8a757dc1ddcc), dan [pencabutan verifier ENS](https://sepolia.etherscan.io/tx/0x140897b4e2dc5b3aeea4d95ed4989ba67adeb4d72ef8924344f59e444079d217). HCS menautkan transaksi berdasarkan ID atau hash. Untuk aksi Hedera, pakai HashScan dari panel eksekusi karena pembaca Receipts dapat menganggap hash EVM sebagai Unichain. [Kode pembaca](lib/hedera/log-read.ts) · [Kode panel aksi](app/app/agent/page.tsx)

**[Inferensi]** Jika S13 atau S15 gagal, simpan status dan screenshot diagnostik di luar repo, lalu kirim ID keputusan, status, serta link publik yang ada ke Dien dan Codex. Pertahankan rekaman aman yang sudah berhasil. Bila reserve tercatat tetapi pembayaran belum pasti, periksa receipt dan HCS sebelum meminta persetujuan baru untuk retry.

## Prioritas Potongan App

**[Inferensi]** Durasi berikut menjumlah **152 detik**. Jika gambar perlu diringkas, kurangi klik pengantar dan jeda di kelompok tiga sebelum mengurangi bukti keputusan utama. Pakai insert HCS/HashScan/Uniscan di atas rekaman app yang sesuai, dengan label bukti dan ID yang benar.

| Prioritas | Aksi | Waktu | Cara dan alasan |
|---|---|---:|---|
| 1 | Portfolio, tujuan bahasa biasa, mandat dan konfirmasi | 27 dtk | Live tanpa transaksi. Tunjukkan sumber posisi, batas, dan izin sebelum keputusan. |
| 1 | Keputusan tanpa membeli, revisi mandat, dan pertanyaan yang memicu pembelian | 26 dtk | Run live. S13 menulis HCS. S15 dapat menyelesaikan x402. Cabang bawah dan atas menjelaskan pembelian. |
| 1 | Pilihan versi, bukti, x402 dan penolakan | 27 dtk | S16–S17 memakai run S15. S07 membaca receipt lama #47. Tunjukkan perbedaan transaksi dan penolakan setelah memeriksa bukti. |
| 1 | Review, persetujuan, swap SaucerSwap, Receipts | 27 dtk | S19 sekali take. S20 membaca keputusan yang sama. Jumlah swap, biaya jasa dan audit punya bukti sendiri. |
| 2 | Market, perbandingan metode, favorit, versi dan profil | 21 dtk | Live tanpa transaksi. Menunjukkan identitas seller serta dampak pilihan owner pada checkout. |
| 2 | Draft Sell, sampel, daftar metode seller | 12 dtk | Live tanpa publish. S21 memerlukan wallet testnet yang sudah memiliki listing. Bila wallet itu tidak tersedia, pakai tiga detiknya untuk hasil sampel dan profil publish yang sudah tampil di S11. |
| 3 | Aksi Uniswap, reset rentang LP, dan pelunasan Morpho | 12 dtk | Baca receipt lama lewat app. S22 memasangkan plan LP historis dengan referensi mint Uniscan. Kedua operasi mengandung perubahan state bila dieksekusi kembali. |

## Rencana Persiapan State untuk Dien

**[Fakta]** Snapshot live **16:46:26 WIB, blok Unichain 69697957** mencatat 28.738931 USDC di Hedera dan utang Morpho 0. Perhitungan dari snapshot itu memberi batas publik **133.93–240.53**, puncak eksak **184.99** dan hasil berikut. [Snapshot live](https://teraan.vercel.app/api/snapshot) · [Perhitungan](lib/agent/policy.ts)

| Cap dan jaringan | Hasil perhitungan dari snapshot |
|---|---|
| **350**, kedua jaringan | Batas bawah dan atas sama-sama **hold**. |
| **230**, kedua jaringan | Rencana publik dapat mengusulkan Uniswap di batas atas. Puncak eksak di bawah cap, jadi hasil akhirnya **hold**. |
| **185**, kedua jaringan, slippage 0.3% | Puncak eksak di bawah cap, sehingga tidak ada pengurangan atau kebutuhan exit plan. |
| **170**, semua saldo dihitung, trade hanya Hedera, slippage 1% | Batas bawah **hold**, batas atas **escalate**. Pada puncak eksak, rencana **hedera only** sebesar **14.99 USDC** dengan minimum sekitar **10.687 HBAR**. Tidak ada exit plan. |

**[Fakta]** Pembacaan Mirror Node untuk akun demo `0.0.11749791` menunjukkan allowance SaucerSwap sudah cukup pada saat dicek. Kode swap mengirim approval ERC-20 hanya jika allowance kurang dari ukuran aktual. [Allowance di Mirror Node](https://testnet.mirrornode.hedera.com/api/v1/accounts/0.0.11749791/allowances/tokens?spender.id=0.0.1414040&token.id=0.0.5449) · [Kode swap](lib/hedera/saucerswap.ts#L89)

| Urutan | Persetujuan dan tindakan | Nilai atau batas |
|---|---|---|
| 1 | **[Inferensi]** Ikuti urutan rekaman dan cek snapshot, quote, allowance, versi, serta status verifier dengan baca saja. Gunakan preferred **stress-a** sesuai persetujuan Dien. | **[Fakta]** API live mencatat **stress-a v1.0.0, 0.3 HBAR**, aktif dan proof valid. Ada dua listing stress test aktif lain di **0.2 HBAR**. [API Market](https://teraan.vercel.app/api/market) |
| 2 | **[Fakta]** Dien mengizinkan satu run mudah S13 di chat. | **[Fakta]** Mandat anggaran 0 menutup pembelian. Run tetap dapat menulis satu pesan plan HCS, dengan biaya jaringan. [Kode keputusan](lib/agent/decide.ts#L241) |
| 3 | **[Fakta]** Dien mengizinkan satu run S15 dalam mandat 170 dengan stress-a di chat. | **[Inferensi]** Maksimum **0.3 HBAR** fee jasa dan gas testnet untuk settlement dan pesan HCS pembelian/plan. |
| 4 | **[Inferensi]** Dien memeriksa quote S19 sebelum memutuskan apakah menyetujui satu eksekusi dari akun demo dengan passcode. Jika allowance kurang, berhenti untuk persetujuan approval token sebelum klik. | **[Inferensi]** Perkiraan **14.99 USDC → HBAR**, gas swap diperkirakan UI dari receipt terukur (**2.32 unit**), ditambah biaya pesan HCS. Nominal dan minimum output mengikuti quote yang Dien setujui. |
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

**[Inferensi]** Pilihan tambahan untuk Dien. Gunakan bukti terdahulu untuk LP dan Morpho agar swap Hedera menjadi satu-satunya aksi DeFi baru. Jika Dien meminta pengulangan live, siapkan setelah take utama dan minta persetujuan terpisah. **Plan the range** dapat menarik **0.4 HBAR** untuk satu jawaban sebelum **Approve and reset**. Langkah reset bisa menutup dan mencetak ulang posisi Uniswap. Repay live perlu transaksi **reborrow.ts** sesuai tabel, lalu **Plan the repayment** yang dapat menarik **0.4 HBAR**, dan persetujuan terpisah untuk swap dan repay. Ambil ulang snapshot sebelum adegan berikutnya yang memakai saldo atau posisi tersebut. [Listing LP](https://teraan.vercel.app/app/market/lprange) · [Listing repay](https://teraan.vercel.app/app/market/repay) · [Kode tujuan Agent](app/app/agent/page.tsx)

**[Inferensi]** Jadwal WIB. Ikuti urutan sesi app di daftar adegan. Siapkan Dien di komputer sebelum bagian run utama dan persetujuan. Setelah take, Dien merekam satu trek WAV/M4A atau tujuh klip narasi dalam urutan tabel. Sasaran handoff klip **19:00**, suara **19:45**, potongan awal **21:15**, ekspor dan cek **22:30**. Gunakan sisa waktu untuk dashboard, form Uniswap yang diisi Dien, dan buffer menuju **00:00**.

## Catatan Rekaman

**[Fakta]** Tabel diisi Claude setelah tiap take. Isi link publik atau ID transaksi serta sequence HCS bila tersedia, dan **OK / ulang / gagal** dengan alasan. Catat resolusi dan durasi mentah dari file asli. Pakai SHA deployment app dari metadata Vercel atau commit yang dikonfirmasi Dien.

| ID | File | Commit app | Receipt atau tx yang muncul | Resolusi piksel | Durasi mentah | Status |
|---|---|---|---|---|---|---|
| S01 | | | | | | |
| S02 | | | | | | Dipensiunkan |
| S03 | | | | | | |
| S04 | | | | | | |
| S05 | | | | | | |
| S06 | | | | | | |
| S07 | | | | | | |
| S08 | | | | | | |
| S09 | | | | | | |
| S10 | | | | | | |
| S11 | | | | | | |
| S12 | | | | | | |
| S13 | | | | | | |
| S14 | | | | | | |
| S15 | | | | | | |
| S16 | | | | | | |
| S17 | | | | | | |
| S18 | | | | | | |
| S19 | | | | | | |
| S20 | | | | | | |
| S21 | | | | | | |
| S22 | | | | | | |
