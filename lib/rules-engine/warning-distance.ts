import type { WarningDistanceInput, RuleResult } from './types';
import { LAW_TRAFFIC_PENALTY, LAW_ACCIDENT_HANDLING } from './constants';

export interface WarningDistanceResult extends RuleResult {
  distanceMeters: number;
  baseDistanceMeters: number;
}

const WEATHER_EXTRA_METERS: Record<string, number> = {
  rain: 20,
  fog: 40,
  night: 20,
};

export function calculateWarningDistance(input: WarningDistanceInput): WarningDistanceResult {
  const { roadType, speedLimit, weather } = input;

  let baseDistanceMeters: number;
  let explanation: string;

  if (roadType === 'highway') {
    baseDistanceMeters = 100;
    explanation = '高速公路應在車後 100 公尺處放置警告標誌。';
  } else if (speedLimit <= 10) {
    // 道路交通安全規則：交通壅塞或最高速限 10km/h 以下 → 5 公尺
    baseDistanceMeters = 5;
    explanation = '交通壅塞或速限 10km/h 以下之路段，應在車後 5 公尺處放置警告標誌。';
  } else if (roadType === 'expressway' || speedLimit > 60) {
    baseDistanceMeters = 80;
    explanation = `快速道路或速限超過60km/h之路段，應在車後 80 公尺處放置警告標誌。`;
  } else if (speedLimit >= 50) {
    baseDistanceMeters = 50;
    explanation = `速限 ${speedLimit}km/h 之路段，應在車後 50 公尺處放置警告標誌。`;
  } else {
    baseDistanceMeters = 30;
    explanation = `速限 ${speedLimit}km/h 以下之路段，應在車後 30 公尺處放置警告標誌。`;
  }

  const extraMeters = WEATHER_EXTRA_METERS[weather] ?? 0;
  const distanceMeters = baseDistanceMeters + extraMeters;

  const warnings: string[] = [];

  if (weather === 'rain') {
    warnings.push(`雨天路面濕滑、能見度下降，警示距離由 ${baseDistanceMeters} 公尺增加至 ${distanceMeters} 公尺，並開啟車輛警示燈。`);
    explanation += `雨天能見度較差，建議再加 ${extraMeters} 公尺。`;
  } else if (weather === 'fog') {
    warnings.push(`霧天能見度低，警示距離由 ${baseDistanceMeters} 公尺增加至 ${distanceMeters} 公尺，並開啟霧燈與警示燈。`);
    explanation += `霧天能見度低，建議再加 ${extraMeters} 公尺。`;
  } else if (weather === 'night') {
    warnings.push(`夜間視線不良，警示距離由 ${baseDistanceMeters} 公尺增加至 ${distanceMeters} 公尺，並使用反光警告標誌或開啟車燈照明。`);
    explanation += `夜間視線不良，建議再加 ${extraMeters} 公尺。`;
  }

  return {
    distanceMeters,
    baseDistanceMeters,
    decision: String(distanceMeters),
    explanation,
    lawReferences: [LAW_TRAFFIC_PENALTY.ART_92, LAW_ACCIDENT_HANDLING.ART_3],
    riskLevel: roadType === 'highway' || roadType === 'expressway' ? 'high' : 'medium',
    nextSteps: [
      `在車後方 ${distanceMeters} 公尺處放置警告標誌（三角反光板）`,
      '開啟雙黃燈（危險警告燈）',
      '人員移至安全處所（護欄外或路邊）',
    ],
    warnings,
    escalateToHuman: false,
  };
}
