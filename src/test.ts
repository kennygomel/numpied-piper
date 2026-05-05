import deserialize from '@src/deserialize.ts';
import serialize from '@src/serialize.ts';
import { MAX_LEN, simpleSerialize } from '@src/shared';


function arraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;

  return true;
}

function makeRandomArray(size: number, seed: number = 42): number[] {
  let x: number = seed;
  const result: number[] = [];

  for (let i = 0; i < size; i++) {
    x = (x * 1664525 + 1013904223) >>> 0;

    result.push((x % 300) + 1);
  }

  return result;
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_: unknown, i: number): number => from + i);
}

function repeatEach(values: number[], times: number): number[] {
  const result: number[] = [];

  for (const value of values) for (let i = 0; i < times; i++) result.push(value);

  return result;
}

function sortedCopy(arr: number[]): number[] {
  return [...arr].sort((a: number, b: number) => a - b);
}


export default function (sorted?: boolean) {
  const tests: { name: string; data: number[]; }[] = [
    {
      name: 'short 1-digit',
      data: [ 1, 2, 3, 4, 5 ],
    },
    {
      name: 'short duplicates',
      data: [ 1, 1, 1, 1, 1 ],
    },
    {
      name: 'short mixed, order-sensitive',
      data: [ 1, 300, 237, 188, 42 ],
    },
    {
      name: 'same values, different order',
      data: [ 42, 188, 237, 300, 1 ],
    },
    {
      name: 'random 50',
      data: makeRandomArray(50, 42),
    },
    {
      name: 'random 100',
      data: makeRandomArray(100, 43),
    },
    {
      name: 'random 500',
      data: makeRandomArray(500, 44),
    },
    {
      name: `random ${MAX_LEN}`,
      data: makeRandomArray(MAX_LEN, 45),
    },
    {
      name: 'all 1-digit',
      data: range(1, 9),
    },
    {
      name: 'all 2-digit',
      data: range(10, 99),
    },
    {
      name: 'all 3-digit',
      data: range(100, 300),
    },
    {
      name: 'each number x3',
      data: repeatEach(range(1, 300), 3),
    },
  ];

  for (const test of tests) {
    const source: string = simpleSerialize(test.data);
    const compressed: string = serialize(test.data, sorted);
    const restored: number[] = deserialize(compressed, sorted);

    if (!arraysEqual(sorted ? test.data : sortedCopy(test.data), restored)) {
      throw new Error(`Roundtrip failed: ${test.name}`);
    }

    const ratio = source.length / compressed.length;

    if (ratio < 2) {
      throw new Error(`Compression ratio < 2: ${test.name}`);
    }

    console.log({
      name: test.name,
      source,
      compressed,
      sourceLength: source.length,
      compressedLength: compressed.length,
      compressionRatio: Number(ratio.toFixed(3)),
    });
  }
}