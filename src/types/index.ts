import { Car, Drivetrain, PIClass } from '../data/cars';
import { Discipline, TuningResult, UpgradeRuleStep } from '../utils/tuningCalculations';

export type ActiveTab = 'roster' | 'calculator' | 'upgrade-rules' | 'doctor' | 'saved-tunes';

export interface SavedTune {
  id: string;
  tuneName: string;
  carId: string;
  carName: string;
  carYear: number;
  piClass: PIClass;
  piNumber: number;
  drivetrain: Drivetrain;
  discipline: Discipline;
  balanceTrim: number;
  weightKg: number;
  frontWeightPct: number;
  powerHp: number;
  torqueNm: number;
  tune: TuningResult;
  notes?: string;
  createdAt: string;
}

export interface HandlingIssue {
  id: string;
  title: string;
  stage: 'Corner Entry' | 'Corner Mid / Apex' | 'Corner Exit' | 'Braking' | 'High Speed' | 'Bumps & Curbing' | 'Launch';
  symptom: string;
  diagnosis: string;
  remedies: {
    system: string;
    action: string;
    impact: string;
    applyTrimDelta?: number;
  }[];
}
