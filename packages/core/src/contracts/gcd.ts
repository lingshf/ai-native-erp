// Backlog 41: the exact layers' one greatest common divisor. The web build copies it into each
// importing chunk (CHUNK-01), so a route that reduces a fraction loads no shared chunk for it.

/** The greatest common divisor, never negative; gcd(0, 0) is 0. */
export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
