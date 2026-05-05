import { ALPHABET, BASE, countSuffix, MAX_LEN, MIN_LEN, multisetCount, triplesForCsvLength } from '@src/shared';


const CHAR_TO_VAL: Map<string, number> = new Map(
  Array.from(ALPHABET).map((ch: string, i: number) => [ ch, i ])
);

function decodeBigInt(str: string): bigint {
  let result = 0n;

  for (const ch of str) {
    const value: number | undefined = CHAR_TO_VAL.get(ch);

    if (value === undefined) throw new Error(`Invalid char in serialized string: ${ch}`);

    result = result * BASE + BigInt(value);
  }

  return result;
}

function decodeFixed2(str: string): number {
  if (str.length < 2) throw new Error('Serialized string is too short');

  return CHAR_TO_VAL.get(str[0]!)! * 94 + CHAR_TO_VAL.get(str[1]!)!;
}

function unrankCounts(m: number, total: number, rank: bigint) {
  const counts = [];
  let remaining = total;

  for (let i = 0; i < m - 1; i++) {
    const restSlots = m - i - 1;
    let x = 0;

    while (true) {
      const block = multisetCount(restSlots, remaining - x);

      if (rank < block) {
        counts.push(x);
        remaining -= x;
        break;
      }

      rank -= block;

      x++;
    }
  }

  counts.push(remaining);

  return counts;
}

function decodeBase94(str: string): bigint {
  let result: bigint = 0n;

  for (const ch of str) {
    const code: number = ch.charCodeAt(0);
    const value: number = code - 33;

    if (value < 0 || value >= 94) throw new Error('Serialized string contains non-printable ASCII');

    result = result * BASE + BigInt(value);
  }

  return result;
}

function unrankSequence(totalWeight: number, rank: bigint): number[] {
  const result: number[] = [];

  let rem: number = totalWeight;
  let used: number = 0;

  while (true) {
    if (rem === 0) {
      if (used >= MIN_LEN && used <= MAX_LEN) return result;

      throw new Error('Invalid serialized value');
    }

    const c1: bigint = countSuffix(rem - 2, used + 1);
    const block1: bigint = 9n * c1;

    if (c1 > 0n && rank < block1) {
      const idx: number = Number(rank / c1);
      rank %= c1;

      result.push(1 + idx);
      rem -= 2;
      used++;
      continue;
    }

    rank -= block1;

    const c2: bigint = countSuffix(rem - 3, used + 1);
    const block2: bigint = 90n * c2;

    if (c2 > 0n && rank < block2) {
      const idx: number = Number(rank / c2);
      rank %= c2;

      result.push(10 + idx);
      rem -= 3;
      used++;
      continue;
    }

    rank -= block2;

    const c3: bigint = countSuffix(rem - 4, used + 1);
    const block3: bigint = 201n * c3;

    if (c3 > 0n && rank < block3) {
      const idx: number = Number(rank / c3);
      rank %= c3;

      result.push(100 + idx);
      rem -= 4;
      used++;
      continue;
    }

    throw new Error('Invalid serialized value');
  }
}

function deserializeSorted(str: string): number[] {
  const compressedLen: number = str.length;
  let rank: bigint = decodeBase94(str);

  const firstWeightInBucket: number = 2 * compressedLen + 1;

  const firstBucketSize: bigint = countSuffix(firstWeightInBucket, 0);

  if (rank < firstBucketSize) {
    return unrankSequence(firstWeightInBucket, rank);
  }

  rank -= firstBucketSize;

  const secondWeightInBucket: number = firstWeightInBucket + 1;
  const secondBucketSize: bigint = countSuffix(secondWeightInBucket, 0);

  if (rank < secondBucketSize) {
    return unrankSequence(secondWeightInBucket, rank);
  }

  throw new Error('Invalid serialized string');
}

function deserializeUnsorted(str: string): number[] {
  const S = decodeFixed2(str.slice(0, 2));
  let rank = decodeBigInt(str.slice(2));

  for (const [ c1, c2, c3 ] of triplesForCsvLength(S)) {
    const n1: bigint = multisetCount(9, c1!);
    const n2: bigint = multisetCount(90, c2!);
    const n3: bigint = multisetCount(201, c3!);

    const blockSize: bigint = n1 * n2 * n3;

    if (rank >= blockSize) {
      rank -= blockSize;
      continue;
    }

    const r1: bigint = rank / (n2 * n3);
    const rem1: bigint = rank % (n2 * n3);

    const r2: bigint = rem1 / n3;
    const r3: bigint = rem1 % n3;

    const counts1: number[] = unrankCounts(9, c1!, r1);
    const counts2: number[] = unrankCounts(90, c2!, r2);
    const counts3: number[] = unrankCounts(201, c3!, r3);

    const result: number[] = [];

    for (let i = 0; i < counts1.length; i++) for (let j = 0; j < counts1[i]!; j++) result.push(i + 1);
    for (let i = 0; i < counts2.length; i++) for (let j = 0; j < counts2[i]!; j++) result.push(i + 10);
    for (let i = 0; i < counts3.length; i++) for (let j = 0; j < counts3[i]!; j++) result.push(i + 100);

    return result;
  }

  throw new Error('Invalid serialized string');
}


export default function (str: string, sorted?: boolean): number[] {
  return sorted ? deserializeSorted(str) : deserializeUnsorted(str);
}