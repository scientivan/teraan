// Partner and asset marks. A brand renders its logo from /public/logos when listed in
// LOGO_FILES; otherwise a round badge in the brand's colour.
// Each mark can stand in for a lucide icon (same size/className props), so Row, CardHead and
// Chip accept it through their `icon` prop.
import Image from "next/image";
import type { LucideIcon } from "lucide-react";

export const TERAAN_HEADLINE = "Teraan — Where AI Agents Discover, Buy, and Act on DeFi Expertise";

export function TeraanMark() {
  return <Image src="/brand/teraan-logo-512x512.png" alt="" width={42} height={42} className="shrink-0" loading="eager" />;
}

export type BrandId = "uniswap" | "unichain" | "hedera" | "ens" | "saucerswap" | "morpho" | "phala" | "gemini" | "ethereum" | "usdc" | "hbar" | "x402";
const BRANDS: Record<BrandId, { name: string; bg: string; fg?: string; mono: string }> = {
  uniswap: { name: "Uniswap", bg: "#ff007a", mono: "U" },
  unichain: { name: "Unichain", bg: "#f50db4", mono: "UC" },
  hedera: { name: "Hedera", bg: "#111111", mono: "H" },
  ens: { name: "ENS", bg: "#0080bc", mono: "E" },
  saucerswap: { name: "SaucerSwap", bg: "#3ec7a5", mono: "S" },
  morpho: { name: "Morpho", bg: "#2470ff", mono: "M" },
  phala: { name: "Phala", bg: "#cdfa50", fg: "#111", mono: "P" },
  gemini: { name: "Gemini", bg: "#5b6ef5", mono: "G" },
  ethereum: { name: "Ethereum", bg: "#627eea", mono: "Ξ" },
  usdc: { name: "USDC", bg: "#2775ca", mono: "$" },
  hbar: { name: "HBAR", bg: "#111111", mono: "ℏ" },
  x402: { name: "x402", bg: "#ffffff", fg: "#111", mono: "402" },
};
// Logo files in public/logos. Hedera, ENS, Ethereum and Gemini come from simple-icons
// (scripts/ui/logos.mjs). The others are the brands' own published icons: Uniswap app icon
// (cdn.app.uniswap.org), Unichain and SaucerSwap favicons, Morpho token logo (cdn.morpho.org),
// Phala logo (phala.com).
const LOGO_FILES: Partial<Record<BrandId, string>> = {
  hedera: "hedera.svg", ens: "ens.svg", ethereum: "ethereum.svg", gemini: "gemini.svg",
  uniswap: "uniswap.png", unichain: "unichain.png", saucerswap: "saucerswap.png", morpho: "morpho.svg", phala: "phala.svg",
};

export function BrandMark({ id, size = 18, className = "" }: { id: BrandId; size?: number; className?: string }) {
  const b = BRANDS[id];
  const file = LOGO_FILES[id];
  // eslint-disable-next-line @next/next/no-img-element -- tiny local logo, no optimisation needed
  if (file) return <img src={`/logos/${file}`} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} aria-hidden />;
  return (
    <span aria-hidden title={b.name} className={`inline-grid shrink-0 place-items-center rounded-full font-bold leading-none shadow-[inset_0_0_0_1px_#ffffff30] ${className}`}
      style={{ width: size, height: size, background: b.bg, color: b.fg ?? "#fff", fontSize: size * (b.mono.length > 1 ? 0.36 : 0.5) }}>{b.mono}</span>
  );
}

const cache = new Map<BrandId, LucideIcon>();
export function brandIcon(id: BrandId): LucideIcon {
  if (!cache.has(id)) {
    const C = ({ size = 18, className = "" }: { size?: number | string; className?: string }) => <BrandMark id={id} size={Number(size) + 2} className={className.replace(/text-\S+/g, "")} />;
    C.displayName = `Brand(${id})`;
    cache.set(id, C as unknown as LucideIcon);
  }
  return cache.get(id)!;
}
export const brandName = (id: BrandId) => BRANDS[id].name;
