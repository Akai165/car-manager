import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle } from '../types/vehicle';
import { toIsoDate } from '../utils/dateUtils';

const STORAGE_KEY = '@car_revisioned:vehicles_v1';

export async function loadVehicles(): Promise<Vehicle[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveVehicles(vehicles: Vehicle[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
}

function addDays(base: Date, days: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toIsoDate(d);
}

/**
 * Generates sample fleet vehicles relative to today so all urgency states are visible.
 */
export function buildSampleVehicles(): Vehicle[] {
  const now = new Date();
  const timestamp = now.toISOString();

  return [
    {
      id: 'sample-1',
      plate: 'GH 412 KL',
      nickname: 'Furgone Ducato Bianco',
      revisionDate: addDays(now, -6),
      currentKm: 151200,
      currentKmDate: addDays(now, -10),
      tireType: 'invernali',
      lastServiceKm: 142500,
      lastServiceDate: addDays(now, -120),
      notes: 'Controllare pastiglie freni anteriori al prossimo fermo in officina.',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: 'sample-2',
      plate: 'FY 890 MZ',
      nickname: 'Doblò Magazzino',
      revisionDate: addDays(now, 14),
      currentKm: 93800,
      tireType: 'quattro_stagioni',
      lastServiceKm: 88400,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: 'sample-3',
      plate: 'GL 204 TR',
      nickname: 'Panda Assistenza',
      revisionDate: addDays(now, 45),
      currentKm: 61500,
      tireType: 'estive',
      lastServiceKm: 54000,
      lastServiceDate: addDays(now, -60),
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      id: 'sample-4',
      plate: 'GM 771 VX',
      nickname: 'GM 771 VX',
      revisionDate: addDays(now, 185),
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
}
