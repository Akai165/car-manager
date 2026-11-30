import { RevisionUrgency } from '../types/vehicle';

export const COLORS = {
  bg: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  primary: '#1E40AF',
  primaryLight: '#DBEAFE',
  plateBlue: '#003399',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  ok: '#16A34A',
  okBg: '#F0FDF4',
  okBorder: '#BBF7D0',
};

export interface UrgencyTheme {
  accent: string;
  bg: string;
  border: string;
  badgeText: string;
  label: string;
}

export const URGENCY_THEME: Record<RevisionUrgency, UrgencyTheme> = {
  expired: {
    accent: COLORS.danger,
    bg: COLORS.dangerBg,
    border: COLORS.dangerBorder,
    badgeText: '#991B1B',
    label: 'SCADUTA',
  },
  critical: {
    accent: COLORS.danger,
    bg: COLORS.dangerBg,
    border: COLORS.dangerBorder,
    badgeText: '#991B1B',
    label: 'URGENTE',
  },
  warning: {
    accent: COLORS.warning,
    bg: COLORS.warningBg,
    border: COLORS.warningBorder,
    badgeText: '#92400E',
    label: 'IN ARRIVO',
  },
  ok: {
    accent: COLORS.ok,
    bg: COLORS.okBg,
    border: COLORS.okBorder,
    badgeText: '#166534',
    label: 'REGOLARE',
  },
};
