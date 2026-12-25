// QR Code Model 2 (ISO/IEC 18004), only what the To-Let board needs: byte mode, level M, versions 1-10.

// Indexed by version - 1: data codewords, blocks, error correction codewords per block.
// prettier-ignore
const VERSIONS = [
  [16, 1, 10], [28, 1, 16], [44, 1, 26], [64, 2, 18], [86, 2, 24],
  [108, 4, 16], [124, 4, 18], [154, 4, 22], [182, 5, 22], [216, 5, 26],
] as const;

// Centre coordinates of the alignment patterns, by version - 1.
// prettier-ignore
const ALIGNMENT: readonly (readonly number[])[] = [
  [], [6, 18], [6, 22], [6, 26], [6, 30],
  [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
];

const MASKS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

// Multiplication in GF(256) with the QR polynomial 0x11D.
function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    product ^= ((b >> bit) & 1) * a;
  }
  return product;
}

function errorCorrection(data: number[], length: number): number[] {
  // Generator polynomial without its leading 1: the product of (x - 2^i).
  let generator = [1];
  for (let i = 0, root = 1; i < length; i++, root = multiply(root, 2)) {
    generator = [...generator, 0].map((v, j) => v ^ multiply(generator[j - 1] ?? 0, root));
  }
  let remainder = new Array<number>(length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (remainder[0] ?? 0);
    remainder = remainder.map(
      (_, i) => (remainder[i + 1] ?? 0) ^ multiply(generator[i + 1] ?? 0, factor),
    );
  }
  return remainder;
}

// Picks the version, pads the data, then interleaves blocks so local damage is spread across them.
function codewords(text: string): { version: number; stream: number[] } {
  const bytes = new TextEncoder().encode(text);
  const countBits = (version: number) => (version < 10 ? 8 : 16);
  const index = VERSIONS.findIndex(
    ([data], i) => 4 + countBits(i + 1) + bytes.length * 8 <= data * 8,
  );
  const spec = VERSIONS[index];
  if (!spec) throw new RangeError('Text is too long for a version 10-M QR code');
  const [dataLength, blockCount, ecLength] = spec;

  let bits = '';
  const append = (value: number, width: number) => (bits += value.toString(2).padStart(width, '0'));
  append(0b0100, 4);
  append(bytes.length, countBits(index + 1));
  bytes.forEach((byte) => append(byte, 8));
  append(0, Math.min(4, dataLength * 8 - bits.length));
  append(0, (8 - (bits.length % 8)) % 8);
  const data = (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2));
  for (let pad = 0xec; data.length < dataLength; pad ^= 0xec ^ 0x11) data.push(pad);

  // The longer blocks come last, as the standard requires.
  const short = Math.floor(dataLength / blockCount);
  const firstLong = blockCount - (dataLength % blockCount);
  let offset = 0;
  const blocks = Array.from({ length: blockCount }, (_, i) => {
    const block = data.slice(offset, (offset += short + (i < firstLong ? 0 : 1)));
    return { data: block, ec: errorCorrection(block, ecLength) };
  });
  const interleave = (parts: number[][]) =>
    Array.from({ length: Math.max(...parts.map((p) => p.length)) }, (_, i) =>
      parts.flatMap((p) => p.slice(i, i + 1)),
    ).flat();
  const stream = [...interleave(blocks.map((b) => b.data)), ...interleave(blocks.map((b) => b.ec))];
  return { version: index + 1, stream };
}

// BCH code: the value followed by the remainder of its division by the generator.
function bch(value: number, generator: number, degree: number): number {
  let remainder = value;
  for (let i = 0; i < degree; i++) {
    remainder = (remainder << 1) ^ ((remainder >> (degree - 1)) * generator);
  }
  return (value << degree) | remainder;
}

