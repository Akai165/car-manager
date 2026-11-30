export type RevisionUrgency = 'expired' | 'critical' | 'warning' | 'ok';

export type FilterType = 'all' | 'urgent' | 'warning' | 'ok';

export type TireType =
  | 'estive'
  | 'invernali'
  | 'quattro_stagioni'
  | 'ms_neve';

export const TIRE_TYPE_LABELS: Record<TireType, string> = {
  estive: 'Estive',
  invernali: 'Invernali',
  quattro_stagioni: 'Quattro stagioni',
  ms_neve: 'M+S / Neve',
};

export interface Vehicle {
  id: string;
  plate: string;
  nickname: string;
  revisionDate: string; // ISO YYYY-MM-DD
  currentKm?: number;
  tireType?: TireType;
  lastServiceKm?: number;
  lastServiceDate?: string; // ISO YYYY-MM-DD
  notificationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CountdownInfo {
  daysRemaining: number;
  urgency: RevisionUrgency;
  label: string;
  sublabel: string;
  isCurrentMonth: boolean;
  progress: number; // 0 to 1, where 1 means urgent/expired
}
