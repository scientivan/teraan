// Computes the mock harness "measurement": sha256 over the harness source files, in a fixed order.
// A real TEE measures the booted image (e.g. RTMR3 / compose hash); this is the software stand-in.
// Runs before every build and writes lib/harness/measurement.json.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const DIR = "lib/harness";
const files = readdirSync(DIR).filter((f) => f.endsWith(".ts")).sort();
const h = createHash("sha256");
for (const f of files) {
  h.update(f);
  h.update(readFileSync(`${DIR}/${f}`));
}
const measurement = "0x" + h.digest("hex");
writeFileSync(`${DIR}/measurement.json`, JSON.stringify({ measurement, files }, null, 2) + "\n");
console.log("harness measurement", measurement, files.join(", "));
