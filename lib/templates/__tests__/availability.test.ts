import { describe, it, expect } from 'vitest';
import { isSettlementRestrictedTemplate, listAvailableTemplates } from '../availability';

describe('document availability', () => {
  it('blocks mediation and settlement when escalated', () => {
    expect(isSettlementRestrictedTemplate('mediation_statement')).toBe(true);
    expect(isSettlementRestrictedTemplate('settlement_checklist')).toBe(true);
    expect(isSettlementRestrictedTemplate('police_report_script')).toBe(false);

    const allowed = listAvailableTemplates({ escalateToHuman: true }).map((t) => t.id);
    expect(allowed).not.toContain('mediation_statement');
    expect(allowed).not.toContain('settlement_checklist');
    expect(allowed).toContain('police_report_script');
  });

  it('keeps mediation available for non-escalated cases', () => {
    const allowed = listAvailableTemplates({ escalateToHuman: false }).map((t) => t.id);
    expect(allowed).toContain('mediation_statement');
    expect(allowed).toContain('settlement_checklist');
  });
});
