import { describe, it, expect } from 'vitest';
import { buildCasePackZip } from '../case-pack';
import type { CaseRecord } from '@/lib/cases/types';

const sample: CaseRecord = {
  id: 'ACC-20260409-TEST',
  status: 'on_scene',
  severity: 'A3_property_only',
  riskFlags: {},
  accidentDate: '2026-04-09T08:00:00.000Z',
  parties: [],
  witnesses: [],
  vehicleTypes: ['car', 'car'],
  hasTrafficSignal: false,
  hasSurveillance: false,
  hasDashcam: false,
  hasSkidMarks: false,
  policeArrived: true,
  createdAt: '2026-04-09T08:00:00.000Z',
  updatedAt: '2026-04-09T08:00:00.000Z',
};

describe('buildCasePackZip', () => {
  it('builds a zip blob for a guest case', async () => {
    const blob = await buildCasePackZip({
      caseRecord: sample,
      evidence: [],
      completedReminders: { registration_form: '2026-04-09T09:00:00.000Z' },
    });
    expect(blob.size).toBeGreaterThan(100);
    expect(blob.type).toBe('application/zip');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('case.json');
    expect(text).toContain('ACC-20260409-TEST');
  });
});
