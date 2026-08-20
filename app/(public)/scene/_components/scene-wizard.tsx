'use client';

import { useState, useCallback, useEffect, useSyncExternalStore } from 'react';
import type { RoadType, Weather, VehicleType, CollisionType } from '@/lib/rules-engine/types';
import { saveWizardDraft, loadWizardDraft, clearWizardDraft } from '@/lib/cases/wizard-draft';
import { StepSafety } from './step-safety';
import { StepInjury } from './step-injury';
import { StepVehicleMove } from './step-vehicle-move';
import { StepEvidence } from './step-evidence';
import { StepInfoExchange } from './step-info-exchange';
import { StepComplete } from './step-complete';

export interface SceneData {
  // Step 1: Safety
  roadType?: RoadType;
  speedLimit?: number;
  weather?: Weather;
  // Step 2: Injury
  hasDeaths: boolean | null;
  hasInjuries: boolean | null;
  hasFire: boolean;
  hasHazmat: boolean;
  suspectedDUI: boolean;
  suspectedHitAndRun: boolean;
  hasMinor: boolean;
  hasForeignNational: boolean;
  // Step 3: Vehicle move
  vehicleCanDrive: boolean | null;
  bothPartiesAgreeToMove: boolean | null;
  hasDispute: boolean | null;
  // Step 4: Evidence (for later)
  vehicleTypes: VehicleType[];
  hasTrafficSignal: boolean;
  hasSurveillance: boolean;
  hasDashcam: boolean;
  hasSkidMarks: boolean;
  collisionType?: CollisionType;
  // Step 5: Info exchange
  locationText?: string;
  locationLat?: number;
  locationLng?: number;
  accidentDate?: string;  // ISO datetime (from datetime-local input)
  policeArrived?: boolean;
  policeReportNo?: string;
  otherPartyName?: string;
  otherPartyPlate?: string;
  otherPartyPhone?: string;
  otherPartyInsurance?: string;
  witnessName?: string;
  witnessPhone?: string;
}

const initialData: SceneData = {
  hasDeaths: null, hasInjuries: null, hasFire: false, hasHazmat: false,
  suspectedDUI: false, suspectedHitAndRun: false,
  hasMinor: false, hasForeignNational: false,
  vehicleCanDrive: null, bothPartiesAgreeToMove: null, hasDispute: null,
  vehicleTypes: ['car', 'car'],
  hasTrafficSignal: false, hasSurveillance: false, hasDashcam: false, hasSkidMarks: false,
};

function subscribe() {
  return () => {};
}

export function SceneWizard() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  if (!mounted) {
    return (
      <div className="scene-outdoor dark flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-background text-foreground">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-base text-muted-foreground">載入現場指引...</p>
      </div>
    );
  }

  return <SceneWizardReady />;
}

function SceneWizardReady() {
  const draft = loadWizardDraft<SceneData>();
  const [step, setStep] = useState(draft?.step ?? 1);
  const [data, setData] = useState<SceneData>(
    draft ? { ...initialData, ...draft.data } : initialData,
  );

  const updateData = useCallback((updates: Partial<SceneData>) => {
    setData(prev => ({ ...prev, ...updates }));
  }, []);

  useEffect(() => {
    if (step >= 6) {
      clearWizardDraft();
      return;
    }
    saveWizardDraft(step, data);
  }, [step, data]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const next = useCallback(() => {
    setStep((s) => {
      if (s === 2 && data.hasDeaths) {
        // A1: lock move answers and skip the move-decision questions
        setData((prev) => ({
          ...prev,
          bothPartiesAgreeToMove: false,
          hasDispute: true,
        }));
        return 4;
      }
      return Math.min(s + 1, 6);
    });
  }, [data.hasDeaths]);

  const back = useCallback(() => {
    setStep((s) => {
      if (s === 4 && data.hasDeaths) return 2;
      return Math.max(s - 1, 1);
    });
  }, [data.hasDeaths]);

  switch (step) {
    case 1:
      return <StepSafety data={data} updateData={updateData} onNext={next} />;
    case 2:
      return <StepInjury data={data} updateData={updateData} onNext={next} onBack={back} />;
    case 3:
      return <StepVehicleMove data={data} updateData={updateData} onNext={next} onBack={back} />;
    case 4:
      return <StepEvidence data={data} updateData={updateData} onNext={next} onBack={back} />;
    case 5:
      return <StepInfoExchange data={data} updateData={updateData} onNext={next} onBack={back} />;
    case 6:
      return <StepComplete data={data} />;
    default:
      return null;
  }
}
