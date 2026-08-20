'use client';

import { useState, useMemo, useEffect } from 'react';
import { StepWizard } from '@/components/shared/step-wizard';
import { LawReferenceBadge } from '@/components/shared/law-reference-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { generateEvidenceChecklist } from '@/lib/rules-engine/evidence-checklist';
import { findMatchingScenarios } from '@/lib/rules-engine/scenarios';
import { saveEvidence, listEvidenceByCase, deleteEvidence, type StoredEvidence } from '@/lib/evidence/storage';
import type { CollisionType } from '@/lib/rules-engine/types';
import type { SceneData } from './scene-wizard';

const COLLISION_TYPES: { value: CollisionType; label: string }[] = [
  { value: 'rear_end', label: '追撞' },
  { value: 'sideswipe', label: '變換車道擦撞' },
  { value: 'intersection', label: '路口碰撞' },
  { value: 'other', label: '其他 / 不確定' },
];

interface StepEvidenceProps {
  data: SceneData;
  updateData: (updates: Partial<SceneData>) => void;
  onNext: () => void;
  onBack: () => void;
}

const CONDITION_TOGGLES: { key: keyof Pick<SceneData, 'hasTrafficSignal' | 'hasSurveillance' | 'hasDashcam' | 'hasSkidMarks'>; label: string }[] = [
  { key: 'hasTrafficSignal', label: '現場有交通號誌' },
  { key: 'hasSurveillance', label: '附近有監視器' },
  { key: 'hasDashcam', label: '有行車記錄器' },
  { key: 'hasSkidMarks', label: '有煞車痕跡' },
];

