import { describe, it, expect } from 'vitest';
import {
  getCompletedReminders,
  setReminderCompleted,
  isReminderCompleted,
} from '../reminder-progress';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('reminder progress', () => {
  it('marks and unmarks a reminder for one case', () => {
    const storage = memoryStorage();
    const now = new Date('2026-04-09T10:00:00+08:00');
    const done = setReminderCompleted('ACC-1', 'scene_diagram_7d', true, storage, now);
    expect(isReminderCompleted(done, 'scene_diagram_7d')).toBe(true);
    expect(getCompletedReminders('ACC-1', storage).scene_diagram_7d).toBe(now.toISOString());

    const undone = setReminderCompleted('ACC-1', 'scene_diagram_7d', false, storage);
    expect(isReminderCompleted(undone, 'scene_diagram_7d')).toBe(false);
    expect(getCompletedReminders('ACC-2', storage)).toEqual({});
  });
});
