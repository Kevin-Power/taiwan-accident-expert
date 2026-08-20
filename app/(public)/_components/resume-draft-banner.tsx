'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { loadWizardDraft, clearWizardDraft } from '@/lib/cases/wizard-draft';

export function ResumeDraftBanner() {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    const draft = loadWizardDraft();
    if (draft) setStep(draft.step);
  }, []);

  if (step === null) return null;

  return (
    <div className="w-full max-w-md rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-4 text-amber-950">
      <p className="text-base font-bold">你有一份未完成的現場紀錄</p>
      <p className="mt-1 text-sm">停在第 {step} 步。重整或離開頁面不會遺失剛才填的內容。</p>
      <div className="mt-3 flex gap-2">
        <Link href="/scene" className="flex-1">
          <Button className="w-full h-12 text-base font-semibold bg-amber-600 hover:bg-amber-700">
            繼續未完成的案件
          </Button>
        </Link>
        <Button
          type="button"
          variant="outline"
          className="h-12"
          onClick={() => {
            clearWizardDraft();
            setStep(null);
          }}
        >
          放棄
        </Button>
      </div>
    </div>
  );
}
