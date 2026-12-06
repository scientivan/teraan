import { mkdir, readFile, realpath, symlink } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const clips = new URL("../public/clips/", import.meta.url);
const cut = JSON.parse(await readFile(new URL("../src/app-cut.json", import.meta.url), "utf8"));
const recordingDir = process.argv[2] ?? resolve(homedir(), "Movies", "Teraan-demo");
const filenames = [...new Set(cut.map(({ src }) => basename(src)))];
const sources = await Promise.all(filenames.map((filename) => realpath(resolve(recordingDir, filename))));

await mkdir(clips, { recursive: true });
for (const [index, filename] of filenames.entries()) {
  const destination = fileURLToPath(new URL(filename, clips));
  try {
    await symlink(sources[index], destination, "file");
  } catch (error) {
    if (error.code !== "EEXIST" || await realpath(destination) !== sources[index]) throw error;
  }
}
console.log(`Linked ${filenames.length} original recordings into public/clips.`);
