import { CountdownInfo, RevisionUrgency } from '../types/vehicle';

const ITALIAN_MONTHS = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Parses an ISO date string (YYYY-MM-DD) into a local Date at 00:00:00.
 */
export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Formats a Date object as ISO YYYY-MM-DD using local calendar fields.
 */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as "18 Marzo 2027".
 */
export function formatItalianDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getDate()} ${ITALIAN_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as "18/03/2027".
 */
export function formatItalianShortDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${date.getFullYear()}`;
}

/**
 * Auto-formats digits typed by the user into DD/MM/YYYY.
 */
export function maskItalianDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Parses a DD/MM/YYYY string into ISO YYYY-MM-DD, or returns null if invalid.
 */
export function parseItalianDateInput(input: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || month > 12 || year < 2000 || year > 2100) {
    return null;
  }

  const candidate = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return toIsoDate(candidate);
}

/**
 * Returns the start-of-month notification trigger Date (1st of revision month at 09:00 local).
 */
export function getNotificationTriggerDate(iso: string): Date {
  const target = parseIsoDate(iso);
  return new Date(target.getFullYear(), target.getMonth(), 1, 9, 0, 0, 0);
}

/**
 * Formats a pluralized Italian unit ("1 giorno" / "5 giorni", "1 mese" / "3 mesi").
 */
function formatUnit(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

/**
 * Calculates remaining time, traffic-light urgency, and Italian countdown labels.
 */
export function getRevisionCountdown(
  iso: string,
  referenceDate: Date = new Date()
): CountdownInfo {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
  const target = parseIsoDate(iso);
  const daysRemaining = Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);

  const isCurrentMonth =
    target.getFullYear() === today.getFullYear() &&
    target.getMonth() === today.getMonth();

  let urgency: RevisionUrgency;
  if (daysRemaining < 0) {
    urgency = 'expired';
  } else if (daysRemaining <= 30 || isCurrentMonth) {
    urgency = 'critical';
  } else if (daysRemaining <= 60) {
    urgency = 'warning';
  } else {
    urgency = 'ok';
  }

  let label: string;
  let sublabel: string;

  if (daysRemaining < 0) {
    const overdueDays = Math.abs(daysRemaining);
    label = `Scaduta da ${formatUnit(overdueDays, 'giorno', 'giorni')}`;
    sublabel = 'Revisione scaduta: intervenire subito';
  } else if (daysRemaining === 0) {
    label = 'Scade oggi!';
    sublabel = 'Ultimo giorno utile per la revisione';
  } else if (daysRemaining <= 30) {
    label = `Mancano ${formatUnit(daysRemaining, 'giorno', 'giorni')}`;
    sublabel = isCurrentMonth
      ? 'Scadenza nel mese corrente'
      : 'Scadenza imminente (entro 30 giorni)';
  } else {
    const months = Math.floor(daysRemaining / 30);
    const extraDays = daysRemaining % 30;
    if (extraDays === 0) {
      label = `Mancano ${formatUnit(months, 'mese', 'mesi')}`;
    } else {
      label = `Mancano ${formatUnit(months, 'mese', 'mesi')} e ${formatUnit(extraDays, 'giorno', 'giorni')}`;
    }
    sublabel =
      daysRemaining <= 60
        ? `Totale: ${daysRemaining} giorni — In arrivo`
        : `Totale: ${daysRemaining} giorni — Regolare`;
  }

  // Progress bar over a 365-day window (1 = expired/today, 0 = >= 365 days away)
  const clampedDays = Math.max(0, Math.min(365, daysRemaining));
  const progress = daysRemaining <= 0 ? 1 : Number((1 - clampedDays / 365).toFixed(2));

  return {
    daysRemaining,
    urgency,
    label,
    sublabel,
    isCurrentMonth,
    progress,
  };
}

/**
 * Formats a mileage integer with Italian thousands separator (e.g. "85.000 km").
 */
export function formatKm(km: number): string {
  return `${km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} km`;
}
