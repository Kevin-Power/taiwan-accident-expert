'use client';

import { useMemo } from 'react';
import { StepWizard } from '@/components/shared/step-wizard';
import { LawReferenceBadge } from '@/components/shared/law-reference-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmergencyCallBar } from '@/components/shared/emergency-call-bar';
import { triageAccident } from '@/lib/rules-engine/triage';
import type { SceneData } from './scene-wizard';

interface StepInjuryProps {
  data: SceneData;
  updateData: (updates: Partial<SceneData>) => void;
  onNext: () => void;
  onBack: () => void;
}

type SeverityChoice = 'fatal' | 'injury' | 'none';

function getSeverityChoice(data: SceneData): SeverityChoice | null {
  if (data.hasDeaths === null && data.hasInjuries === null) return null;
  if (data.hasDeaths) return 'fatal';
  if (data.hasInjuries) return 'injury';
  return 'none';
}

export function StepInjury({ data, updateData, onNext, onBack }: StepInjuryProps) {
  const severityChoice = getSeverityChoice(data);
  const hasAnswered = severityChoice !== null;

  const triageResult = useMemo(() => {
    if (!hasAnswered) return null;
    return triageAccident({
      hasDeaths: data.hasDeaths ?? false,
      hasInjuries: data.hasInjuries ?? false,
      vehicleCount: 2,
      hasFire: data.hasFire,
      hasHazmat: data.hasHazmat,
      suspectedDUI: data.suspectedDUI,
      suspectedHitAndRun: data.suspectedHitAndRun,
      hasMinor: data.hasMinor,
      hasForeignNational: data.hasForeignNational,
    });
  }, [hasAnswered, data.hasDeaths, data.hasInjuries, data.hasFire, data.hasHazmat, data.suspectedDUI, data.suspectedHitAndRun, data.hasMinor, data.hasForeignNational]);

  function selectSeverity(choice: SeverityChoice) {
    updateData({
      hasDeaths: choice === 'fatal',
      hasInjuries: choice === 'injury',
    });
  }

  const riskColorMap: Record<string, string> = {
    critical: 'border-red-500 bg-red-50 dark:bg-red-950/20',
    high: 'border-orange-500 bg-orange-50 dark:bg-orange-950/20',
    medium: 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20',
    low: 'border-green-500 bg-green-50 dark:bg-green-950/20',
  };

  const alertColorClass = triageResult
    ? (riskColorMap[triageResult.riskLevel] ?? riskColorMap.medium)
    : '';

  return (
    <StepWizard
      currentStep={2}
      totalSteps={6}
      stepTitle="傷亡確認"
      onNext={onNext}
      onBack={onBack}
      nextDisabled={!hasAnswered || data.vehicleTypes.length === 0}
      nextLabel={data.hasDeaths ? '進入安全保全流程' : '下一步'}
    >
      <div className="space-y-6">
        {/* Emergency call bar — always visible at the top */}
        <EmergencyCallBar />

        {/* Three big severity buttons */}
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">事故傷亡情況</h2>
          <p className="text-base text-muted-foreground">請選擇一項（必填）</p>
          <button
            type="button"
            onClick={() => selectSeverity('fatal')}
            className={`w-full rounded-xl border-2 p-5 min-h-[72px] text-left transition-all ${
              severityChoice === 'fatal'
                ? 'border-red-500 bg-red-50 dark:bg-red-950/30'
                : 'border-muted hover:border-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔴</span>
              <div>
                <p className="font-bold text-base text-red-700 dark:text-red-400">有人死亡（A1）</p>
                <p className="text-base text-muted-foreground">事故造成人員死亡</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectSeverity('injury')}
            className={`w-full rounded-xl border-2 p-5 min-h-[72px] text-left transition-all ${
              severityChoice === 'injury'
                ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30'
                : 'border-muted hover:border-yellow-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🟡</span>
              <div>
                <p className="font-bold text-base text-yellow-700 dark:text-yellow-400">有人受傷（A2）</p>
                <p className="text-base text-muted-foreground">事故造成人員受傷</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectSeverity('none')}
            className={`w-full rounded-xl border-2 p-5 min-h-[72px] text-left transition-all ${
              severityChoice === 'none'
                ? 'border-green-500 bg-green-50 dark:bg-green-950/30'
                : 'border-muted hover:border-green-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🟢</span>
              <div>
                <p className="font-bold text-base text-green-700 dark:text-green-400">無人傷亡（A3）</p>
                <p className="text-base text-muted-foreground">僅財物損失</p>
              </div>
            </div>
          </button>
        </div>

        {/* Involved party types */}
        <Card className="shadow-sm rounded-xl">
          <CardContent className="pt-4 space-y-4">
            <div>
              <h3 className="font-semibold text-base">事故涉及哪些人/車？</h3>
              <p className="text-sm text-muted-foreground">可複選（影響蒐證重點與情境指引）</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { type: 'car' as const, emoji: '🚗', label: '汽車' },
                { type: 'motorcycle' as const, emoji: '🏍️', label: '機車' },
                { type: 'bicycle' as const, emoji: '🚲', label: '腳踏車' },
                { type: 'pedestrian' as const, emoji: '🚶', label: '行人' },
                { type: 'truck' as const, emoji: '🚚', label: '貨車' },
                { type: 'bus' as const, emoji: '🚌', label: '公車' },
              ].map(({ type, emoji, label }) => {
                const count = data.vehicleTypes.filter(t => t === type).length;
                const selected = count > 0;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      if (count === 0) {
                        // Add one
                        updateData({ vehicleTypes: [...data.vehicleTypes, type] });
                      } else if (count >= 2) {
                        // Remove all of this type
                        updateData({ vehicleTypes: data.vehicleTypes.filter(t => t !== type) });
                      } else {
                        // Add another (count===1)
                        updateData({ vehicleTypes: [...data.vehicleTypes, type] });
                      }
                    }}
                    className={`rounded-lg border-2 p-3 text-left transition-all ${
                      selected
                        ? 'border-primary bg-primary/10'
                        : 'border-muted hover:border-primary/40'
                    }`}
                  >
                    <span className="text-2xl mr-2">{emoji}</span>
                    <span className="text-base font-medium">{label}</span>
                    {count > 1 && <span className="ml-1 text-sm text-primary font-bold">×{count}</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">點擊增加，再點清除</p>
          </CardContent>
        </Card>

        {/* Special flags */}
        <Card className="shadow-sm rounded-xl">
          <CardContent className="pt-4">
            <h3 className="font-semibold text-base mb-3">特殊狀況（選填）</h3>
            <div className="space-y-2">
              {[
                { key: 'hasMinor' as const, label: '有未成年人涉案' },
                { key: 'hasForeignNational' as const, label: '有外籍人士涉案' },
              ].map(item => (
                <label key={item.key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!data[item.key]}
                    onChange={e => updateData({ [item.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-input"
                  />
                  <span className="text-base">{item.label}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Additional risk flags */}
        <Card className="shadow-sm rounded-xl">
          <CardContent className="pt-4">
            <h3 className="font-semibold text-base mb-3">其他風險因素（選填）</h3>
            <div className="space-y-2">
              {[
                { key: 'hasFire' as const, label: '現場起火' },
                { key: 'hasHazmat' as const, label: '危險物品外洩' },
                { key: 'suspectedDUI' as const, label: '疑似酒駕' },
                { key: 'suspectedHitAndRun' as const, label: '疑似肇事逃逸' },
              ].map(item => (
                <label key={item.key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data[item.key]}
                    onChange={e => updateData({ [item.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-input"
                  />
                  <span className="text-base">{item.label}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Triage result — only shown once user has picked a severity */}
        {triageResult && (
          <div className={`rounded-xl border-2 p-4 space-y-3 ${alertColorClass}`}>
            <p className="font-semibold text-base">{triageResult.explanation}</p>

            {/* Emergency call buttons */}
            {((data.hasDeaths ?? false) || (data.hasInjuries ?? false) || data.hasFire || data.hasHazmat) && (
              <div className="flex gap-2">
                {((data.hasDeaths ?? false) || (data.hasInjuries ?? false) || data.hasFire) && (
                  <a href="tel:119" className="flex-1">
                    <Button variant="destructive" className="w-full">
                      撥打 119 急救
                    </Button>
                  </a>
                )}
                <a href="tel:110" className="flex-1">
                  <Button variant="outline" className="w-full border-red-400 text-red-700 hover:bg-red-50">
                    撥打 110 報警
                  </Button>
                </a>
              </div>
            )}

            {triageResult.warnings.map((w, i) => (
              <Alert key={i} variant="destructive">
                <AlertDescription>{w}</AlertDescription>
              </Alert>
            ))}

            {triageResult.escalateReason && (
              <Alert className="border-purple-500 bg-purple-50 dark:bg-purple-950/20">
                <AlertDescription className="text-purple-800 dark:text-purple-200">
                  {triageResult.escalateReason}
                </AlertDescription>
              </Alert>
            )}

            {data.hasDeaths && (
              <Alert className="border-red-600 bg-red-50 dark:bg-red-950/20">
                <AlertDescription className="text-red-800 dark:text-red-200 text-base font-semibold">
                  死亡事故現場必須完整保留。下一步將略過移車判斷，只保留安全、蒐證與報警指引，且不會產生調解或和解文件。
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Law references */}
        {triageResult && (
          <div className="flex flex-wrap gap-2">
            {triageResult.lawReferences.map((ref, i) => (
              <LawReferenceBadge key={i} reference={ref} />
            ))}
          </div>
        )}
      </div>
    </StepWizard>
  );
}
