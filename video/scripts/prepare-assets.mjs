import { copyFile, mkdir } from "node:fs/promises";

const brand = new URL("../public/brand/", import.meta.url);
await mkdir(brand, { recursive: true });

for (const logo of ["hedera.svg", "ens.svg", "uniswap.png", "phala.svg"]) {
  await copyFile(new URL(`../../public/logos/${logo}`, import.meta.url), new URL(logo, brand));
}
