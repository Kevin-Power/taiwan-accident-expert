/**
 * Normalize a CaseRecord into the flat scene payload used by document
 * generators and sessionStorage.
 */

import type { CaseRecord } from './types';
import type { CollisionType } from '@/lib/rules-engine/types';
import type { GeneratorInput } from '@/lib/templates/generators';

export interface SceneSessionPayload {
  caseId: string;
  accidentDate: string;
  roadType?: string | null;
  speedLimit?: number | null;
  weather?: string | null;
  locationText?: string | null;
  locationLat?: number | null;
  locationLng?: number | null;
  hasDeaths: boolean;
  hasInjuries: boolean;
  hasFire: boolean;
  hasHazmat: boolean;
  suspectedDUI: boolean;
  suspectedHitAndRun: boolean;
  hasMinor: boolean;
  hasForeignNational: boolean;
  vehicleCanDrive: boolean;
  bothPartiesAgreeToMove: boolean;
  hasDispute: boolean;
  vehicleTypes: string[];
  hasTrafficSignal: boolean;
  hasSurveillance: boolean;
  hasDashcam: boolean;
  hasSkidMarks: boolean;
  collisionType?: CollisionType | null;
  otherPartyName?: string;
  otherPartyPlate?: string;
  otherPartyPhone?: string;
  otherPartyInsurance?: string;
  witnessName?: string;
  witnessPhone?: string;
  escalateToHuman?: boolean;
}

export function caseToSessionPayload(record: CaseRecord): SceneSessionPayload {
  const otherParty = record.parties.find((p) => p.role === 'other');
  const witness = record.witnesses[0];
  const flags = record.riskFlags || {};
  const triage = (record.triageResult ?? {}) as { escalateToHuman?: boolean };

  return {
    caseId: record.id,
    accidentDate: record.accidentDate,
    roadType: record.roadType,
    speedLimit: record.speedLimit,
    weather: record.weather,
    locationText: record.locationText,
    locationLat: record.locationLat,
    locationLng: record.locationLng,
    hasDeaths: record.severity === 'A1_fatal',
    hasInjuries: record.severity === 'A2_injury',
    hasFire: !!flags.hasFire,
    hasHazmat: !!flags.hasHazmat,
    suspectedDUI: !!flags.suspectedDUI,
    suspectedHitAndRun: !!flags.suspectedHitAndRun,
    hasMinor: !!flags.hasMinor,
    hasForeignNational: !!flags.hasForeignNational,
    vehicleCanDrive: record.vehicleCanDrive ?? !!flags.vehicleCanDrive,
    bothPartiesAgreeToMove: record.bothPartiesAgreeToMove ?? !!flags.bothPartiesAgreeToMove,
    hasDispute: record.hasDispute ?? !!flags.hasDispute,
    vehicleTypes: record.vehicleTypes || [],
    hasTrafficSignal: record.hasTrafficSignal,
    hasSurveillance: record.hasSurveillance,
    hasDashcam: record.hasDashcam,
    hasSkidMarks: record.hasSkidMarks,
    collisionType: record.collisionType ?? (flags.collisionType as CollisionType | undefined) ?? null,
    otherPartyName: otherParty?.name,
    otherPartyPlate: otherParty?.plate,
    otherPartyPhone: otherParty?.phone,
    otherPartyInsurance: otherParty?.insurance,
    witnessName: witness?.name,
    witnessPhone: witness?.phone,
    escalateToHuman: triage.escalateToHuman,
  };
}

export function sessionPayloadToGeneratorInput(payload: SceneSessionPayload): GeneratorInput {
  return {
    caseId: payload.caseId,
    accidentDate: payload.accidentDate ? new Date(payload.accidentDate) : new Date(),
    roadType: payload.roadType ?? undefined,
    speedLimit: payload.speedLimit ?? undefined,
    weather: payload.weather ?? undefined,
    hasDeaths: payload.hasDeaths,
    hasInjuries: payload.hasInjuries,
    hasFire: payload.hasFire,
    hasHazmat: payload.hasHazmat,
    suspectedDUI: payload.suspectedDUI,
    suspectedHitAndRun: payload.suspectedHitAndRun,
    vehicleCanDrive: payload.vehicleCanDrive,
    bothPartiesAgreeToMove: payload.bothPartiesAgreeToMove,
    hasDispute: payload.hasDispute,
    hasTrafficSignal: payload.hasTrafficSignal,
    hasSurveillance: payload.hasSurveillance,
    hasDashcam: payload.hasDashcam,
    hasSkidMarks: payload.hasSkidMarks,
    vehicleTypes: payload.vehicleTypes,
    otherPartyName: payload.otherPartyName,
    otherPartyPlate: payload.otherPartyPlate,
    otherPartyPhone: payload.otherPartyPhone,
    otherPartyInsurance: payload.otherPartyInsurance,
    witnessName: payload.witnessName,
    witnessPhone: payload.witnessPhone,
    locationText: payload.locationText ?? undefined,
    escalateToHuman: payload.escalateToHuman,
  };
}
