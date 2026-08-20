import type { CaseRecord } from '@/lib/cases/types';
import type { ReminderProgressMap } from '@/lib/cases/reminder-progress';
import { caseToSessionPayload, sessionPayloadToGeneratorInput } from '@/lib/cases/session-payload';
import type { StoredEvidence } from '@/lib/evidence/storage';
import { calculateDeadlines } from '@/lib/rules-engine/deadlines';
import { LEGAL_DISCLAIMER } from '@/lib/rules-engine/constants';
import { listAvailableTemplates } from '@/lib/templates/availability';
import { generateDocument, isGeneratorAvailable } from '@/lib/templates/generators';
import { blobToUint8Array, buildZip } from './zip-store';

export async function buildCasePackZip(options: {
  caseRecord: CaseRecord;
  evidence: StoredEvidence[];
  completedReminders?: ReminderProgressMap;
}): Promise<Blob> {
  const { caseRecord, evidence, completedReminders = {} } = options;
  const payload = caseToSessionPayload(caseRecord);
  const input = sessionPayloadToGeneratorInput(payload);
  const deadlines = calculateDeadlines({
    accidentDate: new Date(caseRecord.accidentDate),
    severity: caseRecord.severity,
    policeArrived: caseRecord.policeArrived,
  });

  const entries: { name: string; data: Uint8Array }[] = [];
  const encoder = new TextEncoder();

  entries.push({
    name: 'case.json',
    data: encoder.encode(JSON.stringify({
      case: caseRecord,
      session: payload,
      completedReminders,
      exportedAt: new Date().toISOString(),
      disclaimer: LEGAL_DISCLAIMER.text,
    }, null, 2)),
  });

  entries.push({
    name: 'reminders.json',
    data: encoder.encode(JSON.stringify({
      reminders: deadlines.reminders.map((r) => ({
        type: r.type,
        dueDate: r.dueDate,
        daysRemaining: r.daysRemaining,
        urgency: r.urgency,
        description: r.description,
        completedAt: completedReminders[r.type] ?? null,
      })),
    }, null, 2)),
  });

  const templates = listAvailableTemplates({
    escalateToHuman: payload.escalateToHuman,
  });
  for (const template of templates) {
    if (!isGeneratorAvailable(template.id)) continue;
    try {
      const doc = generateDocument(template.id, input);
      const text = [
        `【${doc.template.name}】`,
        `案件編號：${doc.caseId}`,
        `生成時間：${doc.generatedAt.toLocaleString('zh-TW')}`,
        '',
        ...doc.sections.map((s) => `## ${s.title}\n${s.content}`),
        '',
        '─────────────────',
        doc.disclaimer,
      ].join('\n');
      entries.push({
        name: `documents/${template.id}.txt`,
        data: encoder.encode(text),
      });
    } catch {
      // skip blocked or failed generators
    }
  }

  const evidenceIndex = evidence.map((ev) => ({
    id: ev.id,
    category: ev.category,
    filename: ev.filename,
    mimeType: ev.mimeType,
    size: ev.size,
    hash: ev.hash,
    capturedAt: ev.capturedAt,
    zipPath: `evidence/${ev.category}/${safeFilename(ev.filename, ev.id)}`,
  }));
  entries.push({
    name: 'evidence/index.json',
    data: encoder.encode(JSON.stringify(evidenceIndex, null, 2)),
  });

  for (const ev of evidence) {
    entries.push({
      name: `evidence/${ev.category}/${safeFilename(ev.filename, ev.id)}`,
      data: await blobToUint8Array(ev.blob),
    });
  }

  const zip = buildZip(entries);
  const copy = new Uint8Array(zip.byteLength);
  copy.set(zip);
  return new Blob([copy], { type: 'application/zip' });
}

function safeFilename(name: string, fallbackId: string): string {
  const cleaned = name.replace(/[/\\?%*:|"<>]/g, '_').trim();
  return cleaned || `${fallbackId}.bin`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
