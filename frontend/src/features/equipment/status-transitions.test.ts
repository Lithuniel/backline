import { describe, expect, test } from 'vitest';
import { manualTargets } from '@/features/equipment/status-transitions';

describe('manualTargets', () => {
  test.each([
    ['OWNED', ['STOLEN', 'LOST']],
    ['STOLEN', ['OWNED']],
    ['LOST', ['OWNED']],
    ['SOLD', []],
    ['EXCHANGED', []],
    ['GIFTED', []],
  ] as const)('It offers %s → %j', (status, targets) => {
    expect(manualTargets(status)).toEqual(targets);
  });
});
