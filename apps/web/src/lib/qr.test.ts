import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { qrMatrix, qrPath } from './qr';

const rows = (matrix: boolean[][]) => matrix.map((row) => row.map((d) => (d ? '#' : '.')).join(''));
// Deterministic text whose blocks hold different bytes; the seed varies it.
const sample = (length: number, seed = 0) =>
  Array.from({ length }, (_, k) => 'abcdefghij0123456789/-'[(k * 7 + seed) % 22]).join('');

// The golden values below match OpenCV's QRCodeEncoder module for module (byte mode, level M).
const HELLO = [
  '#######.##..#.#######',
  '#.....#....#..#.....#',
  '#.###.#..#.#..#.###.#',
  '#.###.#.#..#..#.###.#',
  '#.###.#.###.#.#.###.#',
  '#.....#.#..#..#.....#',
  '#######.#.#.#.#######',
  '........#..##........',
  '#...#.######.#####..#',
  '...#....#.###....####',
  '..######..##.##.#..#.',
  '#####...##...#.......',
  '#####.#.#.#.#.##..##.',
  '........#.#.####.#.##',
  '#######.###.#.#.##.#.',
  '#.....#..#.###.##..##',
  '#.###.#.##.#.##...##.',
  '#.###.#..#..#...##.##',
  '#.###.#..###...###...',
  '#.....#....#.#.......',
  '#######.#########.#.#',
];

// Longest byte payload of each version at level M.
const CAPACITY = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213];

describe('qrMatrix', () => {
  it('matches a known-good matrix', () => {
    expect(rows(qrMatrix('HELLO WORLD'))).toEqual(HELLO);
  });

  it.each([
    [152, 7, 49, '8bcfaa1b5b55859cebc6aa70592b37ea24580ff8fab246c826f5e6f967fb4dd8'],
    [213, 9, 57, 'a1933215fbbc053932cda7957d73f62d9105918a95467082e5037ac06d0d1c10'],
  ])(
    'matches the known-good digest with %i bytes and version information',
    (length, seed, size, sha) => {
      const matrix = qrMatrix(sample(length, seed));
      const bits = matrix.flat().map(Number).join('');
      expect(matrix).toHaveLength(size);
      expect(createHash('sha256').update(bits).digest('hex')).toBe(sha);
    },
  );

  it('picks the smallest version that fits', () => {
    CAPACITY.forEach((length, i) => {
      const size = 21 + 4 * i;
      expect(qrMatrix(sample(length))).toHaveLength(size);
      if (i < 9) expect(qrMatrix(sample(length + 1))).toHaveLength(size + 4);
    });
  });

  it('counts UTF-8 bytes, not characters', () => {
    // Each Bangla letter is three bytes: 4 fit in version 1, 5 do not.
    expect(qrMatrix('ক'.repeat(4))).toHaveLength(21);
    expect(qrMatrix('ক'.repeat(5))).toHaveLength(25);
  });

  it('draws finder patterns in three corners', () => {
    const finder = ['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######'];
    const art = rows(qrMatrix('https://bharaghor.example/en/listing/p-0a1b2c3d4e5f'));
    const far = art.length - 7;
    for (const [r, c] of [
      [0, 0],
      [0, far],
      [far, 0],
    ] as const) {
      expect(art.slice(r, r + 7).map((row) => row.slice(c, c + 7))).toEqual(finder);
    }
  });

  it('throws a RangeError when the text is too long', () => {
    expect(() => qrMatrix(sample(214))).toThrow(RangeError);
  });
});

describe('qrPath', () => {
  it('merges each horizontal run into one rectangle', () => {
    expect(
      qrPath([
        [true, true, false, true],
        [false, false, false, false],
        [false, true, true, true],
      ]),
    ).toBe('M0 0h2v1h-2zM3 0h1v1h-1zM1 2h3v1h-3z');
  });
});
