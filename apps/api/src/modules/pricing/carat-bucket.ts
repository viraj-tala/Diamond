// Maps an exact carat weight to the Rapaport-style weight band used for
// price lookups. Ported from the web app's utils.
const BUCKETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0.49],
  [0.5, 0.69],
  [0.7, 0.89],
  [0.9, 0.99],
  [1.0, 1.49],
  [1.5, 1.99],
  [2.0, 2.99],
  [3.0, 3.99],
  [4.0, 4.99],
  [5.0, 9.99],
  [10.0, Infinity],
];

export function caratBucket(ct: number): string {
  for (const [lo, hi] of BUCKETS) {
    if (ct >= lo && ct <= hi) {
      return hi === Infinity ? `${lo}+` : `${lo.toFixed(2)}-${hi.toFixed(2)}`;
    }
  }
  return "0.00-0.49";
}
