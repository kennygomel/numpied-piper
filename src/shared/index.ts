export const ALPHABET: string = Array.from({ length: 94 }, (_: unknown, i: number) => String.fromCharCode(33 + i)).join('');
export const BASE: bigint = BigInt(ALPHABET.length);

export const MAX_LEN = 1000;
export const MIN_LEN = 5;

const memo: Map<string, bigint> = new Map<string, bigint>();
const combCache: Map<string, bigint> = new Map();
const multisetCache: Map<string, bigint> = new Map();

function key(rem: number, used: number): string {
  return `${rem}|${used}`;
}

function comb(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;

  k = Math.min(k, n - k);

  const key: string = `${n},${k}`;

  if (combCache.has(key)) return combCache.get(key)!;

  let result: bigint = 1n;

  for (let i = 1; i <= k; i++) result = (result * BigInt(n - k + i)) / BigInt(i);

  combCache.set(key, result);

  return result;
}


export function simpleSerialize(arr: number[]) {
  return arr.join(',');
}

export function multisetCount(m: number, k: number): bigint {
  const key: string = `${m},${k}`;

  if (multisetCache.has(key)) return multisetCache.get(key)!;

  const result: bigint = comb(m + k - 1, k);

  multisetCache.set(key, result);

  return result;
}

export function* triplesForCsvLength(S: number) {
  const target: number = S + 1;

  for (let c1: number = 0; c1 <= Math.min(MAX_LEN, Math.floor(target / 2)); c1++) {
    const rest = target - 2 * c1;
    let c2 = (3 * rest) % 4;
    const maxC2 = Math.min(MAX_LEN - c1, Math.floor(rest / 3));

    for (; c2 <= maxC2; c2 += 4) {
      const c3 = (rest - 3 * c2) / 4;
      const total = c1 + c2 + c3;

      if (total >= MIN_LEN && total <= MAX_LEN) yield [ c1, c2, c3 ];
    }
  }
}

export function countSuffix(rem: number, used: number): bigint {
  const rootKey = key(rem, used);

  if (memo.has(rootKey)) return memo.get(rootKey)!;

  const stack: [ number, number, boolean ][] = [ [ rem, used, false ] ];

  while (stack.length) {
    const [ r, u, expanded ]: [ number, number, boolean ] = stack.pop()!;
    const k: string = key(r!, u);

    if (memo.has(k)) continue;

    if (r === 0) {
      memo.set(k, u >= MIN_LEN && u <= MAX_LEN ? 1n : 0n);
      continue;
    }

    if (r < 0 || u >= MAX_LEN) {
      memo.set(k, 0n);
      continue;
    }

    const minItems: number = Math.max(0, MIN_LEN - u);
    const maxItems: number = MAX_LEN - u;

    if (r < 2 * minItems || r > 4 * maxItems) {
      memo.set(k, 0n);
      continue;
    }

    if (!expanded) {
      stack.push([ r, u, true ]);
      stack.push([ r - 2, u + 1, false ]);
      stack.push([ r - 3, u + 1, false ]);
      stack.push([ r - 4, u + 1, false ]);
      continue;
    }

    const c1: bigint = memo.get(key(r - 2, u + 1)) ?? 0n;
    const c2: bigint = memo.get(key(r - 3, u + 1)) ?? 0n;
    const c3: bigint = memo.get(key(r - 4, u + 1)) ?? 0n;

    memo.set(k, 9n * c1 + 90n * c2 + 201n * c3);
  }

  return memo.get(rootKey)!;
}

export function rankSequence(arr: number[], totalWeight: number): bigint {
  let rank: bigint = 0n;
  let rem: number = totalWeight;
  let used: number = 0;

  for (const x of arr) {
    const c1: bigint = countSuffix(rem - 2, used + 1);
    const c2: bigint = countSuffix(rem - 3, used + 1);
    const c3: bigint = countSuffix(rem - 4, used + 1);

    if (x <= 9) {
      rank += BigInt(x - 1) * c1;
      rem -= 2;
    } else if (x <= 99) {
      rank += 9n * c1;
      rank += BigInt(x - 10) * c2;
      rem -= 3;
    } else {
      rank += 9n * c1;
      rank += 90n * c2;
      rank += BigInt(x - 100) * c3;
      rem -= 4;
    }

    used++;
  }

  if (rem !== 0 || used < MIN_LEN || used > MAX_LEN) throw new Error('Invalid sequence rank state');

  return rank;
}