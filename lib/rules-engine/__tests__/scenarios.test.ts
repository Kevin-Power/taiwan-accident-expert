import { describe, it, expect } from 'vitest';
import { findMatchingScenarios } from '../scenarios';
import type { ScenarioMatchInput } from '../types';

const base: ScenarioMatchInput = {
  severity: 'A3_property_only',
  roadType: 'general',
  hasInjuries: false,
  hasDeaths: false,
  vehicleCanDrive: true,
  suspectedHitAndRun: false,
  suspectedDUI: false,
  hasDispute: false,
  vehicleTypes: ['car', 'car'],
};

function ids(input: Partial<ScenarioMatchInput> = {}) {
  return findMatchingScenarios({ ...base, ...input }).map(s => s.id);
}

describe('findMatchingScenarios', () => {
  it('matches A3 minor scratch when vehicle can drive', () => {
    expect(ids()).toContain('a3_minor_scratch');
    expect(ids()).not.toContain('a2_both_agree_move');
  });

  it('does not assume A2 both-agree when user did not agree to move', () => {
    const result = ids({
      severity: 'A2_injury',
      hasInjuries: true,
      bothPartiesAgreeToMove: false,
    });
    expect(result).toContain('a2_dispute');
    expect(result).not.toContain('a2_both_agree_move');
  });

  it('matches A2 both-agree only when user explicitly agreed and no dispute', () => {
    const result = ids({
      severity: 'A2_injury',
      hasInjuries: true,
      bothPartiesAgreeToMove: true,
      hasDispute: false,
    });
    expect(result).toContain('a2_both_agree_move');
    expect(result).not.toContain('a2_dispute');
  });

  it('prefers dispute playbook over agree-to-move', () => {
    const result = ids({
      severity: 'A2_injury',
      hasInjuries: true,
      bothPartiesAgreeToMove: true,
      hasDispute: true,
    });
    expect(result).toContain('a2_dispute');
    expect(result).not.toContain('a2_both_agree_move');
  });

  it('matches intersection when traffic signal is present', () => {
    expect(ids({ hasTrafficSignal: true })).toContain('intersection_collision');
  });

  it('matches rear-end / sideswipe only when collision type is selected', () => {
    expect(ids()).not.toContain('rear_end_collision');
    expect(ids({ collisionType: 'rear_end' })).toContain('rear_end_collision');
    expect(ids({ collisionType: 'sideswipe' })).toContain('lane_change_sideswipe');
  });

  it('matches expressway playbook for general road with speed > 60', () => {
    expect(ids({ speedLimit: 70 })).toContain('expressway_accident');
  });

  it('matches hit-and-run and DUI specials first', () => {
    const result = ids({ suspectedHitAndRun: true, suspectedDUI: true });
    expect(result[0]).toBe('hit_and_run');
    expect(result).toContain('dui_suspected');
  });
});
