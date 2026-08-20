/**
 * Mid-wizard autosave. Scene flow used to live only in React state, so a
 * refresh or accidental back-nav lost everything. Drafts stay in localStorage
 * until Step 6 successfully creates a case.
 */

const DRAFT_KEY = 'accident_expert_wizard_draft';

export interface WizardDraft<T = unknown> {
  step: number;
  data: T;
  savedAt: string;
}

export function saveWizardDraft<T>(step: number, data: T): void {
  if (typeof window === 'undefined') return;
  if (step >= 6) return;
  try {
    const draft: WizardDraft<T> = {
      step,
      data,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // private mode / quota
  }
}

export function loadWizardDraft<T = unknown>(): WizardDraft<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WizardDraft<T>;
    if (!parsed || typeof parsed.step !== 'number' || !parsed.data) return null;
    if (parsed.step < 1 || parsed.step > 5) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearWizardDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function hasWizardDraft(): boolean {
  return loadWizardDraft() !== null;
}
