import { describe, expect, it } from 'vitest';
import { MULTIMONS } from './roster';
import { growthScale } from './growth';

describe('growthScale', () => {
  it('fait grandir chaque multimon avec ses évolutions, du bébé plus petit que le dresseur au géant', () => {
    for (const m of MULTIMONS) {
      const sizes = m.stages.map((_, stage) => growthScale(m.id, stage));
      sizes.slice(1).forEach((s, i) => expect(s).toBeGreaterThanOrEqual(sizes[i]!));
      expect(sizes[0]).toBeLessThan(0.5);
      expect(sizes[11]).toBeGreaterThan(1);
    }
  });
});