function penalty(matrix: boolean[][]): number {
  const size = matrix.length;
  const rows = matrix.map((row) => row.map(Number).join(''));
  const columns = rows.map((_, c) => rows.map((row) => row[c]).join(''));
  let score = 0;
  for (const line of [...rows, ...columns]) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) score += run.length - 2;
    // Finder look-alikes confuse scanners; the quiet zone counts as their light margin.
    const padded = `0000${line}0000`;
    score += 40 * (padded.match(/(?=00001011101|10111010000)/g)?.length ?? 0);
  }
  for (let r = 1; r < size; r++) {
    for (let c = 1; c < size; c++) {
      const block = [rows[r]?.[c], rows[r]?.[c - 1], rows[r - 1]?.[c], rows[r - 1]?.[c - 1]];
      if (new Set(block).size === 1) score += 3;
    }
  }
  const dark = matrix.flat().filter(Boolean).length;
  return score + 10 * Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size));
}

/** Square module matrix (true = dark), without the quiet zone. */
export function qrMatrix(text: string): boolean[][] {
  const { version, stream } = codewords(text);
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  // Function modules are never used for data and never masked.
  const reserved = modules.map((row) => [...row]);
  const set = (r: number, c: number, dark: boolean) => {
    const row = modules[r];
    const taken = reserved[r];
    if (!row || !taken || c < 0 || c >= size) return;
    row[c] = dark;
    taken[c] = true;
  };
  const square = (r: number, c: number, radius: number, isDark: (ring: number) => boolean) => {
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        set(r + y, c + x, isDark(Math.max(Math.abs(x), Math.abs(y))));
      }
    }
  };
  const format = (mask: number) => {
    // Level M is 00, so the five data bits are just the mask number.
    const bits = bch(mask, 0x537, 10) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const dark = ((bits >> i) & 1) === 1;
      if (i < 8) {
        set(i < 6 ? i : i + 1, 8, dark);
        set(8, size - 1 - i, dark);
      } else {
        set(8, i === 8 ? 7 : 14 - i, dark);
        set(size - 15 + i, 8, dark);
      }
    }
    set(size - 8, 8, true);
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // Radius 4 includes the light separator around each 7x7 finder.
  for (const [r, c] of [
    [3, 3],
    [3, size - 4],
    [size - 4, 3],
  ] as const) {
    square(r, c, 4, (ring) => ring !== 2 && ring !== 4);
  }
  const centres = ALIGNMENT[version - 1] ?? [];
  const last = centres[centres.length - 1];
  for (const r of centres) {
    for (const c of centres) {
      const onFinder = (r === 6 && (c === 6 || c === last)) || (r === last && c === 6);
      if (!onFinder) square(r, c, 2, (ring) => ring !== 1);
    }
  }
  if (version >= 7) {
    const bits = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >> i) & 1) === 1;
      set(Math.floor(i / 3), size - 11 + (i % 3), dark);
      set(size - 11 + (i % 3), Math.floor(i / 3), dark);
    }
  }
  // Reserves the format area before data is placed; the real value depends on the mask.
  format(0);

  // Data fills two-column strips from the right, alternating upwards and downwards.
  let bit = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    const upwards = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const r = upwards ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        const row = modules[r];
        if (!row || reserved[r]?.[c]) continue;
        row[c] = (((stream[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1) === 1;
        bit++;
      }
    }
  }

  const candidates = MASKS.map((flips, mask) => {
    format(mask);
    const matrix = modules.map((row, r) =>
      row.map((dark, c) => dark !== (!reserved[r]?.[c] && flips(r, c))),
    );
    return { matrix, score: penalty(matrix) };
  });
  return candidates.reduce((best, next) => (next.score < best.score ? next : best)).matrix;
}

/** SVG path data in module units, one rectangle per horizontal run of dark modules. */
export function qrPath(matrix: boolean[][]): string {
  return matrix
    .flatMap((row, y) =>
      Array.from(row.map(Number).join('').matchAll(/1+/g), ({ 0: run, index }) => {
        return `M${index} ${y}h${run.length}v1h-${run.length}z`;
      }),
    )
    .join('');
}
