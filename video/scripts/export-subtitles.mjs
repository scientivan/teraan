import { mkdir, readFile, writeFile } from "node:fs/promises";

const cues = JSON.parse(await readFile(new URL("../src/captions-en.json", import.meta.url), "utf8"));
const out = new URL("../out/", import.meta.url);
const output = new URL("teraan-demo-en.srt", out);

function timestamp(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return clock.map((part) => String(part).padStart(2, "0")).join(":") + "," + String(milliseconds % 1000).padStart(3, "0");
}

const srt = cues.map(({ text, startMs, endMs }, index) => (
  [index + 1, `${timestamp(startMs)} --> ${timestamp(endMs)}`, text.trim()].join("\n")
)).join("\n\n");

await mkdir(out, { recursive: true });
await writeFile(output, srt + "\n", "utf8");
