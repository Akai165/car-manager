import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  Unsubscribe,
  writeBatch,
} from 'firebase/firestore';
import { Vehicle } from '../types/vehicle';
import { getFirebaseServices } from './firebase';

function requireDb() {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase non è configurato.');
  }
  return services.db;
}

function serializeVehicle(vehicle: Vehicle): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: vehicle.id,
    plate: vehicle.plate,
    nickname: vehicle.nickname,
    revisionDate: vehicle.revisionDate,
    createdAt: vehicle.createdAt,
    updatedAt: vehicle.updatedAt,
  };

  if (vehicle.insuranceExpiryDate !== undefined) {
    payload.insuranceExpiryDate = vehicle.insuranceExpiryDate;
  }
  if (vehicle.rentalAgency !== undefined) {
    payload.rentalAgency = vehicle.rentalAgency;
  }
  if (vehicle.currentKm !== undefined) payload.currentKm = vehicle.currentKm;
  if (vehicle.currentKmDate !== undefined) {
    payload.currentKmDate = vehicle.currentKmDate;
  }
  if (vehicle.tireType !== undefined) payload.tireType = vehicle.tireType;
  if (vehicle.lastServiceKm !== undefined) {
    payload.lastServiceKm = vehicle.lastServiceKm;
  }
  if (vehicle.lastServiceDate !== undefined) {
    payload.lastServiceDate = vehicle.lastServiceDate;
  }
  if (vehicle.notes !== undefined) payload.notes = vehicle.notes;

  return payload;
}

export function subscribeToUserVehicles(
  uid: string,
  onData: (vehicles: Vehicle[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const db = requireDb();
  const vehiclesRef = collection(db, 'users', uid, 'vehicles');
  return onSnapshot(
    vehiclesRef,
    (snapshot) => {
      const items: Vehicle[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          plate: String(data.plate ?? ''),
          nickname: String(data.nickname ?? ''),
          revisionDate: String(data.revisionDate ?? ''),
          insuranceExpiryDate:
            typeof data.insuranceExpiryDate === 'string'
              ? data.insuranceExpiryDate
              : undefined,
          rentalAgency:
            typeof data.rentalAgency === 'string'
              ? data.rentalAgency
              : undefined,
          currentKm:
            typeof data.currentKm === 'number' ? data.currentKm : undefined,
          currentKmDate:
            typeof data.currentKmDate === 'string'
              ? data.currentKmDate
              : undefined,
          tireType: data.tireType,
          lastServiceKm:
            typeof data.lastServiceKm === 'number'
              ? data.lastServiceKm
              : undefined,
          lastServiceDate:
            typeof data.lastServiceDate === 'string'
              ? data.lastServiceDate
              : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          createdAt: String(data.createdAt ?? new Date().toISOString()),
          updatedAt: String(data.updatedAt ?? new Date().toISOString()),
        };
      });
      onData(items);
    },
    (error) => {
      onError(error);
    }
  );
}

export async function upsertUserVehicle(
  uid: string,
  vehicle: Vehicle
): Promise<void> {
  const db = requireDb();
  const ref = doc(db, 'users', uid, 'vehicles', vehicle.id);
  await setDoc(ref, serializeVehicle(vehicle));
}

export async function deleteUserVehicle(
  uid: string,
  vehicleId: string
): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, 'users', uid, 'vehicles', vehicleId));
}

export async function migrateLocalVehiclesToUser(
  uid: string,
  localVehicles: Vehicle[]
): Promise<number> {
  if (localVehicles.length === 0) return 0;
  const db = requireDb();
  const existingSnap = await getDocs(collection(db, 'users', uid, 'vehicles'));
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));

  const toUpload = localVehicles.filter((v) => !existingIds.has(v.id));
  if (toUpload.length === 0) return 0;

  const batch = writeBatch(db);
  for (const v of toUpload) {
    const ref = doc(db, 'users', uid, 'vehicles', v.id);
    batch.set(ref, serializeVehicle(v));
  }
  await batch.commit();
  return toUpload.length;
}
