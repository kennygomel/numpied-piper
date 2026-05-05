import {
  ALPHABET,
  BASE,
  countSuffix,
  multisetCount,
  rankSequence,
  simpleSerialize,
  triplesForCsvLength
} from '@src/shared';


function assertInput(arr: number[]) {
  if (arr.length < 5 || arr.length > 1000) throw new Error('Array length must be from 5 to 1000');

  for (const x of arr) if (!Number.isInteger(x) || x < 1 || x > 300) throw new Error('Every value must be an integer from 1 to 300');
}

function countRange(arr: number[], from: number, to: number): number[] {
  const counts = new Array(to - from + 1).fill(0);

  for (const x of arr) if (x >= from && x <= to) counts[x - from]++;

  return counts;
}

function encodeBigInt(num: bigint): string {
  if (num === 0n) return '';

  let result: string = '';

  while (num > 0n) {
    const digit: number = Number(num % BASE);

    result = ALPHABET[digit] + result;

    num /= BASE;
  }

  return result;
}

function encodeFixed2(num: number): string {
  if (num < 0 || num >= 94 * 94) throw new Error('Number does not fit into 2 base94 chars');

  return ALPHABET[Math.floor(num / 94)]! + ALPHABET[num % 94]!;
}

function rankCounts(counts: number[]): bigint {
  const m: number = counts.length;
  let remaining: number = counts.reduce((sum: number, x: number) => sum + x, 0);
  let rank: bigint = 0n;

  for (let i = 0; i < m - 1; i++) {
    const currentCount: number = counts[i]!;
    const restSlots = m - i - 1;

    for (let x = 0; x < currentCount; x++) rank += multisetCount(restSlots, remaining - x);

    remaining -= currentCount;
  }

  return rank;
}

function simpleCsvLength(arr: number[]): number {
  return arr.reduce((sum: number, x: number) => sum + String(x).length, 0) + arr.length - 1;
}

function encodeFixedBase94(num: bigint, length: number): string {
  let result = '';

  for (let i: number = 0; i < length; i++) {
    const digit: number = Number(num % BASE);

    result = ALPHABET[digit] + result;

    num /= BASE;
  }

  if (num !== 0n) throw new Error('Number does not fit into requested length');

  return result;
}

function powBase(exp: number): bigint {
  let result: bigint = 1n;

  for (let i: number = 0; i < exp; i++) result *= BASE;

  return result;
}

function simpleLength(arr: number[]): number {
  return simpleSerialize(arr).length;
}

function serializeSorted(arr: number[]): string {
  const csvLen: number = simpleLength(arr);
  const compressedLen: number = Math.floor(csvLen / 2);
  const totalWeight: number = csvLen + 1;
  const firstWeightInBucket: number = 2 * compressedLen + 1;
  let rank: bigint = 0n;

  if (totalWeight === firstWeightInBucket + 1) {
    rank += countSuffix(firstWeightInBucket, 0);
  } else if (totalWeight !== firstWeightInBucket) {
    throw new Error('Unexpected bucket state');
  }

  rank += rankSequence(arr, totalWeight);

  const capacity = powBase(compressedLen);

  if (rank >= capacity) {
    throw new Error('Internal error: rank does not fit');
  }

  return encodeFixedBase94(rank, compressedLen);
}

function serializeUnsorted(arr: number[]): string {
  const S: number = simpleCsvLength(arr);

  const counts1: number[] = countRange(arr, 1, 9);
  const counts2: number[] = countRange(arr, 10, 99);
  const counts3: number[] = countRange(arr, 100, 300);

  const c1: number = counts1.reduce((a: number, b: number) => a + b, 0);
  const c2: number = counts2.reduce((a: number, b: number) => a + b, 0);
  const c3: number = counts3.reduce((a: number, b: number) => a + b, 0);

  let rank: bigint = 0n;

  for (const [ a, b, c ] of triplesForCsvLength(S)) {
    const blockSize: bigint =
      multisetCount(9, a!) *
      multisetCount(90, b!) *
      multisetCount(201, c!);

    if (a === c1 && b === c2 && c === c3) {
      const r1: bigint = rankCounts(counts1);
      const r2: bigint = rankCounts(counts2);
      const r3: bigint = rankCounts(counts3);

      const localRank: bigint =
        (r1 * multisetCount(90, c2) + r2) *
        multisetCount(201, c3) +
        r3;

      rank += localRank;

      return encodeFixed2(S) + encodeBigInt(rank);
    }

    rank += blockSize;
  }

  throw new Error('Could not serialize input');
}


export default function (arr: number[], sorted?: boolean): string {
  assertInput(arr);

  return sorted ? serializeSorted(arr) : serializeUnsorted(arr);
}