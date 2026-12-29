import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

function dirFromEnv(name: string, fallback: string): string {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

const inputDir = dirFromEnv("MAKEFUN_INPUT_DIR", "/input");
const outputDir = dirFromEnv("MAKEFUN_OUTPUT_DIR", "/output");

const names = readdirSync(inputDir)
  .filter((n) => n.endsWith(".in") && statSync(join(inputDir, n)).isFile())
  .sort();
mkdirSync(outputDir, { recursive: true });

for (const name of names) {
  const data = readFileSync(join(inputDir, name));
  const outName = name.slice(0, -3) + ".out";
  if (data.length === 0) {
    writeFileSync(join(outputDir, outName), Buffer.alloc(0));
    continue;
  }
  // Collect line start offsets; only LF (0x0a) separates lines.
  const starts: number[] = [0];
  let idx = data.indexOf(0x0a);
  while (idx !== -1) {
    if (idx + 1 < data.length) starts.push(idx + 1);
    idx = data.indexOf(0x0a, idx + 1);
  }
  const lineCount = starts.length;
  const out = Buffer.allocUnsafe(data.length + (data[data.length - 1] === 0x0a ? 0 : 1));
  let pos = 0;
  for (let i = lineCount - 1; i >= 0; i--) {
    const start = starts[i];
    let end = i + 1 < lineCount ? starts[i + 1] - 1 : data.length;
    if (end > start && data[end - 1] === 0x0a) end -= 1;
    data.copy(out, pos, start, end);
    pos += end - start;
    out[pos++] = 0x0a;
  }
  const finalBuf = pos === out.length ? out : out.subarray(0, pos);
  writeFileSync(join(outputDir, outName), finalBuf);
}
