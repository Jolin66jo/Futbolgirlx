import { describe, expect, it } from 'vitest';
import { formatPrice } from './pricing';

describe('formatPrice', () => {
  it('preserves at least three significant digits below one FXD', () => {
    expect(formatPrice(0.096)).toBe('0.0960');
    expect(formatPrice(0.1)).toBe('0.100');
    expect(formatPrice(0.96)).toBe('0.960');
  });

  it('keeps the existing two-decimal format at or above one FXD', () => {
    expect(formatPrice(1)).toBe('1.00');
    expect(formatPrice(34.567)).toBe('34.57');
  });
});
