// rhwp(@rhwp/core WASM)를 Node에서 쓰기 위한 공통 로더
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const coreDir = fileURLToPath(new URL('../node_modules/@rhwp/core/', import.meta.url));
const mod = await import(pathToFileURL(path.join(coreDir, 'rhwp.js')).href);

// Node에는 Canvas가 없으므로 글자 폭을 근사 계산 (한글·전각 = 1em, 그 외 ≈ 0.55em)
globalThis.measureTextWidth = (font, text) => {
  const m = /([\d.]+)px/.exec(font || '');
  const size = m ? parseFloat(m[1]) : 16;
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if ((c >= 0x1100 && c <= 0x11FF) || (c >= 0x2E80 && c <= 0xD7AF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0xFF00 && c <= 0xFFEF) || (c >= 0x2460 && c <= 0x27BF) || (c >= 0x3000 && c <= 0x303F)) w += size;
    else if (ch === ' ') w += size * 0.3;
    else w += size * 0.55;
  }
  return w;
};

mod.initSync({ module: fs.readFileSync(path.join(coreDir, 'rhwp_bg.wasm')) });
export const rhwp = mod;
export const HwpDocument = mod.HwpDocument;
