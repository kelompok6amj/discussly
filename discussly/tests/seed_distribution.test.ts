import { describe, it, expect } from 'vitest';
import { buildFollowPlan, VIP_TARGETS } from '@/lib/seed-plan';

describe('buildFollowPlan', () => {
  it('produces a filler count that covers every VIP target', () => {
    const plan = buildFollowPlan(VIP_TARGETS);
    // Each filler follows 2-5 VIPs; total follow slots must cover targets
    const slots = Object.values(VIP_TARGETS).reduce((a, b) => a + b, 0);
    const minSlots = plan.fillerCount * 2;
    const maxSlots = plan.fillerCount * 5;
    expect(slots).toBeGreaterThanOrEqual(minSlots);
    expect(slots).toBeLessThanOrEqual(maxSlots);
  });

  it('assigns jokowi exactly 100000 followers', () => {
    expect(VIP_TARGETS['jokowi']).toBe(100000);
  });

  it('gives every filler 1-5 VIP targets (tail fillers may follow just 1)', () => {
    const plan = buildFollowPlan(VIP_TARGETS);
    const counts = Object.values(plan.perFiller).map((a: string[]) => a.length);
    expect(counts.every((n) => n >= 1 && n <= 5)).toBe(true);
  });

  it('never leaves a VIP short of its target', () => {
    const plan = buildFollowPlan(VIP_TARGETS);
    const assigned: Record<string, number> = {};
    for (const vips of Object.values(plan.perFiller)) {
      for (const v of vips) assigned[v] = (assigned[v] || 0) + 1;
    }
    for (const [vip, target] of Object.entries(VIP_TARGETS)) {
      expect(assigned[vip] || 0).toBe(target);
    }
  });
});
