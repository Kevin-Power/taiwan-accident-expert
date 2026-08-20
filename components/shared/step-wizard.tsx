'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LEGAL_DISCLAIMER } from '@/lib/rules-engine/constants';

interface StepWizardProps {
  currentStep: number;
  totalSteps: number;
  stepTitle: string;
  children: ReactNode;
  onNext: () => void;
  onBack?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  showBack?: boolean;
}

export function StepWizard({
  currentStep, totalSteps, stepTitle, children, onNext, onBack,
  nextLabel = '下一步', nextDisabled = false, showBack = true,
}: StepWizardProps) {
  const progress = ((currentStep) / totalSteps) * 100;

  return (
    <div className="scene-outdoor dark flex flex-col min-h-[100dvh] bg-background text-foreground">
      <div className="sticky top-0 z-10 bg-background/95 border-b border-border backdrop-blur-sm">
        <div className="max-w-lg mx-auto w-full px-5 py-2">
          <div className="flex items-center justify-between mb-1">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
              ← 首頁
            </Link>
            <span className="text-base font-medium text-muted-foreground">步驟 {currentStep}/{totalSteps}</span>
            <span className="text-base text-muted-foreground">{stepTitle}</span>
          </div>
          <Progress value={progress} className="h-2.5" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto w-full px-5 py-8">
          {children}
        </div>
      </div>

      <div className="sticky bottom-0 bg-background/95 border-t border-border backdrop-blur-sm">
        <p className="max-w-lg mx-auto w-full px-5 pt-2 text-[11px] leading-snug text-muted-foreground">
          {LEGAL_DISCLAIMER.text}
        </p>
        <div className="max-w-lg mx-auto w-full px-5 py-4 flex gap-3">
          {showBack && currentStep > 1 && onBack && (
            <Button variant="outline" onClick={onBack} className="flex-1 h-14 text-lg">
              上一步
            </Button>
          )}
          <Button onClick={onNext} disabled={nextDisabled} className="flex-1 h-14 text-xl font-semibold">
            {nextLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
