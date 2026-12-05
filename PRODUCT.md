# Teraan — Rancangan Produk Final

**[Fakta]** Dien menetapkan nama **Teraan**, dari *tanda tera*, cap resmi yang menjamin akurasi timbangan. Teraan adalah rancangan **marketplace tempat agent AI membeli keahlian yang bisa mereka verifikasi**, dengan bukti asal-usul dari perangkat keras dan privasi dua sisi untuk metode penjual serta input pembeli. **Strategi DeFi adalah katalog pertama.** Agent Hedera adalah pembeli yang mendemonstrasikan marketplace.

**[Fakta]** Dokumen ini menjadi acuan tunggal rancangan Teraan per 5 Desember 2026. Keputusan produk, usulan implementasi, dan hasil uji memiliki status terpisah. Workspace ini berisi rancangan. Implementasi agent, hasil jasa aktual, dataset evaluasi terpisah, dan receipt demo end-to-end belum tersedia di sini.

## Navigasi

- [Masalah dan pengguna awal](#masalah-dan-pengguna-awal)
- [Bentuk produk](#bentuk-produk)
- [Antarmuka mandat agent](#antarmuka-mandat-agent)
- [Identitas jasa, privasi, dan pembayaran](#identitas-jasa-privasi-dan-pembayaran)
- [Tiga track partner](#tiga-track-partner)
- [Rancangan agent Hedera](#rancangan-agent-hedera)
- [Evaluasi dan video demo](#evaluasi-dan-video-demo)
- [Validasi sebelum submission](#validasi-sebelum-submission)

**[Fakta]** Dien memilih [build langsung](docs/IMPLEMENTATION_PLAN.md#workflow-build-langsung). Gunakan [evaluasi](docs/EVALUATION.md) untuk mencatat uji serta hasil. [Rancangan teknis awal](docs/TECHNICAL_DESIGN.md) tersimpan sebagai rekam perancangan.

## Masalah dan Pengguna Awal

**[Inferensi]** Pembeli pertama yang ditargetkan adalah operator agent DeFi yang mengelola posisi LP atau portfolio dengan batas risiko dan belanja. Penjual awal adalah analis risiko, penyusun strategi, atau developer yang mengemas metode berulang sebagai jasa per panggilan. Hipotesisnya, agent pembeli bersedia membayar untuk menutup celah informasi tertentu apabila hasil itu dapat memperbaiki keputusan yang penting bagi pemilik wallet. Kemauan membayar dan keunggulan keputusan masih perlu diuji.

**[Fakta]** Ada preseden publik untuk dua masalah produk. SEC mencatat Presto memberikan pengungkapan yang menyesatkan tentang asal teknologi AI. Cisco melaporkan pegawai memasukkan informasi nonpublik ke alat AI generatif. Bukti tersebut mendukung masalah asal-usul layanan dan perlindungan input. [SEC](https://www.sec.gov/enforcement-litigation/administrative-proceedings/33-11352-s) · [Cisco](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2024/m01/organizations-ban-use-of-generative-ai-over-data-privacy-security-cisco-study.html)

## Bentuk Produk

**[Fakta]** Dien memilih tiga kemampuan di akun wallet pengguna, yaitu **portfolio**, **perangkaian jasa yang dibeli**, dan **eksekusi langsung setelah pengguna menyetujui tindakan dana**. Video menampilkan **lima listing**, dengan **dua penjual yang menawarkan jenis jasa sama lewat metode yang berbeda** dan tiga listing lain yang memakai Uniswap secara substantif.

**[Fakta]** Dien menetapkan bahwa video membuka dengan ruang lingkup marketplace, aktor, dan variasi jasa. Satu kasus kemudian diperagakan secara mendalam. Setelah kasus itu selesai, video harus menjelaskan peran ketiga partner di seluruh produk.

| Bagian | Cara pengguna dan agent memakainya |
|---|---|
| **Marketplace** | **[Inferensi]** Penjual mendaftarkan jasa dengan jenis dan skema hasil, versi metode, model, harga, jaringan serta aset yang didukung, dependensi, tenggat, dan identitas pembayaran. Penjual menerbitkan versi dalam namespace ENS miliknya. Agent dapat menemukan dan membandingkan penawaran dengan format hasil yang kompatibel. |
| **Portfolio wallet** | **[Inferensi]** Pengguna menghubungkan akun yang sudah dimiliki. Tampilkan saldo per jaringan, posisi LP Uniswap, eksposur, dana yang bisa digunakan, dan layanan yang relevan dengan posisi tersebut. Mandat, niat transaksi, dan input privat tetap di kanal privat. Data saldo, posisi onchain, dan transaksi publik mengikuti visibilitas jaringan. |
| **Perangkaian hasil** | **[Inferensi]** Hasil jasa yang lolos verifikasi masuk ke review bersama. Hasil stress test dapat menjadi input rencana keluar. Wallet menampilkan hubungan hasil dengan rekomendasi tindakan, dampak pada posisi, biaya, batas minimum hasil, dan masa berlaku. |
| **Eksekusi dan riwayat** | **[Inferensi]** Wallet menyusun transaksi dari hasil terstruktur melalui adapter yang diizinkan. Pengguna menyetujui rencana dan batas tindakan. Setelah itu agent mengirim tindakan yang masih memenuhi mandat. Tampilkan kuitansi jasa, pembayaran, serta transaksi DeFi sebagai bukti tersendiri. |

**[Inferensi]** Uniswap berfungsi secara horizontal di wallet. SDK, PositionManager, atau LP API membaca dan menyiapkan perubahan posisi. Trading API atau router yang didukung menyediakan quote serta transaksi swap. Wallet memvalidasi tindakan secara independen dari penjual. Batching dan delegasi seperti Calibur bisa dievaluasi sesudah alur dengan tanda tangan pengguna berjalan. Konversi token sebelum checkout merupakan perluasan bila aset, jaringan dan rail pembayaran kompatibel. Jalur demo memakai saldo yang tersedia masing-masing di Hedera dan jaringan Uniswap, dengan kuitansi terpisah. [LP API](https://developers.uniswap.org/docs/liquidity/liquidity-provisioning-api/integration-guide) · [Trading API](https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide) · [Calibur](https://developers.uniswap.org/docs/protocols/smart-wallet/overview)

## Antarmuka Mandat Agent

**[Fakta]** Dien meminta alur yang bisa dimulai oleh pengguna yang belum akrab dengan DeFi. Wallet membaca portfolio, menawarkan pilihan hasil akhir berdasarkan aset atau posisi yang ditemukan, dan meminta preferensi melalui pertanyaan lanjutan. Tujuan juga bisa ditulis dalam bahasa biasa. [Riset UI pembanding](reference.md#riset-antarmuka-tujuan-dan-batas-agent)

### Alur Terpandu dari Portfolio

| Langkah | Pengalaman pengguna |
|---|---|
| **1. Lihat apa yang ditemukan** | **[Inferensi]** Setelah wallet terhubung, baca saldo, posisi LP, dan posisi pinjaman yang didukung. Tampilkan nilainya dan sumber dari setiap posisi. Jika satu aset ada di saldo langsung dan di dalam LP, perlihatkan kedua komponen serta totalnya. Jika posisi atau biaya perolehan belum diketahui, jelaskan data yang tersedia sebelum menawarkan target terkait. |
| **2. Pilih hasil akhir** | **[Inferensi]** Perlihatkan pilihan dengan bahasa sederhana yang sesuai portfolio. Contohnya **Batasi risiko pada aset A**, **Atur ulang posisi penyedia likuiditas**, atau **Siapkan aset untuk melunasi pinjaman**. Setiap pilihan menyebut aset atau posisi terkait. Tampilkan penjelasan istilah teknis saat diminta agar pengguna bisa mulai tanpa memahami LP, slippage, atau health factor. |
| **3. Jawab pertanyaan lanjutan** | **[Inferensi]** Jika pengguna memilih target penurunan, tanyakan **apa yang diukur**, **dibandingkan dengan kapan**, dan **apa yang boleh agent lakukan ketika ambang didekati atau terlewati**. Sajikan pilihan dengan dampaknya, misalnya **Beri tahu saya** atau **Siapkan rencana pengurangan untuk saya setujui**. Tanyakan satu hal per layar hanya ketika pilihan tersebut mengubah mandat. |
| **4. Periksa draf mandat** | **[Inferensi]** Ulangi pilihan pengguna menjadi kalimat sederhana yang menunjukkan posisi, target atau pemicu, masa berlaku, tindakan yang diperbolehkan, batas dana, dan anggaran jasa yang terpisah. Sediakan pengeditan untuk setiap angka dan pilihan. Informasi yang belum jelas tetap ditandai untuk dikonfirmasi. |

**[Inferensi]** Contoh dialog pemula. Pengguna memilih **“Batasi risiko pada aset A”**, lalu **“Bertindak jika nilainya turun 5%”**. Agent bertanya **“Mau mengukur nilai aset A di wallet saja, atau termasuk bagian aset A di posisi Uniswap?”** Setelah itu, agent mengonfirmasi acuan **nilai saat mandat dimulai** dan menanyakan **“Saat ambang tercapai, mau diberi tahu saja atau minta agent menyiapkan rencana pengurangan?”** Penurunan 5% dalam contoh ini adalah **pemicu evaluasi**. Harga dapat bergerak melewati ambang sebelum ada quote atau persetujuan untuk bertindak. Simpan pemicu penurunan nilai dan batas jumlah unit token sebagai field yang berbeda. Jika data biaya perolehan belum tersedia, pengguna dapat memilih acuan mulai sesi. Angka 5% ini ilustrasi.

| Bagian layar | Yang dikonfirmasi pengguna |
|---|---|
| **Tujuan dan posisi** | **[Inferensi]** Aset atau posisi yang dikelola, metrik hasil, nilai target beserta satuannya, waktu berlaku, dan skenario stres yang relevan. Tampilkan nilai saat ini dan estimasi terhadap target di samping field. Untuk pembatasan stablecoin, gunakan jumlah unit token jika mandatnya dinyatakan dalam unit. |
| **Batas tindakan dana** | **[Inferensi]** Maksimum aset yang boleh dijual, slippage, dan akun, jaringan, aset serta aksi yang diizinkan. Tampilkan izin secara ringkas. Simpan alamat kontrak, toleransi perubahan ukuran, dan usia quote di pengaturan lanjutan, lalu ringkas batas efektif sebelum konfirmasi. Prioritas seperti minimalkan biaya dipakai untuk memilih di antara rencana yang sudah patuh. |
| **Anggaran membeli keahlian** | **[Inferensi]** Batas per jasa dan batas sesi dengan satuan yang konsisten. Tampilkan batas, jumlah yang dicadangkan, yang sudah dibayar, dan sisa. Pengguna bisa menetapkan nol untuk mematikan pembelian. Anggaran jasa tidak menambah batas dana yang bisa ditransaksikan. |
| **Review dan konfirmasi** | **[Inferensi]** Tampilkan mandat sebagai kalimat dan nilai yang bisa diperiksa sebelum pengguna mengaktifkannya. Jika nilai wajib hilang, bertentangan, atau satuannya ambigu, berikan preview yang menandai field tersebut. Pengguna dapat mengedit mandat dan mengakhiri sesi. Mandat baru menonaktifkan rencana serta persetujuan lama yang belum dieksekusi. |

**[Inferensi]** Gunakan dua tindakan terpisah. **Konfirmasi mandat** mengizinkan agent bekerja dalam cakupan yang ditampilkan, termasuk membeli jasa sesuai anggaran yang telah dikonfirmasi. **Setujui transaksi** muncul setelah ada rencana dana dan revalidasi quote. Tampilkan aset masuk dan keluar, jaringan, minimum hasil, estimasi biaya jaringan, fee jasa yang sudah terjadi, dan estimasi perubahan risiko. Jika hasil simulasi tersedia, labeli sebagai estimasi dan tampilkan masa berlaku quote. Perubahan material meminta persetujuan baru.

**[Inferensi]** Contoh ringkasan untuk demo. “Batasi eksposur stablecoin di saldo Hedera dan posisi LP Uniswap hingga 90 unit selama sesi ini. Jual paling banyak 15 unit. Slippage maksimal 0,5%. Agent boleh membeli jasa sampai 0,10 USDC per call dan 0,20 USDC per sesi. Tindakan atas dana menunggu persetujuan.” Semua angka ilustratif. Pengguna harus bisa memeriksa dan mengubah nilai serta satuannya sebelum mengonfirmasi.

**[Inferensi]** Uji UI dengan pengguna yang belum akrab dengan DeFi. Minta mereka memilih tujuan dari hasil pembacaan portfolio, menjelaskan dengan kata sendiri arti pemicu dan acuannya, lalu memilih antara notifikasi dan rencana tindakan. Setelah itu, minta mereka mengubah anggaran jasa sambil mempertahankan izin swap dan membedakan konfirmasi mandat dari persetujuan transaksi. Catat salah tafsir dan apakah pengguna mampu memperbaiki batasnya sebelum bertindak.

## Identitas Jasa, Privasi, dan Pembayaran

### ENSv2 di dalam Keputusan Pembelian

**[Inferensi]** Namespace seller memberi identitas jasa yang bisa di-resolve agent pembeli melalui resolver standar. Pakai subname atau nama versi agar harga, endpoint, alamat penerima, skema output, dan rujukan bukti bisa diikat ke penawaran tertentu. Record cukup untuk membawa agent ke manifest yang relevan. Ia dapat di-resolve dari luar antarmuka Teraan, sehingga profil layak dipakai oleh pembeli lain.

**[Inferensi]** Pisahkan hak tulis listing milik penjual dari hak penerbitan proof atau status oleh verifier. Ikuti cakupan izin Permissioned Resolver dan gunakan resolver terpisah saat perlu untuk membatasi hak penulisan. Pembeli memeriksa tanda tangan verifier serta status versi saat discovery dan sebelum settlement. Uji seller biasa mencoba mengubah record bukti, lalu uji verifier mencabut versi dan pembelian berhenti. Tunjukkan kedua penjual dengan identitas berbeda. [Permissioned Resolver](https://docs.ens.domains/ensv2/permissioned-resolver/) · [ENSIP-26](https://docs.ens.domains/ensip/26/)

### Eksekusi Privat dan Bukti per Panggilan

1. **[Inferensi]** Penjual menyegel metode. Pembeli mengenkripsi input untuk kunci sesi yang diikat ke attestation harness. Output dikirim kembali dalam kanal privat yang ditujukan kepada pembeli.
2. **[Inferensi]** Harness membuka metode dan input di lingkungan komputasi terlindung perangkat keras. Sandbox memberi metode fungsi host yang dibutuhkan saja, dengan batas penggunaan sumber daya. Dependensi eksternal diizinkan secara eksplisit dan dipanggil harness sesuai manifest. Periksa jalur data sebelum memasukkan dependensi ke klaim privasi.
3. **[Inferensi]** Attestation dan harness yang terukur mengikat sesi, build, hash dan versi metode, serta hasil. Jika metode memakai AI, periksa kuitansi penyedia model yang autentik untuk identitas model aktual, serta ikatan request dan response. Jika bukti model aktual belum tersedia, tampilkan batas klaim yang bisa didukung.
4. **[Inferensi]** Bukti menunjukkan metode dan model yang dipakai. Nilai analisis diuji melalui perbandingan keputusan dan hasil. Model atau metode yang berubah harus menghasilkan penolakan sebelum biaya jasa ditarik.

**[Fakta]** Keputusan Dien, 6 Desember 2026. ENSv2 hanya memakai **Sepolia**, tanpa mainnet. Lapisan TEE dibangun sebagai **mock** karena belum ditemukan TEE yang bisa dipakai gratis selama hackathon. Mock meniru format attestation, pemuatan metode tersegel, sandbox, dan kuitansi model dari TEE sungguhan semirip mungkin. README, UI, dan video wajib menyatakan bahwa jaminan perangkat keras belum berlaku. Stack aplikasi adalah Next.js dan TypeScript, dengan Gemini sebagai LLM yang modelnya bisa diganti.

### x402 Hedera dan Kuitansi

**[Inferensi]** Pisahkan otorisasi biaya jasa dari persetujuan tindakan DeFi. x402 mengatur pembayaran, sementara gerbang attestation ditegakkan oleh kode dan signer Teraan yang diverifikasi. Cadangkan anggaran panggilan sebelum otorisasi x402. Ikat permintaan, versi aktif, nominal, penerima, masa berlaku, dan digest hasil ke bukti yang diverifikasi sebelum settlement. Gunakan jalur penandatanganan yang benar-benar bisa menahan transfer sebelum bukti lolos. Untuk skema `exact` berbasis `cryptoTransfer`, rancangan awal menempatkan penanda tangan fee payer di bawah kendali harness TEE. Uji jalur ini dan cegah jalur settlement alternatif. Jika transaksi belum pasti, tahan reservasi dan rekonsiliasi lewat identitas permintaan serta status transaksi sebelum retry. [x402 Hedera](https://docs.hedera.com/solutions/ai/x402/how-it-works) · [Referensi teknis](reference.md#library-dan-starter-kit)

**[Inferensi]** HCS mencatat ID keputusan, verdict yang disanitasi, digest, dan tautan transaksi yang tersedia untuk pembayaran serta swap. Tampilkan kuitansi di dasbor dan HashScan. Simpan metode, input, serta mandat lengkap di kanal privat. Showcase jalur gagal harus membuktikan bahwa transfer biaya jasa belum terjadi.

**[Fakta]** Assay di ETHGlobal Lisbon 2026 memeriksa klaim publik setelah respons lewat *challenge*, *bond*, dan *slash*. Turnstile menunjukkan penawaran analisis melalui ENSv2 dan pembayaran per panggilan. **[Inferensi]** Dalam demo Teraan, fokus pada bukti perangkat keras atas metode dan model privat **sebelum** fee berpindah, lalu perlihatkan bagaimana hasil yang sah memengaruhi keputusan DeFi. Sebutkan Assay secara terbuka sebagai karya terkait. [Assay](https://ethglobal.com/showcase/assay-26egq) · [Turnstile](https://ethglobal.com/showcase/turnstile-ovks1)

## Tiga Track Partner

**[Fakta]** Dien memilih **Hedera Smartest DeFi Agent**, **ENS Best Integration of AI Agents with ENSv2**, dan **Uniswap Foundation Build with Uniswap**. [Halaman hadiah](https://ethglobal.com/events/agenticmarkets/prizes)

| Track | Ketentuan sponsor | Peran Teraan yang harus terbukti |
|---|---|---|
| **Hedera Smartest DeFi Agent** | **[Fakta]** Agent AI memutuskan dan mengeksekusi minimal satu aksi DeFi di Hedera testnet atau mainnet. Sponsor menilai kecerdasan dan kegunaan. Data live, guardrail, audit HCS, koordinasi agent, x402, dan identitas onchain merupakan poin tambahan. Repo publik dan README menjelaskan setup, arsitektur, serta proses keputusan. | **[Inferensi]** Bandingkan keputusan mandiri, pembelian tetap, dan pilihan adaptif. Jalankan satu swap SaucerSwap testnet yang ukurannya ditentukan agent dan masih memenuhi persetujuan pengguna. Tampilkan alasan, receipt, HCS, dan fee jasa terpisah. |
| **ENS Best Integration of AI Agents with ENSv2** | **[Fakta]** Nama yang terdaftar bisa di-resolve di Sepolia atau mainnet. ENSv2 memperbaiki identitas atau discovery secara nyata. Live demo memakai resolusi aktual. Mainnet memberi bonus. | **[Inferensi]** Sepolia menjadi target demo. Identitas versi aktif menentukan penawaran yang boleh dipanggil dan dibayar. Coba ubah endpoint melalui pihak berizin dan cabut versi agar agent mengubah keputusannya. |
| **Uniswap Foundation Build with Uniswap** | **[Fakta]** Integrasi stack Uniswap yang berfungsi, repo publik open source, lokasi integrasi di README, serta `FEEDBACK.md` dan form sponsor. | **[Inferensi]** Posisi LP aktual dan quote memengaruhi rencana wallet. Tunjukkan satu tindakan Uniswap yang berasal dari review hasil jasa serta bagaimana hasil terkonfirmasi mengubah kebutuhan transaksi Hedera. |

**[Inferensi]** Hubungkan tiga partner dalam satu alur. ENS mengikat versi dan penjual. Uniswap menyediakan posisi dan tindakan wallet yang memengaruhi keputusan portfolio. Hedera menyelesaikan pembayaran jasa dan mengeksekusi tindakan lokal yang diputuskan agent. Perilaku tiap integrasi harus bisa diperiksa di demo. Pemilihan partner adalah keputusan proyek. Status kelayakan aktual bergantung pada bukti yang berhasil dijalankan.

### Peran Partner di Seluruh Produk

**[Inferensi]** Gunakan peta ini untuk penutup video, sesudah contoh DeFi dan evaluasi. Tunjukkan fungsi untuk beberapa jasa dan aktor, sambil menandai bukti yang sudah diperagakan dan alur yang masih berupa rancangan.

| Partner | Peran yang dipakai lintas jasa dan aktor |
|---|---|
| **Uniswap** | Pada **portfolio**, baca state pool dan posisi LP. Pada **stress test**, gunakan komposisi posisi serta rentang aktif sebagai input analisis eksposur. Pada **rencana keluar**, bandingkan quote lintas ukuran dan siapkan swap yang disetujui. Pada **pemilihan rentang LP**, gunakan data pool dan siapkan perubahan atau posisi baru. Pada **pelunasan utang**, kutip dan siapkan swap untuk memperoleh aset pelunasan. Pelunasan memakai adapter lending yang kompatibel. |
| **ENSv2** | **Penjual** memiliki namespace, memublikasikan endpoint dan lingkup jasa, serta dapat menerbitkan versi baru. **Verifier** menulis status atau komitmen bukti dengan wewenang terpisah dan bisa mencabut status versi. **Agent pembeli** menemukan dan membandingkan jasa, mencocokkan versi serta penerima, dan menolak versi yang dicabut. Resolver bisa dipakai antarmuka lain dengan data yang sama. |
| **Hedera** | **Agent pembeli** mengotorisasi fee per panggilan untuk jasa yang menawarkan pembayaran Hedera, baik analisis risiko, rencana swap, maupun jasa lain di katalog. **Penjual** menerima fee via x402 setelah gerbang bukti lolos. **Pengguna dan reviewer** dapat menelusuri status keputusan, pembayaran, dan aksi publik melalui HCS/HashScan. **Agent** membaca kondisi dan mengeksekusi aksi DeFi melalui adapter Hedera untuk rencana yang memang memerlukan tindakan di Hedera. |

## Rancangan Agent Hedera

**[Inferensi]** Kasus utama membatasi eksposur ke stablecoin yang sama pada saldo Hedera dan posisi LP Uniswap. Tetapkan representasi token dan unit nominal per jaringan. Hitung saldo wallet dan bagian stablecoin yang bisa ditarik dari LP. Penarikan LP saja memindahkan aset ke wallet. Eksposur baru turun setelah unit stablecoin itu dikonversi ke aset yang diizinkan dan transaksinya terkonfirmasi.

**[Fakta]** Dien menyetujui prinsip keputusan berikut. Jika informasi tersedia atau dapat disimpulkan dengan cukup andal dari data publik dan mandat dapat dipenuhi, agent memakai keputusan sendiri. Ketidakpastian hanya memicu pembelian jika jawabannya dapat mengubah tindakan secara berarti dan manfaat potensialnya sepadan dengan biaya.

### Katalog yang Diperlihatkan

| Jasa | Hasil untuk wallet |
|---|---|
| **Stress test stablecoin dari penjual A** | **[Inferensi]** Eksposur terkini dan eksposur berdasarkan beberapa skenario harga tetap, dihitung dari saldo Hedera serta komposisi dan rentang posisi Uniswap. |
| **Stress test stablecoin dari penjual B** | **[Inferensi]** Format hasil yang sama dengan metode berbeda, misalnya replay historis dan beberapa lintasan perubahan harga. Keduanya harus memiliki identitas penjual dan versi metode terpisah. |
| **Rencana keluar dari aset** | **[Inferensi]** Ukuran, urutan, minimum hasil, dan estimasi biaya tindakan berdasarkan quote beberapa ukuran di SaucerSwap dan Uniswap. |
| **Pemilihan rentang LP** | **[Inferensi]** Perbandingan kandidat rentang berdasarkan state pool Uniswap, dengan parameter posisi yang dapat diperiksa wallet. |
| **Pelunasan utang dengan aset lain** | **[Inferensi]** Rencana swap Uniswap untuk memperoleh token pelunasan dan parameter `repay` untuk adapter lending yang didukung. |

**[Inferensi]** Alur utama menggunakan paling banyak satu stress test dan satu rencana keluar. Dua jasa terakhir punya jalur review sendiri. Video menunjukkan lima listing dan membedakan layanan yang baru diperlihatkan dari layanan dengan hasil atau transaksi yang bisa diperiksa.

### Data Masuk dan Hasil yang Dipakai

| Data | Yang wajib disimpan atau dipertukarkan |
|---|---|
| **Mandat privat** | **[Inferensi]** Akun dan jaringan, representasi stablecoin yang disetujui per jaringan, batas eksposur dan horizon, skenario stres, toleransi perubahan ukuran, batas harga jasa per call dan per sesi, aset dan kontrak yang diizinkan, jumlah maksimum yang dijual, slippage maksimum, dan batas waktu quote. Gunakan unit dasar token dan mata uang evaluasi yang ditetapkan sebelum sesi. Mandat yang belum lengkap hanya menghasilkan preview. |
| **Snapshot publik** | **[Inferensi]** ID sesi dan snapshot, jaringan, waktu dan referensi blok, saldo dan komposisi posisi LP, quote per ukuran, akun pemilik posisi, dan minimum hasil yang dapat diterima. Kaitkan quote ke akun, token, jaringan, ukuran, dan masa berlaku. |
| **Penawaran ENSv2** | **[Inferensi]** Nama dan versi yang dapat di-resolve, status bukti, endpoint, skema input dan output, cakupan pasar dan skenario, harga, aset pembayaran, penerima, serta waktu respons. |
| **Hasil jasa** | **[Inferensi]** ID permintaan, snapshot, versi jasa, metode dan model, digest hasil, waktu berlaku, serta output terstruktur. Untuk stress test, isi eksposur per jaringan dan per skenario. Untuk rencana keluar, isi langkah per jaringan, token, kuantitas, minimum output, dan biaya. Kirim hanya input yang diperlukan untuk tugas tersebut, melalui kanal privat. |
| **Keputusan wallet** | **[Inferensi]** Rencana sebelum membeli, kebutuhan informasi dan opsi yang dipertimbangkan, alasan pemilihan jasa, hasil yang dipakai, rencana sesudah membeli, status persetujuan, dan kuitansi. Jejak HCS hanya memuat ID, digest, kode alasan yang sudah disanitasi, dan rujukan transaksi publik. |

### Aturan Keputusan Agent

**[Inferensi]** Model AI mengusulkan kebutuhan informasi, calon rencana, dan alasannya. Kode wallet menghitung ulang hasil yang dapat diperiksa dan menegakkan mandat. Bukti asal-usul mengonfirmasi eksekusi metode dan model yang dijanjikan. Kualitas analisis dinilai melalui verifikasi kondisi pasar dan evaluasi pembanding.

**[Inferensi]** Gunakan [Parameter Keputusan Pembelian Jasa](#parameter-keputusan-pembelian-jasa) untuk menetapkan ambang, memilih jasa dan penjual, serta mencatat alasan keputusannya. Gunakan [panduan adegan](#kapan-agent-perlu-membeli-jawaban) untuk menampilkannya di video.

1. **Hitung rencana awal dari data publik.** Baca snapshot dan hitung eksposur saat ini serta eksposur di setiap skenario stres sederhana dari mandat. Gunakan ukuran transaksi yang benar-benar punya quote. Bentuk kandidat **tahan, jual di Hedera, jual di Uniswap, dan bagi aksi**. Untuk rencana yang memakai dua jaringan, perhitungkan langkah terpisah dengan dana yang tersedia di masing-masing jaringan. Perbarui data yang kedaluwarsa sebelum menilai opsi.
2. **Periksa apakah jasa bisa mengubah keputusan.** Lewati pembelian jika skenario publik yang relevan menghasilkan pilihan yang sama dan ukuran per jaringan berbeda kurang dari atau sama dengan toleransi mandat. Minta **stress test** jika ketidakpastian komposisi LP bisa mengubah keputusan antara tahan dan bertindak, pilihan jaringan, atau ukuran aksi melebihi toleransi. Jika perbedaan bisa diselesaikan dengan mengambil snapshot atau quote publik yang lebih baru, lakukan itu terlebih dahulu.
3. **Pilih satu penjual yang memenuhi kebutuhan.** Filter versi aktif dan status bukti di ENSv2, pasar dan skenario yang dibutuhkan, kompatibilitas skema, tenggat, dan batas belanja. Pilih yang termurah di antara penawaran yang lulus. Jika harganya sama, pilih waktu respons yang lebih cepat, lalu urutkan nama versi ENS. Penawaran yang lebih mahal dapat dipilih jika penawaran yang lebih murah gagal memenuhi salah satu syarat. Jika tidak ada penawaran yang memenuhi mandat dan ketidakpastian masih material, eskalasi untuk review.
4. **Bayar hanya setelah bukti cocok.** Reservasi biaya sebelum mengirim otorisasi x402. Ikat permintaan, versi ENS, snapshot, metode, model, digest hasil, harga, dan penerima. Harness memeriksa bukti eksekusi dan status versi sebelum settlement. Jika bukti gagal atau versi dicabut, hasil tidak dipakai dan fee tidak ditarik. Jika status pembayaran masih belum pasti, reservasi tetap tertahan sampai statusnya diketahui. Gunakan ID permintaan yang sama saat memeriksa ulang agar satu pekerjaan tidak ditagih dua kali.
5. **Rangkai hanya jika ada kebutuhan kedua.** Masukkan stress test yang valid ke perhitungan wallet. Beli **rencana keluar** jika pilihan masih bergantung pada ketidakpastian urutan tindakan atau likuiditas per ukuran yang belum terjawab oleh quote dan hitungan publik. Masukkan hasil stress test yang relevan sebagai input tugas kedua. Maksimum dua pembelian berbayar per keputusan, satu per jenis jasa. Jika hasil kedua tetap belum membuat rencana layak, eskalasi.
6. **Pilih rencana dan minta persetujuan.** Singkirkan kandidat yang melampaui batas eksposur pada skenario wajib atau gagal pada pemeriksaan token, jaringan, kontrak, ketersediaan dana, ukuran, slippage, atau tenggat. Di antara kandidat yang lolos, pilih biaya total terendah. Jika biaya sama, pilih jumlah penjualan yang lebih kecil, lalu jumlah transaksi yang lebih sedikit. Gunakan harga jasa yang sudah dibayar saat melaporkan biaya keseluruhan sesi, tanpa membebankannya sekali lagi pada kandidat sesudah pembelian. Jika tidak ada kandidat yang lolos, tampilkan alasan dan eskalasi. Pengguna menyetujui batas rencana dan tindakan yang dibolehkan sebelum agent mengirim transaksi.
7. **Laksanakan secara bertahap dan catat hasil.** Jika rencana mencakup Uniswap dan Hedera, selesaikan dan konfirmasi aksi Uniswap terlebih dahulu. Ambil snapshot serta quote baru. Hitung ulang kebutuhan Hedera dari saldo dan posisi aktual. Jika kebutuhan Hedera nol, lewati swap. Jika perubahan melampaui persetujuan atau quote gagal memenuhi batas, hentikan langkah tersisa dan tampilkan posisi aktual. Jika rencana masih sesuai, wallet menyusun transaksi SaucerSwap melalui adapter yang diizinkan, lalu agent mengirimnya dan mencatat receipt serta rujukan HashScan. Bila satu langkah gagal atau masih berstatus belum pasti, cek receipt sebelum retry dan simpan hasil langkah yang sudah terjadi. Gunakan otorisasi terpisah untuk fee dan aksi DeFi.

**[Fakta]** Aturan Hedera meminta agent AI memutuskan dan mengeksekusi aksi DeFi di jaringannya. Dokumentasi plugin Hedera Agent Kit mencantumkan konfigurasi SaucerSwap testnet. [Smartest DeFi Agent](https://ethglobal.com/events/agenticmarkets/prizes#hedera) · [Plugin SaucerSwap](https://github.com/hedera-dev/hak-saucerswap-plugin)

### Parameter Keputusan Pembelian Jasa

**[Inferensi]** Gunakan data publik untuk membangun rencana awal berupa **tahan, aksi di Hedera, aksi di Uniswap, bagi aksi, atau eskalasi**. Tetapkan parameter sebelum sesi dan bekukan nilainya sebelum replay skenario uji. Angka contoh di bawah hanya untuk menjelaskan aturan.

| Parameter | Yang diperiksa agent |
|---|---|
| **Risiko yang harus dipenuhi** | Batas eksposur dalam unit nominal, horizon keputusan, dan skenario stres wajib dari mandat. Hasil jasa memperjelas estimasi pada skenario itu. Skenario wajib tetap diperiksa sebelum eksekusi. |
| **Perubahan keputusan yang layak diteliti** | Perubahan antara tahan, bertindak, atau eskalasi, perubahan jaringan, atau perubahan jumlah per jaringan **lebih dari** toleransi mandat. Contoh toleransi **3 unit** membuat selisih **4 unit** relevan. Selisih tepat **3 unit** masih dalam toleransi. |
| **Biaya yang layak dibayar** | Batas fee per jasa, sisa anggaran sesi, dan batas biaya rencana. Untuk kasus penghematan biaya, perkiraan penghematan yang didukung quote pada ukuran relevan harus **lebih besar dari** fee jasa dan biaya tambahan yang bisa diestimasi. Untuk kasus risiko, tetap gunakan batas fee dalam mandat dan jelaskan skenario pelanggaran yang mungkin dihindari. |
| **Kesegaran dan tenggat** | Batas umur snapshot dan quote, tenggat keputusan, dan estimasi waktu respons jasa. Hanya pertimbangkan penawaran jika masih ada waktu untuk menjalankan jasa, memeriksa bukti, memperbarui quote, dan meminta persetujuan. |

1. **Kapan membeli.** Segarkan sumber publik lebih dulu. Tunjukkan minimal dua kondisi yang didukung data yang tersedia saat itu dan menghasilkan rencana berbeda di luar toleransi. Beli hanya jika ada pertanyaan spesifik yang bisa dijawab jasa dan jawabannya bisa memperbaiki kepatuhan batas risiko, mengurangi penjualan berlebih, atau menurunkan biaya total. Jika satu rencana publik sudah memenuhi mandat dengan hasil setara pada seluruh kondisi yang relevan, pilih rencana itu dengan fee jasa nol. Jika rekomendasi publik melampaui batas risiko dan jasa tidak dapat membantu dalam tenggat, tawarkan rencana konservatif yang masih memenuhi mandat atau eskalasi.
2. **Jasa apa yang dibeli.** Pilih **stress test** jika yang belum diketahui adalah berapa besar eksposur dan berapa unit perlu dikurangi. Pilih **rencana keluar** jika target pengurangan sudah jelas, tetapi quote, kedalaman, atau urutan transaksi masih bisa mengubah pembagian aksi di Hedera dan Uniswap. Jika dua pertanyaan muncul bersamaan, selesaikan pertanyaan eksposur dahulu. Ulangi tes sebelum membeli jasa kedua. Maksimum satu pembelian per jenis dan dua per keputusan.
3. **Dari siapa membeli.** Resolve versi aktif lewat ENSv2. Saring cakupan aset, jaringan, pool, horizon, dan skenario. Cek apakah skema hasil menjawab pertanyaan, penerima dan versi terverifikasi, serta harga dan estimasi waktu respons memenuhi mandat. Pilih **termurah di antara yang lulus**, lalu gunakan waktu respons dan nama versi ENS untuk memecah seri. Contoh, jika penjual A hanya mencakup snapshot tetap sedangkan pertanyaannya bergantung pada lintasan harga, pilih penjual B yang mencakup lintasan itu jika harganya masih dalam mandat. Periksa kecocokan metode dan model pada hasil sebelum settlement.
4. **Apa yang membuktikan pembeliannya berguna.** Catat keputusan awal, dua kondisi yang membedakan pilihan, pertanyaan yang dibeli, alasan menolak penawaran lain, hasil terverifikasi yang dipakai, perubahan tindakan Hedera, dan fee. Setelah hasil diterima, evaluasi ulang rencana dari data pasar yang masih berlaku. Jika hasilnya tidak menambah informasi yang bisa dipakai, catat biaya dan hasil tersebut dengan statusnya. Manfaat pembelian ditentukan dari replay yang disisihkan dan dilaporkan bersama biaya aktual. [Pengujian sebelum merekam](#pengujian-wajib-sebelum-merekam-hasil)

#### Cara Mengetahui Sebelum Membayar

**[Inferensi]** Uji satu pertanyaan dengan menghitung rencana untuk dua kemungkinan jawabannya. Batas eksposur, skenario stres wajib, aset yang diizinkan, dan tenggat tetap sama pada kedua perhitungan.

1. **Tentukan satu angka yang belum diketahui.** Contohnya jumlah stablecoin yang bisa dikonversi melalui Uniswap sebelum tenggat tanpa melampaui slippage. Kutip rute yang benar-benar tersedia pada beberapa ukuran. Untuk membuat rentang, gunakan state pool, perubahan likuiditas dan quote untuk ukuran sebanding, dan waktu yang dibutuhkan untuk langkah LP serta swap. Untuk stress test, gunakan komposisi posisi LP dan perubahan harga pada lintasan di dalam mandat. Simpan waktu dan sumber kedua batas. Jika rentang hanya berasal dari tebakan atau quote lama, segarkan data atau eskalasi.
2. **Hitung rencana untuk setiap kemungkinan yang didukung data.** Ubah angka yang belum diketahui, lalu terapkan aturan wallet yang sama pada kandidat tahan, satu jaringan, dan dua jaringan. Untuk rute yang sensitif terhadap ukuran, sertakan titik transisi seperti ukuran saat slippage mulai melewati ambang dan saat biaya dua jaringan mulai mengalahkan satu jaringan. Untuk setiap rencana, catat jumlah per jaringan, sisa eksposur, biaya, dan apakah rencana lolos. Simpan rencana publik terbaik yang aman di seluruh kondisi sebagai pembanding.
3. **Temukan titik yang membuat pilihan berubah.** Bandingkan aksi, jaringan, dan ukuran antar-rencana yang lolos. Perbedaan jumlah harus **lebih besar dari toleransi**. Pilih hanya jasa yang bisa menjawab di sisi mana dari titik perubahan tersebut kondisi berada, dengan rincian dan bukti yang bisa diperiksa wallet sebelum tenggat. Jika hasil yang mungkin semuanya memberi keputusan yang sama, rencana publik sudah setara, atau pembaruan quote publik menjawab pertanyaannya, lewati pembelian.
4. **Periksa alasan ekonomi atau risiko.** Untuk penghematan, bandingkan manfaat yang mungkin diperoleh dengan rencana publik yang aman. Jika bahkan penghematan terbesar yang didukung data tidak melampaui fee dan biaya tambahan, lewati pembelian. Penghematan yang mungkin lebih besar membuat jasa layak dipertimbangkan, sedangkan manfaat aktual baru diketahui setelah hasil dipakai dan diuji. Untuk risiko, tulis pelanggaran konkret yang mungkin dihindari serta aksi yang bisa berubah dalam mandat. Jika jasa tiba dengan hasil yang masih mencakup kedua sisi titik perubahan, pakai rencana aman atau eskalasi.

**[Inferensi] Contoh ilustratif.** Mandat membutuhkan pengurangan **12 unit**, dengan toleransi perubahan ukuran Hedera **3 unit**. Quote dan kondisi pool menyisakan pertanyaan apakah Uniswap masih bisa mengurangi **8 unit** setelah langkah LP, atau hanya **2 unit** pada horizon tindakan. Uji kelayakan berikut memakai fee dalam satu mata uang:

| Kemungkinan jawaban | Rencana yang dipilih wallet dalam contoh | Biaya eksekusi ilustratif |
|---|---|---|
| Uniswap bisa mengurangi **8 unit** dalam batas slippage | **8 Uniswap + 4 Hedera** | **$0,60** |
| Uniswap hanya bisa mengurangi **2 unit** dan biaya pemecahan transaksi lebih tinggi | **12 Hedera**, alih-alih **2 Uniswap + 10 Hedera** | **$0,90** untuk Hedera saja |

**[Inferensi]** Ukuran Hedera berubah **8 unit**. Jika tidak membeli jawaban, rencana publik yang aman adalah **12 Hedera**. Potensi penghematan rute gabungan adalah **$0,30 sebelum fee jasa**. Jasa seharga **$0,10** bisa dipertimbangkan bila ia dapat menilai kapasitas pada horizon dan ukuran itu, serta quote gratis belum bisa menyelesaikan pertanyaan. Jika kedua cabang tetap memilih **12 Hedera**, atau fee dan biaya tambahan mencapai **$0,30**, lewati pembelian untuk tujuan penghematan. Setelah jawaban datang, wallet tetap memperbarui quote dan memakai hasil aksi Uniswap yang sudah dikonfirmasi untuk menghitung swap Hedera.

## Evaluasi dan Video Demo

### Definisi Metrik dan Uji Penerimaan

**[Inferensi] Protokol evaluasi.** Pisahkan skenario pengembangan dan skenario uji sebelum metode atau kebijakan pembelian disetel. Bekukan mandat, data awal, titik keputusan, horizon, batas biaya dan aksi, jalur harga/likuiditas, serta versi evaluator. Jalankan **agent mandiri, agent dengan pembelian tetap, dan agent Teraan yang memilih jasa** pada skenario uji yang sama. Ketiganya mendapat saldo, posisi, quote, aturan stres sederhana, opsi pembagian aksi, dan kemampuan menghitung ulang yang sama. Pada setiap titik keputusan, ketiganya hanya menerima data yang saat itu sudah tersedia. Simpan input replay, log keputusan, hasil per skenario, dan ringkasan agregat agar angka video bisa diperiksa.

| Metrik | Cara menghitung |
|---|---|
| **Pelanggaran batas eksposur** | **[Inferensi]** Hitung satu pelanggaran per skenario jika eksposur melewati batas pada salah satu titik evaluasi yang telah dibekukan. Laporkan sebagai jumlah skenario yang melanggar dari jumlah skenario yang diuji. |
| **Aset terjual berlebih** | **[Inferensi]** Untuk tiap skenario, bandingkan jumlah unit nominal yang benar-benar dijual dengan jumlah minimum yang bisa mencapai target pada replay dengan kendala eksekusi yang sama. Ambil selisih positifnya. Jika target tidak layak bahkan dengan informasi retrospektif, laporkan skenario itu terpisah dan nyatakan metrik tersebut tidak berlaku pada skenario itu. |
| **Biaya total termasuk jasa** | **[Inferensi]** Jumlahkan fee jasa yang diselesaikan, biaya jaringan, fee DEX, dan selisih eksekusi dari harga acuan dalam mata uang evaluasi. Jika harga eksekusi sudah mencakup fee DEX, jangan hitung fee itu lagi. Pakai harga acuan dan waktu valuasi yang sama untuk ketiga mode. |

| Uji penerimaan | Hasil yang perlu diperiksa |
|---|---|
| Data publik cukup | **[Inferensi]** Rencana publik dipilih dan fee jasa nol. |
| Dua penjual menawarkan pekerjaan yang sama | **[Inferensi]** Versi aktif yang memenuhi kebutuhan dipilih berdasarkan cakupan, harga, dan tenggat. Versi yang dicabut tersaring. |
| Dua jasa benar-benar dirangkai | **[Inferensi]** Hasil stress test menjadi input rencana keluar. Log memuat ukuran atau pilihan Hedera sebelum dan sesudah masing-masing pembelian. Total pembelian paling banyak dua. |
| Quote berubah atau salah satu aksi gagal | **[Inferensi]** Ukuran Hedera dihitung ulang dari posisi aktual. Aksi berhenti jika mandat yang disetujui tidak lagi cukup. Retry memeriksa status transaksi sebelumnya. |
| Metode atau model berubah, atau pembayaran belum pasti | **[Inferensi]** Hasil yang gagal verifikasi tidak dipakai. Fee belum ditarik ketika bukti gagal. Status pembayaran yang belum pasti menahan reservasi sampai dapat direkonsiliasi. |
| Satu aksi Hedera berjalan | **[Inferensi]** Quote aktual untuk pasangan terpilih, keputusan agent, persetujuan pengguna, receipt swap testnet, dan rujukan HCS bisa diperiksa. Cek pasangan, likuiditas dan syarat saldo terlebih dahulu. |

### Kapan Agent Perlu Membeli Jawaban

**[Inferensi]** Agent menyimpan keputusan awal dan membuat daftar rencana dari data publik. Pilihannya mencakup **tahan**, **jual di Hedera**, **jual di Uniswap**, atau **bagi penjualan**. Untuk setiap skenario yang masih masuk akal berdasarkan data yang tersedia saat itu, hitung rencana yang lolos mandat. Bandingkan jenis tindakan, jaringan, dan jumlah unit per jaringan antar-skenario. Ketidakpastian disebut **material** jika perbedaannya bisa mengganti tindakan atau jaringan, atau menggeser jumlah per jaringan lebih dari toleransi yang telah disetujui pengguna.

| Kondisi yang bisa diperiksa | Keputusan pembelian | Pesan yang tampil di demo |
|---|---|---|
| **Rencana stabil.** Data masih berlaku, mandat lengkap, dan seluruh skenario wajib mengarah ke tindakan dan jaringan yang sama dengan selisih ukuran dalam toleransi. | **[Inferensi]** Gunakan rencana dari data publik dengan fee jasa nol. Hasilnya bisa berupa tahan atau transaksi yang menunggu persetujuan. | Tampilkan keputusan, rentang ukuran, dan alasan **Data publik cukup**. |
| **Komposisi LP belum cukup pasti.** Pada satu lintasan yang relevan eksposur tetap di bawah batas, sementara pada lintasan lain komposisi posisi LP berubah dan membuat rencana publik melampaui batas. Perubahan itu mengubah keputusan atau ukurannya secara material. | **[Inferensi]** Beli **stress test** apabila penawaran yang valid mencakup sumber ketidakpastian tersebut. Minta proyeksi eksposur per jaringan dengan horizon dan skenario yang cocok. | Tampilkan dua kandidat keputusan, asumsi yang membuatnya berbeda, dan satu pertanyaan yang dibeli jawabannya. |
| **Target pengurangan sudah diketahui, rute masih menentukan hasil.** Setelah mengambil quote baru, kandidat ukuran atau urutan transaksi masih berpotensi mengubah jaringan yang dipakai, kelayakan rencana, atau ukuran di atas toleransi. | **[Inferensi]** Beli **rencana keluar** hanya jika jasa bisa menguji urutan atau beberapa ukuran yang belum terjawab oleh perhitungan publik. Pakai hasil stress test yang valid sebagai input jika sebelumnya dibeli. | Tampilkan variabel yang dicari, seperti berapa unit bisa dikurangi di Uniswap sebelum menghitung bagian Hedera. |
| **Snapshot atau quote kedaluwarsa, mandat belum lengkap, atau data transaksi wajib tidak ada.** | **[Inferensi]** Segarkan data publik atau minta pengguna melengkapi mandat. Jika data yang dibutuhkan tetap tidak tersedia, eskalasi. Anggarkan jasa hanya untuk pertanyaan analitis yang bisa dijawab. | Tampilkan **Segarkan data** atau **Butuh persetujuan**, beserta penyebabnya. |
| **Ketidakpastian material tetapi penawaran tidak memenuhi syarat.** Versi dicabut, skema berbeda, biaya di atas batas, atau jawaban tidak akan tiba sebelum keputusan kedaluwarsa. | **[Inferensi]** Eskalasi. Jika ada aksi konservatif yang memenuhi semua skenario wajib, wallet boleh menawarkannya untuk direview. | Tampilkan alasan berhenti atau alasan memilih aksi konservatif. |

**[Inferensi] Bukti yang ditampilkan sebelum pembelian.** Tunjukkan satu pertanyaan, dua jawaban yang masih mungkin menurut data pasar, dan rencana wallet untuk masing-masing jawaban. Sebagai ilustrasi, jika target pengurangan **12 unit** dan Uniswap bisa mengurangi **8 unit** dengan biaya yang lebih rendah, bagian Hedera adalah **4 unit**. Jika Uniswap hanya mampu **2 unit** dan jalur gabungan lebih mahal, rencana bisa menjadi **12 unit di Hedera**. Jumlah yang dijual di Hedera berubah **8 unit**, melewati toleransi ilustratif **3 unit**. Tunjukkan biaya rencana aman, fee jasa, dan sumber rentang. Gunakan angka nyata di rekaman hanya setelah hasilnya bisa diverifikasi. [Cara mengetahui sebelum membayar](#cara-mengetahui-sebelum-membayar)

**[Inferensi] Syarat sebelum membelanjakan anggaran.** Catat **pertanyaan yang belum terjawab**, **dua keputusan yang mungkin berbeda**, **data publik yang sudah dicoba**, serta **harga dan tenggat**. Beli hanya jika penawaran menjawab pertanyaan itu, versi dan bukti lolos, biayanya masuk anggaran, hasil akan tiba tepat waktu, dan jawaban masih bisa dipakai. Maksimum satu stress test dan satu rencana keluar per keputusan. Gunakan aturan ini juga setelah jasa pertama selesai agar jasa kedua dibeli hanya jika kebutuhannya masih ada. [Aturan keputusan agent](#aturan-keputusan-agent)

**[Inferensi]** Perlihatkan parameter yang benar-benar memicu pembelian di kasus tersebut. Sebutkan perubahan keputusan yang diperkirakan, biaya atau risiko yang dipertaruhkan, serta alasan versi jasa yang dipilih memenuhi kebutuhan. [Parameter keputusan pembelian jasa](#parameter-keputusan-pembelian-jasa)

### Storyboard Demo

**[Fakta]** ETHGlobal mensyaratkan video **2–4 menit**, minimum **720p**, dan narasi manusia. Panduannya menyarankan latar pengantar singkat, membuang waktu tunggu dalam edit, menyampaikan dengan tempo yang jelas, dan membatasi slide ringkasan hingga empat butir. Percepatan rekaman untuk mengejar batas durasi dan AI voiceover dilarang. [Panduan resmi video](https://ethglobal.com/events/agenticmarkets/info/details)

**[Inferensi]** Target potongan final **3:50** dengan cadangan **10 detik**. Tampilkan produk sejak pembuka. Setelah cakupan jasa dan aktor jelas, pilih satu kasus dari mandat sampai evaluasi. Untuk cabang tanpa pembelian, gunakan snapshot yang dapat diputuskan secara mandiri. Untuk cabang pembelian, gunakan kasus sulit dari skenario uji yang sudah dibekukan. Beri label saat berpindah snapshot. Setelah menunjukkan proses uji dan hasil, akhiri dengan peran tiga partner di seluruh produk.

#### 1. Kenalkan Marketplace, Aktor, dan Katalog — 0:00–0:25

- **Narasi.** “Teraan berasal dari tanda tera. Ini marketplace tempat agent AI membeli keahlian dengan bukti perangkat keras dan privasi dua sisi. Penjual menawarkan metode, verifier menerbitkan status bukti, dan agent bekerja untuk pengguna wallet. Katalog DeFi mencakup stress test, rencana keluar, rentang LP, dan pelunasan utang.”
- **Di layar.** Buka katalog lima listing. Kelompokkan dua penjual stress test di bawah jenis jasa yang sama agar kompetisinya langsung terlihat. Perlihatkan satu fungsi untuk setiap aktor dengan label singkat, misalnya **Terbitkan versi**, **Verifikasi**, **Bandingkan jasa**, dan **Setujui tindakan**. Bedakan pengguna pemilik wallet dari agent pembeli.
- **Bukti.** Kaitkan listing dengan versi dan identitas penjual dari ENS. Tampilkan hanya status fungsi yang bisa didemonstrasikan. Buka contoh kasus setelah juri melihat pilihan jasa yang tersedia.

#### 2. Pilih Tujuan dari Portfolio dan Konfirmasi Mandat — 0:25–0:55

- **Narasi.** “Teraan menemukan stablecoin ini di saldo Hedera dan posisi Uniswap. Saya pilih membatasi risikonya. Jika batas terancam, saya ingin agent menyiapkan rencana untuk saya setujui.”
- **Di layar.** Tunjukkan hasil pembacaan portfolio dan beberapa pilihan tujuan. Pilih **Batasi risiko stablecoin** dan jawab satu pertanyaan tentang tindakan saat ambang didekati. Tampilkan ringkasan yang mengikat saldo Hedera dan bagian stablecoin dari LP, batas eksposur, masa berlaku, serta anggaran jasa. Klik **Konfirmasi mandat** dan bedakan dari persetujuan transaksi yang muncul belakangan.
- **Teknologi dan bukti.** Portfolio mengisi konteks dari Hedera dan Uniswap, lalu jawaban pengguna melengkapi mandat. Pemicu penurunan harga dari contoh UI dan batas eksposur dalam unit untuk demo memiliki arti yang berbeda. Gunakan hanya parameter yang berlaku pada kasus yang direkam. [Antarmuka mandat](#antarmuka-mandat-agent)

#### 3. Agent Mencoba Memutuskan Sendiri — 0:55–1:15

- **Narasi.** “Agent mulai dari data yang tersedia. Pada contoh pertama, keputusan tetap sama di semua skenario yang relevan, jadi agent tidak membeli jasa. Pada contoh berikutnya, komposisi posisi LP bisa mengubah keputusan dari tahan menjadi jual.”
- **Di layar.** Tampilkan cabang **Data publik cukup · fee jasa nol**. Untuk kasus sulit, tunjukkan keputusan awal dengan ukuran per jaringan, dua skenario yang membuatnya berbeda, dan pertanyaan yang belum terjawab. Simpan keputusan awal untuk ditampilkan kembali pada tahap 6.
- **Teknologi dan bukti.** Gunakan data posisi pool/LP dan quote Uniswap serta saldo dan quote SaucerSwap di Hedera. Tampilkan blok atau waktu snapshot, batas pengguna, serta keputusan kandidat yang berbeda. Jika bukti yang terlihat hanya quote kedaluwarsa, segarkan quote sebelum lanjut.

#### 4. Agent Membeli Keahlian — 1:15–1:58

- **Narasi.** “Dua penjual menawarkan stress test yang sama dengan metode berbeda. Agent memilih versi yang mencakup posisi dan skenario ini dengan harga terbaik di antara pilihan yang memenuhi syarat.”
- **Di layar.** Tampilkan katalog lima jasa. Buka dua listing stress test dan tunjukkan pilihan agent, alasan pemilihan, biaya, dan versi. Jika kasus memang memerlukan jasa rencana keluar setelah stress test, tunjukkan alasan pembelian kedua serta hasil stress test yang menjadi inputnya.
- **Teknologi dan bukti.** **ENSv2** resolve nama versi, endpoint, penerima, dan status bukti. Penjual dan verifier memiliki peran record terpisah. **TEE** menjalankan metode dengan input privat. Agent dan harness mengikat hasil pada metode dan model yang dijanjikan. **x402 di Hedera** menyelesaikan biaya jasa setelah verifikasi berhasil. Tampilkan versi, status bukti, dan receipt pembayaran, sambil menjaga metode serta input tetap privat.
- **Pembeda dari Assay.** Tampilkan potongan run terpisah ketika metode atau model sengaja diganti. Bukti gagal dan fee jasa tidak berpindah. Beri label kondisi uji dan tunjukkan status settlement. Assay, karya terkait, memeriksa klaim publik setelah respons melalui *challenge*, *bond*, dan *slash*. [Assay](https://ethglobal.com/showcase/assay-26egq)

#### 5. Agent Merangkai Hasil, Meminta Persetujuan, dan Bertindak — 1:58–2:38

- **Narasi.** “Agent memakai hasil stress test untuk menghitung target pengurangan eksposur. Kalau rencana keluar diperlukan, hasilnya membantu menentukan urutan dan ukuran yang masih layak. Wallet mengecek ulang rencana sebelum saya menyetujuinya.”
- **Di layar.** Tunjukkan hubungan antara hasil jasa dan perubahan rencana. Tampilkan tindakan yang diusulkan per jaringan, jumlah maksimum, minimum output, estimasi biaya, dan persetujuan pengguna. Jika plan memakai dua jaringan, tunjukkan sisa eksposur setelah langkah Uniswap terkonfirmasi, lalu perlihatkan jumlah Hedera yang dihitung ulang.
- **Teknologi dan bukti.** Adapter **Uniswap** memakai quote aktual dan menyiapkan atau menjalankan langkah LP dan swap yang disetujui. Adapter **SaucerSwap di Hedera** memeriksa quote, slippage, dan ukuran akhir sebelum agent mengirim swap yang disetujui. Tampilkan **receipt swap di HashScan** dan ID keputusan di **HCS**. Pisahkan receipt aksi dari receipt x402. Jika quote baru melampaui mandat, tunjukkan bahwa agent meminta persetujuan baru atau berhenti.

#### 6. Tunjukkan Proses Uji dan Hasil Tiga Kebijakan — 2:38–3:22

- **Proses uji, 2:38–2:50.** Tampilkan konfigurasi replay atau run log aktual. Perlihatkan skenario uji yang disisihkan dari perancangan, agent dan mandat yang sama, serta tiga kebijakan pembelian yang dijalankan. Potong waktu tunggu dan pertahankan bukti bahwa run selesai. Narasi menyebut apa yang dibuat setara dan apa yang berbeda.
- **Hasil, 2:50–3:22.** Tampilkan tiga kolom **Mandiri**, **Pembelian tetap**, dan **Teraan**. Ucapkan hasil untuk **pelanggaran batas eksposur**, **aset terjual berlebih**, dan **biaya total termasuk jasa**. **Teraan vs agent mandiri** menguji manfaat akses jasa. **Teraan vs pembelian tetap** menguji manfaat memilih kapan dan jasa mana yang dibeli. Sorot satu kasus dengan **jawaban yang dipakai → perubahan tindakan Hedera → perubahan hasil dan biaya**. Cantumkan jumlah skenario, horizon, dan satuan. Labeli hasil **Replay** dan receipt aksi **Eksekusi testnet**.
- **Bukti yang disimpan.** Kaitkan angka ke log hasil per skenario. Jika hasil terhadap agent mandiri setara dengan biaya lebih tinggi, ucapkan **“Keunggulan keputusan agent belum terbukti.”** Jika pembelian tetap mencapai hasil setara dengan biaya yang sama atau lebih rendah, ucapkan **“Manfaat agent memilih jasa belum terbukti.”** Pada potongan sementara sebelum run tersedia, gunakan status **“Evaluasi belum diuji”** dan tandai segmen hasil sebagai belum siap. [Instruksi wajib video](AGENTS.md#bukti-wajib-demo-smartest-defi-agent)

#### 7. Jelaskan Peran Partner di Seluruh Produk — 3:22–3:50

- **Narasi.** “Di wallet, Uniswap juga membaca posisi, menyiapkan rentang LP, dan mencari aset pelunasan. ENSv2 memberi penjual identitas dan versi yang bisa ditemukan agent, serta verifier hak terpisah untuk mencabut status bukti. Hedera menyelesaikan biaya jasa yang lolos bukti, mencatat keputusan, dan menjalankan aksi DeFi ketika rencana membutuhkan transaksi di Hedera.”
- **Di layar.** Kembali ke portfolio dan katalog. Untuk **Uniswap**, sorot posisi LP, pengaturan rentang, dan quote konversi untuk pelunasan. Untuk **ENSv2**, sorot profil penjual, versi jasa, dan status yang dikelola verifier. Untuk **Hedera**, sorot receipt fee jasa, jejak HCS, dan receipt aksi DeFi sebagai tiga bukti berbeda.
- **Bukti.** Tautkan sumber teknis atau artefak setiap fungsi yang disebut. Jika contoh lain baru berupa jalur rancangan, tampilkan statusnya secara eksplisit. [Peta peran partner](#peran-partner-di-seluruh-produk)

### Pengujian Wajib Sebelum Merekam Hasil

**[Inferensi]** Jalankan **agent yang sama** dalam tiga mode. Pertahankan model, mandat, aturan wallet, data publik, tenggat, anggaran, dan kemampuan eksekusi yang setara. Semua mode boleh menghitung stres publik, memperoleh quote baru, dan mengubah tindakan dana berdasarkan informasi yang tersedia.

| Mode | Kebijakan pembelian |
|---|---|
| **Mandiri** | Akses jasa berbayar dimatikan. |
| **Pembelian tetap** | Gunakan satu versi jasa yang dipilih dari hasil skenario pengembangan dan dikunci sebelum evaluasi. Coba membelinya di setiap titik keputusan yang memenuhi batas anggaran, cakupan, dan tenggat. Terapkan pemeriksaan versi, bukti, dan wallet yang sama. Jika gagal, lanjutkan dengan rencana publik atau eskalasi sesuai mandat. |
| **Teraan** | Agent menentukan kapan membeli, jasa dan versi mana yang dipakai, serta apakah perlu membeli jasa kedua. Seluruh fee masuk perhitungan. |

1. **Pisahkan skenario.** Simpan daftar kasus pengembangan dan uji secara terpisah. Bekukan daftar uji, horizon, titik penilaian, dan aturan pengukuran sebelum menyetel metode atau aturan pembelian. Gunakan episode terpisah untuk pengembangan dan uji. Selama replay, ketiga mode hanya melihat informasi yang sudah tersedia saat keputusan dibuat.
2. **Jalankan kasus yang mewakili cabang utama.** Sertakan kondisi publik cukup, keputusan sensitif terhadap perubahan komposisi LP, dan likuiditas eksekusi yang berubah. Jalankan ketiga mode pada setiap kasus, termasuk kondisi ketika jasa gagal membantu, menambah biaya, atau tak bisa dipakai. Jalankan skenario bukti gagal dan quote kedaluwarsa sebagai uji perilaku terpisah.
3. **Catat tiga metrik.** Hitung skenario yang pernah melampaui batas dibagi jumlah skenario yang diuji, unit aset terjual di atas jumlah minimum yang layak pada replay, dan biaya total dalam satu mata uang termasuk jasa, gas, serta biaya eksekusi tanpa menghitung komponen sama dua kali. Pisahkan skenario yang targetnya memang tidak layak agar angka penjualan berlebih tidak menyesatkan. [Definisi metrik](#definisi-metrik-dan-uji-penerimaan)
4. **Pisahkan dua manfaat.** Bandingkan Teraan dengan mandiri untuk menilai nilai akses jasa. Bandingkan Teraan dengan pembelian tetap untuk menilai nilai kebijakan pemilihan. Simpan pertanyaan, pilihan dan waktu pembelian, versi serta isi hasil yang dipakai, aksi awal dan akhir, serta semua biaya. Jika hasil berubah karena quote baru yang juga tersedia untuk pembanding, atribusikan perubahan pada quote. Jika ingin mengklaim bahwa **pemilihan penjual tertentu** yang menghasilkan perbaikan, uji ulang dengan waktu dan jenis jasa yang sama, lalu ganti versi penjual dengan alternatif yang juga memenuhi syarat.
5. **Siapkan bukti sebelum mengisi naskah.** Simpan manifest skenario, konfigurasi ketiga mode, versi jasa, log keputusan, tabel per skenario, hasil agregat, dan tautan receipt live secara terpisah. Fixture buatan bisa memeriksa cabang keputusan dan aritmetika. Klaim manfaat memakai skenario uji yang disisihkan dan hasil jasa yang benar-benar dipakai. Jika risiko membaik dengan biaya atau penjualan lebih tinggi, jelaskan trade-off tersebut dengan angka.

**[Fakta]** Dien meminta **proses uji dan hasil aktual muncul sebelum penutup partner**. **[Inferensi]** Segmen hasil siap direkam setelah ketiga mode punya log pada skenario uji yang sama, tabel dapat dihitung ulang dari artefak, dan kesimpulan mengikuti angka yang terukur. Jalankan dan rekam uji walaupun hasil setara atau lebih buruk. Jalur receipt testnet memperlihatkan eksekusi yang benar-benar terjadi, sementara hasil replay menjawab efektivitas kebijakannya.

### Checklist Wajib Video

**[Fakta]** Dien mewajibkan proses dan hasil uji dalam narasi dan visual sebelum penutup partner. **Teraan vs Mandiri** menguji manfaat akses jasa. **Teraan vs Pembelian tetap** menguji manfaat memilih kapan dan jasa mana yang dibeli. Kedua perbandingan harus menyebut jumlah pelanggaran batas eksposur, aset terjual berlebih, dan total biaya termasuk jasa.

- **[Fakta]** Dien mewajibkan pembukaan tentang marketplace, para aktor, dan variasi jasa sebelum masuk ke satu kasus. Penutup menjelaskan Uniswap, ENSv2, dan Hedera di tingkat produk dengan fungsi di luar kasus yang didemokan.
- **[Inferensi]** Pada bagian mandat, tampilkan hasil pembacaan portfolio, pilihan tujuan, satu pertanyaan lanjutan, dan ringkasan yang dikonfirmasi. Pastikan pengguna dapat membedakan tujuan, batas tindakan, dan batas pembelian jasa. Saat menyetujui aksi, tampilkan transaksi dan izin yang benar-benar berlaku.
- **[Inferensi]** Tunjukkan jenis tindakan dan ukuran swap Hedera sebelum dan sesudah hasil jasa, pertanyaan yang tersisa sebelum pembelian, dan bukti bahwa jawabannya mengubah keputusan atau biaya. Bedakan manfaat informasi baru dari perubahan karena quote publik.
- **[Inferensi]** Jika agent mandiri mencapai hasil setara dengan biaya lebih rendah, ucapkan **“Keunggulan keputusan agent belum terbukti.”** Jika pembelian tetap mencapai hasil setara dengan biaya sama atau lebih rendah, ucapkan **“Manfaat agent memilih jasa belum terbukti.”** Jika evaluasi belum ada, ucapkan **“Evaluasi belum diuji.”**
- **[Inferensi]** Pastikan ketiga metrik terbaca dan terdengar. Tautkan artefak evaluasi dan receipt yang dipakai. Beri label **Ilustrasi**, **Replay**, dan **Eksekusi testnet** sesuai sumber masing-masing bukti.

### Prioritas Materi untuk Durasi Video

**[Inferensi]** Prioritas berikut ditetapkan dari rancangan produk, instruksi agent, indeks demo, referensi, dan enam transkrip workshop. Gunakan detail teknis ketika detail itu menerangkan sesuatu yang terlihat di layar atau membantu juri memeriksa bukti.

| Tempat | Materi |
|---|---|
| **Narasi dan layar, porsi utama** | Arti Teraan dan produk marketplace, empat aktor dan lima listing, pengguna pemula menyusun mandat dari portfolio, cabang mandiri versus membeli, alasan memilih jasa dan versinya, hasil yang dirangkai, persetujuan pengguna, aksi Uniswap/Hedera dan perubahan ukuran aksi, proses uji serta hasil tiga mode, lalu fungsi tiga partner lintas jasa. |
| **Bukti singkat di layar** | Harga dan versi aktif ENS, status bukti perangkat keras, perbandingan pembayaran sukses dan fee yang tidak berpindah saat metode atau model tidak cocok, receipt HashScan/HCS, serta satu kalimat tentang Assay. Tampilkan peran verifier sebagai bagian dari alur status versi. Gunakan panel atau potongan cepat untuk bukti pendukung agar alur utama tetap terbaca. |
| **README dan live demo** | Skema manifest dan record, rincian kriptografi TEE dan sandbox, mekanisme fee payer, ABI, konfigurasi pool dan kontrak, kompatibilitas jaringan, log lengkap replay, daftar seluruh edge case, serta bukti izin tulis dan pencabutan end-to-end. Tautkan data yang dapat diperiksa dan `FEEDBACK.md`. |
| **Lampiran riset dan administrasi** | Riset UI pembanding, perbandingan produk historis, preseden pasar, katalog library, penjelasan fee dan setup teknis, jadwal dan aturan pendaftaran, serta contoh workshop yang bersifat umum. Pakai temuan workshop tentang izin wallet dan delegasi untuk rancangan. Ulasan workshop, kategori hadiah, dan track alternatif tetap menjadi bahan rujukan. |

**[Inferensi]** Pada rehearsal, hitung durasi suara manusia dan pastikan tabel hasil sempat dibaca. Jika melampaui target **3:50**, ringkas transisi, navigasi katalog, dan detail teknis dengan potongan yang memperlihatkan hasil aktual. Pertahankan segmen pengujian **44 detik** dan penutup partner **28 detik**. Batas ekspor tetap mengikuti syarat **2–4 menit**.

## Validasi Sebelum Submission

| Bukti | Pemeriksaan |
|---|---|
| **Identitas dan privasi** | **[Inferensi]** Resolve dua seller, cek peran verifier pada resolver, dan tunjukkan hasil perubahan endpoint serta pencabutan versi. Jalankan metode baru dalam sandbox dan periksa ikatan bukti pada metode, model, serta hasil. Uji versi salah dan tunjukkan fee jasa tetap belum ditarik. |
| **Wallet dan jaringan** | **[Inferensi]** Cek alamat kontrak, token ID, decimals, authorized signer, kedalaman dan arah quote pada pool yang dipilih. Uji posisi nyata Uniswap dan quote serta swap SaucerSwap testnet. Tunjukkan harga aktual dan receipt sebelum menyatakan aksi end-to-end. Pastikan kondisi testnet dibedakan dari data pasar yang dipakai untuk replay. |
| **Manfaat keputusan** | **[Inferensi]** Bekukan skenario evaluasi sebelum penyetelan metode, jalankan ketiga kebijakan, simpan log sebelum dan sesudah jasa, serta cek apakah perbaikan berasal dari jasa atau dari quote baru yang juga tersedia bagi pembanding. Catat biaya, kegagalan, dan hasil yang setara. |
| **Video dan pengajuan** | **[Inferensi]** Ikuti storyboard, ucapkan ketiga metrik serta dua kesimpulan pembanding, cek receipt dan live demo dari browser bersih, dan tautkan kode integrasi di README. Sertakan `FEEDBACK.md`, [form sponsor Uniswap](https://developers.uniswap.org/hackathon-feedback), serta disclosure AI sesuai aturan acara. |

**[Fakta]** Pengajuan Agentic Markets ditutup **Senin, 7 Desember 2026 pukul 00.00 WIB**. Video dashboard berdurasi **2–4 menit**, minimum **720p**, dan memakai narasi manusia. Aturan kompetisi dan sumber workshop ada di [reference.md](reference.md). Konfirmasi track kompetisi dan status pengajuan melalui Hacker Dashboard. [Aturan resmi](https://ethglobal.com/events/agenticmarkets/info/details)
