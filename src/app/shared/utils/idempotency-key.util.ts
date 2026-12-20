export function generateIdempotencyKey(prefix = 'sakuin'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomBytes = new Uint8Array(16);
  crypto.getRandomValues(randomBytes);
  const randomHex = Array.from(randomBytes, (byteValue) =>
    byteValue.toString(16).padStart(2, '0'),
  ).join('');
  return `${prefix}-${randomHex}`;
}
