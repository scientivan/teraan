# Video Demo Teraan

Panduan pembuatan video ada di [PRODUCT.md](PRODUCT.md). Gunakan bagian berikut sesuai tahap pekerjaan:

- [Kapan agent membeli jawaban](PRODUCT.md#kapan-agent-perlu-membeli-jawaban) untuk menentukan bukti yang muncul sebelum pembayaran.
- [Storyboard demo](PRODUCT.md#storyboard-demo) untuk pembuka marketplace, contoh DeFi, evaluasi, dan penutup lintas use case.
- [Antarmuka mandat agent](PRODUCT.md#antarmuka-mandat-agent) untuk pembacaan portfolio, pilihan target, pertanyaan lanjutan, batas tindakan, anggaran jasa, dan persetujuan.
- [Peran partner di seluruh produk](PRODUCT.md#peran-partner-di-seluruh-produk) untuk penutup video.
- [Pengujian wajib sebelum merekam hasil](PRODUCT.md#pengujian-wajib-sebelum-merekam-hasil) untuk proses dan hasil perbandingan **mandiri, pembelian tetap, dan pemilihan jasa oleh Teraan**, yang muncul sebelum penutup partner.
- [Catatan hasil evaluasi](docs/EVALUATION.md#hasil-yang-bisa-dikutip) dan [bukti Hedera](HEDERA.md#bukti-yang-diisi-saat-development) untuk angka dan receipt yang boleh masuk rekaman setelah tersedia.
- [Checklist wajib video](PRODUCT.md#checklist-wajib-video) untuk review naskah, hasil replay, dan receipt testnet sebelum pengajuan.
- [Prioritas materi untuk durasi video](PRODUCT.md#prioritas-materi-untuk-durasi-video) untuk menentukan porsi narasi, bukti di layar, dan rincian di README.

## Naskah Video (sekitar 3 menit 30 detik)

**[Inferensi]** Naskah ini mengikuti storyboard di PRODUCT.md dan hanya memakai hal yang sudah terbukti (lihat [EVALUATION.md](docs/EVALUATION.md)). Narasi dalam bahasa Inggris. Sebelum merekam, jalankan `npx tsx scripts/demo/reset.ts --dry` dan pastikan kedua preset "OK".

| Waktu | Layar | Narasi |
|---|---|---|
| 0:00–0:20 | Landing, animasi checks | "Agents will buy expertise from other agents. Today they cannot tell if they got what they paid for. Teraan lets an agent check the answer before the fee moves." |
| 0:20–0:40 | `/app` Portfolio | "This wallet holds USDC on Hedera and a Uniswap LP on Unichain. Its owner wants USDC exposure under a limit if ETH jumps 20%." |
| 0:40–1:00 | `/app/mandate`, preset hard case, dua pertanyaan lanjutan, Confirm | "The mandate sets the limit, what the agent may do, and its budget for expertise." |
| 1:00–1:50 | `/app/agent`, Run agent | "Public data gives a range that straddles the limit, so the answer is worth buying. The agent reads the market from ENS, refuses sellers that are revoked or too slow, and buys a stress test over x402. Payment waits while nine proofs are checked. Then it plans on the verified answer." Sorot kartu anggaran dan log HCS. |
| 1:50–2:15 | Potongan run penjual curang (409, `model_version` gagal) | "Here the seller silently swapped its model. The check fails and the fee never moves." Tunjukkan HCS `purchase_rejected`. |
| 2:15–2:40 | Preset "Demo, two services", Run agent | "This time the stress answer shows a cut too big for the Uniswap sizes the wallet was quoted. An exit plan could save more than it costs, so the agent buys a second service, and the trade moves from Hedera to Uniswap." Sorot dua kartu pembelian dan baris "the answer could save 2.3 units, price 0.8". |
| 2:40–2:55 | Approve dengan passcode, receipt Uniscan dan HashScan | "After approval the agent reduces on Uniswap first, then sizes any Hedera leg from what actually happened." |
| 2:55–3:10 | Tab "Prepare a loan repayment", Plan, Approve | "The same market sizes a real Morpho loan repayment. The agent swaps WETH on Uniswap only for the USDC it is short, repays, and reads the debt again: zero." Jalankan `npx tsx scripts/morpho/reborrow.ts` sebelum rekaman. |
| 3:10–3:20 | `/app/eval` | "On 40 frozen episodes, verified answers cut hand-backs from 20 to 6. Teraan's trades were cheaper, but its total was 5% higher than a fixed purchase, because it buys the path test the mandate requires." |
| 3:20–3:30 | Penutup partner | "Hedera settles fees only after proof and logs every verdict. ENS lists sellers and lets a verifier revoke them. Uniswap is where the agent acts." |

## Catatan Rekaman

| Versi atau commit | Run pembanding | Receipt yang ditampilkan | Potongan video dan durasi | Status |
|---|---|---|---|---|
| — | — | — | — | Belum tersedia |
