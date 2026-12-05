# Instruksi untuk Agent Teraan

**Baca [PRODUCT.md](PRODUCT.md) sebelum mengerjakan Teraan.** Itu satu-satunya acuan rancangan produk, partner, keputusan agent, dan storyboard. [reference.md](reference.md) adalah indeks sumber. [DEMO.md](DEMO.md) mengarahkan pembuat video ke bagian yang wajib dibaca di dokumen produk.

## Pelabelan Fakta dan Inferensi

- **[Fakta]** dipakai untuk informasi yang didukung sumber yang dapat diperiksa. Sertakan tautan, file dan baris, kutipan, atau hasil pengujian. Sebutkan pihak yang membuat klaim jika sumber hanya melaporkan klaim tersebut.
- **[Inferensi]** dipakai untuk tafsiran, estimasi, keputusan desain yang belum diterapkan, dan contoh ilustratif. Sebutkan dasar atau status verifikasinya.
- Terapkan label dalam chat, pembaruan progres, tabel, dan dokumen untuk Dien. Satu label dapat mencakup bagian yang seluruhnya berstatus sama. Pisahkan keputusan pengguna, fakta sponsor, rancangan, dan hasil aktual.

## Delivery Produk

- Buka dengan arti nama **Teraan**, dari *tanda tera*. Posisikan sebagai marketplace keahlian untuk agent AI dengan bukti perangkat keras dan privasi dua sisi. Strategi DeFi adalah katalog pertama. Agent Hedera berperan sebagai pembeli.
- Gunakan [tiga track yang dipilih](PRODUCT.md#tiga-track-partner) dan [rancangan identitas, privasi, dan pembayaran](PRODUCT.md#identitas-jasa-privasi-dan-pembayaran) sebagai rujukan untuk README, UI, pitch, dan submission.
- Sebutkan Assay secara hormat sebagai karya terkait. Tunjukkan penolakan karena metode atau model berbeda sebelum biaya jasa berpindah. Metode penjual dan input pembeli tetap privat.

## Catatan Selama Development

- Gunakan [alur build langsung](docs/IMPLEMENTATION_PLAN.md#workflow-build-langsung) dan [matriks evaluasi](docs/EVALUATION.md#matriks-penerimaan). Mulai dari satu percobaan kecil dengan hasil yang dapat diperiksa.
- Buat **commit lokal kecil dan berkala** saat satu perubahan yang bermakna selesai diperiksa dan sebelum berpindah ke pekerjaan berikutnya. Pesan commit menjelaskan perubahan aktual. Saat push ke GitHub, pertahankan urutan commit yang terbentuk sepanjang pengerjaan. Lihat [Riwayat commit dan repo GitHub](docs/IMPLEMENTATION_PLAN.md#riwayat-commit-dan-repo-github).
- Pada perubahan yang menyentuh integrasi, isi [HEDERA.md](HEDERA.md), [ENS.md](ENS.md), atau [FEEDBACK.md](FEEDBACK.md) saat bukti atau feedback aktual tersedia. Catat lokasi kode dan bukti reviewer di [README.md](README.md). Masukkan hasil pengujian dan kegagalan di [EVALUATION.md](docs/EVALUATION.md) setelah run.
- Perbarui [AI_USAGE.md](AI_USAGE.md) ketika AI dipakai. Pertahankan [catatan perancangan terdahulu](docs/prompts/README.md) untuk menjelaskan kontribusi yang benar-benar dipakai. Pisahkan yang direncanakan, dicoba, dan terbukti. Gunakan fixture serta rujukan yang aman dipublikasikan.

## Bukti Wajib Demo Smartest DeFi Agent

- Untuk storyboard, naskah, rekaman, penyuntingan, atau review video, **wajib baca [Storyboard Demo](PRODUCT.md#storyboard-demo), [Pengujian Wajib Sebelum Merekam Hasil](PRODUCT.md#pengujian-wajib-sebelum-merekam-hasil), [Checklist Wajib Video](PRODUCT.md#checklist-wajib-video), dan [Prioritas Materi](PRODUCT.md#prioritas-materi-untuk-durasi-video)**.
- **Awali dengan marketplace, aktor, dan variasi jasa.** Baru masuk ke satu contoh DeFi. Setelah contoh dan evaluasinya, tampilkan [peran ketiga partner di seluruh produk](PRODUCT.md#peran-partner-di-seluruh-produk).
- **Wajib tampil sebelum penutup partner** proses replay dan hasil aktual Agent mandiri, Pembelian tetap, dan Agent Teraan. Ucapkan pelanggaran batas eksposur, aset terjual berlebih, dan biaya total termasuk jasa. Jelaskan secara terpisah manfaat akses jasa dan manfaat memilih kapan serta jasa mana yang dibeli. Pada potongan sementara tanpa hasil, beri status **“Evaluasi belum diuji”** dan tandai segmen hasil masih belum siap.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
