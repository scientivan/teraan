// Writes round brand badges to public/logos from the simple-icons package (CC0 paths).
// Brands simple-icons does not carry stay as coloured monograms in components/brand.tsx.
// Run: node scripts/ui/logos.mjs
import { writeFileSync } from "node:fs";
import * as si from "simple-icons";

const BADGES = { hedera: ["siHedera", "#111111"], ens: ["siEns", "#0080bc"], ethereum: ["siEthereum", "#627eea"], gemini: ["siGooglegemini", "#5b6ef5"] };
for (const [id, [key, bg]] of Object.entries(BADGES)) {
  const icon = si[key];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="${bg}"/><g transform="translate(5.4 5.4) scale(.55)"><path fill="#fff" d="${icon.path}"/></g></svg>\n`;
  writeFileSync(new URL(`../../public/logos/${id}.svg`, import.meta.url), svg);
  console.log("wrote", id, icon.title);
}