export function StepEvidence({ data, updateData, onNext, onBack }: StepEvidenceProps) {
  const [evidence, setEvidence] = useState<Record<string, StoredEvidence[]>>({});
  const [injuryConsent, setInjuryConsent] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [skipRequired, setSkipRequired] = useState(false);
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);

  const checklist = useMemo(() => {
    return generateEvidenceChecklist({
      roadType: data.roadType ?? 'general',
      vehicleTypes: data.vehicleTypes,
      hasTrafficSignal: data.hasTrafficSignal,
      hasSurveillance: data.hasSurveillance,
      hasDashcam: data.hasDashcam,
      hasSkidMarks: data.hasSkidMarks,
      weather: data.weather ?? 'clear',
      isNight: data.weather === 'night',
      hasInjuries: data.hasInjuries ?? false,
    });
  }, [data.roadType, data.vehicleTypes, data.hasTrafficSignal, data.hasSurveillance, data.hasDashcam, data.hasSkidMarks, data.weather, data.hasInjuries]);

  const matchedScenarios = useMemo(() => findMatchingScenarios({
    severity: data.hasDeaths ? 'A1_fatal' : data.hasInjuries ? 'A2_injury' : 'A3_property_only',
    roadType: data.roadType,
    speedLimit: data.speedLimit,
    hasInjuries: data.hasInjuries ?? false,
    hasDeaths: data.hasDeaths ?? false,
    vehicleCanDrive: data.vehicleCanDrive ?? false,
    suspectedHitAndRun: data.suspectedHitAndRun,
    suspectedDUI: data.suspectedDUI,
    hasDispute: data.hasDispute ?? false,
    bothPartiesAgreeToMove: data.bothPartiesAgreeToMove ?? undefined,
    hasTrafficSignal: data.hasTrafficSignal,
    vehicleTypes: data.vehicleTypes,
    collisionType: data.collisionType,
  }), [data]);

  // Collect all unique evidence focus tips from matched scenarios
  const scenarioEvidenceTips = matchedScenarios.flatMap(s =>
    s.evidenceFocus.map(e => ({ scenario: s.name, ...e }))
  );

  // Load existing pending evidence on mount
  useEffect(() => {
    listEvidenceByCase('pending').then(items => {
      const grouped: Record<string, StoredEvidence[]> = {};
      for (const item of items) {
        if (!grouped[item.category]) grouped[item.category] = [];
        grouped[item.category].push(item);
      }
      setEvidence(grouped);
    }).catch(() => {});
  }, []);

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>, category: string) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    for (const file of files) {
      try {
        const saved = await saveEvidence({ caseId: 'pending', category, file });
        setEvidence(prev => ({
          ...prev,
          [category]: [...(prev[category] || []), saved],
        }));
      } catch (err) {
        console.error('save evidence failed', err);
      }
    }
    // Clear input so same file can be selected again
    e.target.value = '';
  };

  const handleDelete = async (id: string, category: string) => {
    await deleteEvidence(id);
    setEvidence(prev => ({
      ...prev,
      [category]: (prev[category] || []).filter(ev => ev.id !== id),
    }));
  };

  const totalItems = checklist.items.length;
  const capturedCount = checklist.items.filter(item => (evidence[item.id] || []).length > 0).length;
  const missingRequired = checklist.items.filter(
    item => item.required && (evidence[item.id] || []).length === 0,
  );

  function handleNext() {
    if (missingRequired.length > 0 && !skipRequired) {
      setShowSkipConfirm(true);
      return;
    }
    onNext();
  }

  return (
    <StepWizard
      currentStep={4}
      totalSteps={6}
      stepTitle="蒐證拍攝"
      onNext={handleNext}
      onBack={onBack}
      nextLabel={
        missingRequired.length > 0 && !skipRequired
          ? `必拍尚缺 ${missingRequired.length} 項`
          : `已拍 ${capturedCount}/${totalItems} 項，下一步`
      }
    >
      <div className="space-y-6">
        {/* Condition toggles */}
        <Card className="shadow-sm rounded-xl">
          <CardContent className="pt-4">
            <h2 className="font-semibold text-xl mb-3">現場條件</h2>
            <div className="space-y-2 mb-4">
              <p className="text-sm text-muted-foreground">事故型態（影響蒐證重點）</p>
              <div className="grid grid-cols-2 gap-2">
                {COLLISION_TYPES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateData({ collisionType: opt.value })}
                    className={`rounded-lg border-2 p-3 text-base font-medium transition-all ${
                      data.collisionType === opt.value
                        ? 'border-primary bg-primary/10'
                        : 'border-muted hover:border-primary/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {CONDITION_TOGGLES.map(item => (
                <label key={item.key} className="flex items-center gap-3 cursor-pointer py-1">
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

        {/* Scenario-specific evidence focus */}
        {scenarioEvidenceTips.length > 0 && (
          <Card className="shadow-sm rounded-xl border-l-4 border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/10">
            <CardContent className="p-5 space-y-3">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span>🎯</span>
                <span>本案件蒐證重點</span>
              </h3>
              <p className="text-base text-muted-foreground">系統依你的事故情況，特別提醒以下蒐證重點：</p>
              <ul className="space-y-2">
                {scenarioEvidenceTips.slice(0, 8).map((tip, i) => (
                  <li key={i} className="flex gap-2 text-base">
                    <span className="text-amber-600 shrink-0">⚡</span>
                    <div className="flex-1">
                      <span className="font-medium">{tip.tip}</span>
                      <span className="text-sm text-muted-foreground ml-2">（{tip.scenario}）</span>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Checklist items with capture */}
        <div className="space-y-3">
          <h2 className="font-semibold text-2xl font-bold">蒐證清單</h2>
          {checklist.items.map(item => {
            const bucket = item.id;
            const hasEvidence = (evidence[bucket] || []).length > 0;
            return (
              <div
                key={item.id}
                className={`rounded-xl border-2 p-4 transition-all ${
                  hasEvidence
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/30'
                    : 'border-muted'
                }`}
              >
                <div className="flex items-start gap-3 mb-3">
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                    hasEvidence
                      ? 'border-green-500 bg-green-500 text-white'
                      : 'border-muted-foreground/40 text-muted-foreground'
                  }`}>
                    {hasEvidence ? '✓' : item.priority}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-base font-semibold">{item.description}</p>
                      {item.required && (
                        <span className="text-xs rounded-full bg-red-100 text-red-700 px-2 py-0.5 font-medium">必拍</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{item.tips}</p>
                  </div>
                </div>

                {/* Captured thumbnails */}
                {(evidence[bucket] || []).length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {evidence[bucket].map(ev => (
                      <div key={ev.id} className="relative aspect-square">
                        {ev.type === 'photo' ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={URL.createObjectURL(ev.blob)}
                            alt={ev.filename}
                            className="w-full h-full object-cover rounded"
                          />
                        ) : (
                          <video
                            src={URL.createObjectURL(ev.blob)}
                            className="w-full h-full object-cover rounded"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(ev.id, bucket)}
                          className="absolute top-1 right-1 h-6 w-6 bg-red-600 text-white rounded-full text-xs flex items-center justify-center"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {item.category === 'injury' && !injuryConsent ? (
                  <button
                    type="button"
                    onClick={() => setConsentOpen(true)}
                    className="block w-full text-center py-2 px-4 rounded-lg bg-amber-200 text-amber-950 font-medium"
                  >
                    先確認傷勢照片同意
                  </button>
                ) : (
                  <label className="block w-full">
                    <input
                      type="file"
                      accept="image/*,video/*"
                      capture="environment"
                      multiple
                      className="hidden"
                      onChange={(e) => handleCapture(e, bucket)}
                    />
                    <span className="block w-full text-center py-2 px-4 rounded-lg bg-amber-300 hover:bg-amber-200 text-zinc-950 font-medium cursor-pointer transition-colors">
                      📷 拍照 / 選擇檔案
                    </span>
                  </label>
                )}
              </div>
            );
          })}
        </div>

        {/* Warnings */}
        {checklist.warnings.length > 0 && (
          <div className="space-y-2">
            {checklist.warnings.map((w, i) => (
              <Alert key={i} className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
                <AlertDescription className="text-amber-800 dark:text-amber-200 text-base">{w}</AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Law references */}
        <div className="flex flex-wrap gap-2">
          {checklist.lawReferences.map((ref, i) => (
            <LawReferenceBadge key={i} reference={ref} />
          ))}
        </div>

        {showSkipConfirm && missingRequired.length > 0 && (
          <Alert className="border-amber-400 bg-amber-950/60">
            <AlertDescription className="text-amber-100 space-y-3">
              <p className="font-bold text-lg">還有必拍項目未完成</p>
              <ul className="list-disc pl-5 text-base space-y-1">
                {missingRequired.map((item) => (
                  <li key={item.id}>{item.description}</li>
                ))}
              </ul>
              <p className="text-sm">現場情況緊急可以稍後補拍，但之後申請現場圖、保險與鑑定都會比較不利。</p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="h-12 rounded-xl bg-amber-300 text-zinc-950 font-semibold"
                  onClick={() => {
                    setSkipRequired(true);
                    setShowSkipConfirm(false);
                    onNext();
                  }}
                >
                  稍後補拍，先繼續
                </button>
                <button
                  type="button"
                  className="h-12 rounded-xl border border-amber-300 text-amber-100"
                  onClick={() => setShowSkipConfirm(false)}
                >
                  留下繼續拍
                </button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {consentOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-5">
            <div className="w-full max-w-md rounded-2xl bg-zinc-950 border border-amber-300 p-5 space-y-4 text-amber-50">
              <h3 className="text-xl font-bold">傷勢照片需當事人同意</h3>
              <p className="text-base leading-relaxed">
                傷勢影像屬個資法第 6 條之病歷／健康資料。拍攝前應取得當事人明示同意，僅用於本案保險、鑑定或警方調查，勿公開分享。
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  className="h-12 rounded-xl bg-amber-300 text-zinc-950 font-semibold"
                  onClick={() => {
                    setInjuryConsent(true);
                    setConsentOpen(false);
                  }}
                >
                  已取得同意，開始拍攝
                </button>
                <button
                  type="button"
                  className="h-12 rounded-xl border border-amber-300"
                  onClick={() => setConsentOpen(false)}
                >
                  先不拍傷勢
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StepWizard>
  );
}
