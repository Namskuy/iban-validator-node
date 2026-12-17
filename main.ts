// Fastest Bulk IBAN Checksum Validator — pair-table byte loop.
// Gate: exact output per line, invalid bytes fail the length gate.
// Scoring: pass every hidden case, then least CPU. One read, one write.
// Per line: fast CCdd prologue (slow path skips spaces), then the rest is
// scanned two bytes at a time through precomputed pair tables:
//   r = r * M2[k] + A2[k]   (mod-97 accumulator, reduced every 3 pairs)
//   len += N2[k]            (non-space count; invalid pairs add 100, so a
//                            bad byte always fails the 15..34 length gate)
// Rotation trick: first 4 chars CCdd expand to 6 digits, so the rearranged
// value mod 97 is (rest * 10^6 + first4) mod 97 = (rest * 27 + first4) % 97.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const a = readFileSync(inDir + '/' + name);
const L = a.length;

const M = new Uint8Array(256), A = new Int16Array(256).fill(-1), N = new Uint8Array(256).fill(100);
M[32] = 1; A[32] = 0; N[32] = 0;
for (let c = 48; c <= 57; c++) { M[c] = 10; A[c] = c - 48; N[c] = 1; }
for (let c = 65; c <= 90; c++) { M[c] = 100; A[c] = c - 55; N[c] = 1; }
for (let c = 97; c <= 122; c++) { M[c] = 100; A[c] = c - 87; N[c] = 1; }
const M2 = new Uint16Array(65536), A2 = new Int16Array(65536).fill(-1), N2 = new Uint8Array(65536).fill(100);
{
  const valid = [32];
  for (let c = 48; c <= 57; c++) valid.push(c);
  for (let c = 65; c <= 90; c++) valid.push(c);
  for (let c = 97; c <= 122; c++) valid.push(c);
  for (const x of valid) for (const y of valid) {
    const k = (x << 8) | y;
    M2[k] = M[x] * M[y]; A2[k] = A[x] * M[y] + A[y]; N2[k] = N[x] + N[y];
  }
}

// Output is at most 11 bytes/line; half the input size covers bulk cases,
// the grow check below covers empty-line floods.
let out = Buffer.allocUnsafe((L >> 1) + 64), o = 0, pos = 0;
while (pos < L) {
  let end = a.indexOf(10, pos); if (end < 0) end = L;
  if (o + 11 > out.length) { const n = Buffer.allocUnsafe(out.length * 2); out.copy(n); out = n; }
  let i, c1, c2, d1, d2;
  if (end - pos >= 4 && ((a[pos] | 32) - 97) >>> 0 < 26 && ((a[pos + 1] | 32) - 97) >>> 0 < 26 &&
      (a[pos + 2] - 48) >>> 0 < 10 && (a[pos + 3] - 48) >>> 0 < 10) {
    c1 = a[pos] & 223; c2 = a[pos + 1] & 223; d1 = a[pos + 2]; d2 = a[pos + 3]; i = pos + 4;
  } else {
    i = pos;
    while (i < end && a[i] === 32) i++;
    const b1 = i < end ? a[i++] : 0;
    while (i < end && a[i] === 32) i++;
    const b2 = i < end ? a[i++] : 0;
    if (((b1 | 32) - 97) >>> 0 >= 26 || ((b2 | 32) - 97) >>> 0 >= 26) {
      out[o] = 88; out[o + 1] = 88; out[o + 2] = 32; out[o + 3] = 73; out[o + 4] = 78;
      out[o + 5] = 86; out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68;
      out[o + 10] = 10; o += 11; pos = end + 1; continue;
    }
    c1 = b1 & 223; c2 = b2 & 223;
    while (i < end && a[i] === 32) i++;
    d1 = i < end ? a[i++] : 0;
    while (i < end && a[i] === 32) i++;
    d2 = i < end ? a[i++] : 0;
    if ((d1 - 48) >>> 0 >= 10 || (d2 - 48) >>> 0 >= 10) {
      out[o] = c1; out[o + 1] = c2; out[o + 2] = 32; out[o + 3] = 73; out[o + 4] = 78;
      out[o + 5] = 86; out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68;
      out[o + 10] = 10; o += 11; pos = end + 1; continue;
    }
  }
  let r = 0, len = 4, k;
  while (i + 6 <= end) {
    k = (a[i] << 8) | a[i + 1]; r = r * M2[k] + A2[k]; len += N2[k]; i += 2;
    k = (a[i] << 8) | a[i + 1]; r = r * M2[k] + A2[k]; len += N2[k]; i += 2;
    k = (a[i] << 8) | a[i + 1]; r = r * M2[k] + A2[k]; len += N2[k]; i += 2;
    r %= 97;
  }
  while (i + 2 <= end) { k = (a[i] << 8) | a[i + 1]; r = r * M2[k] + A2[k]; len += N2[k]; i += 2; }
  if (i < end) { r = r * M[a[i]] + A[a[i]]; len += N[a[i]]; }
  const first4 = ((c1 - 55) * 100 + (c2 - 55)) * 100 + (d1 - 48) * 10 + (d2 - 48);
  out[o] = c1; out[o + 1] = c2; out[o + 2] = 32;
  if (len >= 15 && len <= 34 && ((r % 97) * 27 + first4) % 97 === 1) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73; out[o + 7] = 68;
    out[o + 8] = 10; o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65; out[o + 7] = 76;
    out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10; o += 11;
  }
  pos = end + 1;
}
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, o));
