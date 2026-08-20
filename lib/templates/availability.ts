import { DOCUMENT_TEMPLATES } from './all-templates';
import type { DocumentTemplate } from './types';

/**
 * High-risk cases must not generate mediation / settlement documents.
 * Spec: "System will NOT generate mediation statements or settlement-related
 * documents when escalated."
 */
export const ESCALATION_BLOCKED_TEMPLATE_IDS = [
  'mediation_statement',
  'settlement_checklist',
] as const;

export function isSettlementRestrictedTemplate(templateId: string): boolean {
  return (ESCALATION_BLOCKED_TEMPLATE_IDS as readonly string[]).includes(templateId);
}

export function listAvailableTemplates(options: {
  escalateToHuman?: boolean;
  priorities?: Array<DocumentTemplate['priority']>;
} = {}): DocumentTemplate[] {
  const priorities = options.priorities ?? ['P0', 'P1'];
  return DOCUMENT_TEMPLATES.filter((t) => {
    if (!priorities.includes(t.priority)) return false;
    if (options.escalateToHuman && isSettlementRestrictedTemplate(t.id)) return false;
    return true;
  });
}
