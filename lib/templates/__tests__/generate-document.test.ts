import { describe, it, expect } from 'vitest';
import { generateDocument } from '../generators';
import type { GeneratorInput } from '../generators';

const a3: GeneratorInput = {
  caseId: 'ACC-TEST',
  accidentDate: new Date('2026-04-09T08:00:00+08:00'),
  hasDeaths: false,
  hasInjuries: false,
  hasFire: false,
  hasHazmat: false,
  suspectedDUI: false,
  suspectedHitAndRun: false,
  vehicleCanDrive: true,
  bothPartiesAgreeToMove: true,
  hasDispute: false,
  hasTrafficSignal: false,
  hasSurveillance: false,
  hasDashcam: false,
  hasSkidMarks: false,
  vehicleTypes: ['car', 'car'],
  escalateToHuman: false,
};

describe('generateDocument', () => {
  it('blocks mediation when the case is escalated', () => {
    expect(() =>
      generateDocument('mediation_statement', { ...a3, hasInjuries: true, escalateToHuman: true }),
    ).toThrow(/調解或和解/);
  });

  it('still generates a police script for escalated cases', () => {
    const doc = generateDocument('police_report_script', {
      ...a3,
      hasInjuries: true,
      escalateToHuman: true,
    });
    expect(doc.template.id).toBe('police_report_script');
    expect(doc.sections.length).toBeGreaterThan(0);
  });
});
