/**
 * Local reminder completion. Statutory deadlines stay computed; this only
 * records that the user marked a reminder done on this device.
 */

export type ReminderProgressMap = Record<string, string>;

const STORAGE_KEY = 'accident_expert_reminder_progress';

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readAll(storage: StorageLike | null): Record<string, ReminderProgressMap> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, ReminderProgressMap>;
  } catch {
    return {};
  }
}

function writeAll(storage: StorageLike | null, all: Record<string, ReminderProgressMap>): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // quota / private mode
  }
}

export function getCompletedReminders(
  caseId: string,
  storage: StorageLike | null = defaultStorage(),
): ReminderProgressMap {
  return { ...(readAll(storage)[caseId] || {}) };
}

export function setReminderCompleted(
  caseId: string,
  reminderType: string,
  completed: boolean,
  storage: StorageLike | null = defaultStorage(),
  now: Date = new Date(),
): ReminderProgressMap {
  const all = readAll(storage);
  const current = { ...(all[caseId] || {}) };
  if (completed) {
    current[reminderType] = now.toISOString();
  } else {
    delete current[reminderType];
  }
  all[caseId] = current;
  writeAll(storage, all);
  return current;
}

export function isReminderCompleted(
  progress: ReminderProgressMap,
  reminderType: string,
): boolean {
  return Boolean(progress[reminderType]);
}
