// コインの a, b, c 表記（1 と同じ）。1,000 = 1.00a、1,000,000 = 1.00b … z の次は aa。
export function suffix(k: number): string {
  let s = '';
  k--;
  do {
    s = String.fromCharCode(97 + (k % 26)) + s;
    k = Math.floor(k / 26) - 1;
  } while (k >= 0);
  return s;
}

export function fmt(n: number): string {
  n = Math.floor(n);
  if (n < 1e3) return String(n);
  const k = Math.max(0, Math.floor(Math.log10(n) / 3 + 1e-9));
  const v = n / Math.pow(1e3, k);
  return v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2) + suffix(k);
}
