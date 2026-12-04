import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AuthScreen } from './src/components/AuthScreen';
import { DashboardSummary } from './src/components/DashboardSummary';
import { FleetSettingsModal } from './src/components/FleetSettingsModal';
import { VehicleCard } from './src/components/VehicleCard';
import { VehicleDetailModal } from './src/components/VehicleDetailModal';
import {
  VehicleFormModal,
  VehicleFormValues,
} from './src/components/VehicleFormModal';
import { COLORS } from './src/constants/theme';
import { signOutUser } from './src/services/authService';
import { getFirebaseServices, isFirebaseConfigured } from './src/services/firebase';
import {
  deleteUserVehicle,
  migrateLocalVehiclesToUser,
  subscribeToUserVehicles,
  upsertUserVehicle,
} from './src/services/fleetService';
import {
  cancelVehicleNotification,
  configureNotifications,
  requestNotificationPermissions,
  scheduleVehicleNotification,
  sendTestNotification,
} from './src/services/notifications';
import {
  buildSampleVehicles,
  loadVehicles,
  saveVehicles,
} from './src/services/storage';
import { FilterType, Vehicle } from './src/types/vehicle';
import { getRevisionCountdown } from './src/utils/dateUtils';

interface FleetManagerScreenProps {
  user: User | null;
  onSignOut?: () => Promise<void>;
}

function FleetManagerScreen({ user, onSignOut }: FleetManagerScreenProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubscribeCloud: (() => void) | undefined;

    async function init() {
      if (user) {
        try {
          const local = await loadVehicles();
          if (local.length > 0) {
            const uploaded = await migrateLocalVehiclesToUser(user.uid, local);
            await saveVehicles([]);
            if (mounted && uploaded > 0) {
              showToast(`${uploaded} veicoli locali sincronizzati nel cloud`);
            }
          }
        } catch {
          // Ignore migration failure; real-time listener will still load cloud data
        }

        unsubscribeCloud = subscribeToUserVehicles(
          user.uid,
          (cloudVehicles) => {
            if (!mounted) return;
            setVehicles(cloudVehicles);
            setLoading(false);
          },
          () => {
            if (!mounted) return;
            setLoading(false);
            showToast('Errore di sincronizzazione con il cloud');
          }
        );
      } else {
        try {
          const stored = await loadVehicles();
          if (!mounted) return;
          setVehicles(stored);
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      }

      // Configure notifications without blocking the vehicle list UI
      try {
        await configureNotifications();
        const granted = await requestNotificationPermissions();
        if (mounted) {
          setNotificationsEnabled(granted);
        }
      } catch {
        if (mounted) {
          setNotificationsEnabled(false);
        }
      }
    }
    void init();
    return () => {
      mounted = false;
      if (unsubscribeCloud) unsubscribeCloud();
    };
  }, [user, showToast]);

  const persistAndSet = useCallback(
    async (next: Vehicle[]) => {
      setVehicles(next);
      if (!user) {
        await saveVehicles(next);
      }
    },
    [user]
  );

  const handleOpenCreate = () => {
    setEditingVehicle(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setModalVisible(true);
  };

  const handleSaveVehicle = async (values: VehicleFormValues) => {
    const nowIso = new Date().toISOString();

    if (editingVehicle) {
      const updatedBase: Vehicle = {
        ...editingVehicle,
        plate: values.plate,
        nickname: values.nickname,
        revisionDate: values.revisionDate,
        insuranceExpiryDate: values.insuranceExpiryDate,
        rentalAgency: values.rentalAgency,
        currentKm: values.currentKm,
        currentKmDate: values.currentKmDate,
        tireType: values.tireType,
        lastServiceKm: values.lastServiceKm,
        lastServiceDate: values.lastServiceDate,
        notes: values.notes,
        updatedAt: nowIso,
      };
      const notificationId = await scheduleVehicleNotification(updatedBase);
      const updated: Vehicle = { ...updatedBase, notificationId };
      if (user) {
        await upsertUserVehicle(user.uid, updated);
      } else {
        const next = vehicles.map((v) => (v.id === updated.id ? updated : v));
        await persistAndSet(next);
      }
      setModalVisible(false);
      showToast(`Veicolo ${updated.plate} aggiornato`);
    } else {
      const id = `veh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const createdBase: Vehicle = {
        id,
        plate: values.plate,
        nickname: values.nickname,
        revisionDate: values.revisionDate,
        insuranceExpiryDate: values.insuranceExpiryDate,
        rentalAgency: values.rentalAgency,
        currentKm: values.currentKm,
        currentKmDate: values.currentKmDate,
        tireType: values.tireType,
        lastServiceKm: values.lastServiceKm,
        lastServiceDate: values.lastServiceDate,
        notes: values.notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const notificationId = await scheduleVehicleNotification(createdBase);
      const created: Vehicle = { ...createdBase, notificationId };
      if (user) {
        await upsertUserVehicle(user.uid, created);
      } else {
        await persistAndSet([created, ...vehicles]);
      }
      setModalVisible(false);
      showToast(`Veicolo ${created.plate} aggiunto`);
    }
  };

  const performDelete = async (vehicle: Vehicle) => {
    await cancelVehicleNotification(vehicle.notificationId);
    if (user) {
      await deleteUserVehicle(user.uid, vehicle.id);
    } else {
      const next = vehicles.filter((v) => v.id !== vehicle.id);
      await persistAndSet(next);
    }
    showToast(`Veicolo ${vehicle.plate} eliminato`);
  };

  const handleDeleteVehicle = (vehicle: Vehicle) => {
    const msg = `Vuoi eliminare "${vehicle.nickname}" (${vehicle.plate})?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(msg)) {
        void performDelete(vehicle);
      }
      return;
    }

    Alert.alert('Elimina veicolo', msg, [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Elimina',
        style: 'destructive',
        onPress: () => {
          void performDelete(vehicle);
        },
      },
    ]);
  };

  const handleLoadSamples = async () => {
    const samples = buildSampleVehicles();
    const withNotifications: Vehicle[] = [];
    for (const s of samples) {
      const notificationId = await scheduleVehicleNotification(s);
      withNotifications.push({ ...s, notificationId });
    }
    if (user) {
      for (const s of withNotifications) {
        await upsertUserVehicle(user.uid, s);
      }
    } else {
      await persistAndSet(withNotifications);
    }
    showToast('Veicoli di esempio caricati');
  };

  const handleTestNotification = async () => {
    if (Platform.OS === 'web') {
      showToast('Le notifiche push locali sono attive su iOS e Android.');
      return;
    }
    const ok = await sendTestNotification();
    setNotificationsEnabled(ok);
    if (ok) {
      showToast('Notifica di prova inviata (arriverà tra 2 secondi)');
    } else {
      Alert.alert(
        'Permesso negato',
        'Abilita le notifiche dalle impostazioni del telefono per ricevere gli avvisi a inizio mese.'
      );
    }
  };

  const stats = useMemo(() => {
    let urgent = 0;
    let warning = 0;
    let ok = 0;
    for (const v of vehicles) {
      const { urgency } = getRevisionCountdown(v.revisionDate);
      if (urgency === 'expired' || urgency === 'critical') urgent += 1;
      else if (urgency === 'warning') warning += 1;
      else ok += 1;
    }
    return { total: vehicles.length, urgent, warning, ok };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...vehicles]
      .sort((a, b) => a.revisionDate.localeCompare(b.revisionDate))
      .filter((v) => {
        if (q) {
          const matchesQuery =
            v.plate.toLowerCase().includes(q) ||
            v.nickname.toLowerCase().includes(q) ||
            (v.rentalAgency?.toLowerCase().includes(q) ?? false) ||
            (v.notes?.toLowerCase().includes(q) ?? false);
          if (!matchesQuery) return false;
        }
        if (activeFilter === 'all') return true;
        const { urgency } = getRevisionCountdown(v.revisionDate);
        if (activeFilter === 'urgent') {
          return urgency === 'expired' || urgency === 'critical';
        }
        return urgency === activeFilter;
      });
  }, [vehicles, searchQuery, activeFilter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerTitles}>
            <Text style={styles.title}>Papo Manager</Text>
            <Text style={styles.subtitle}>
              {user
                ? 'Sincronizzazione cloud attiva'
                : 'Scadenze macchine e furgoni'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            {user && (
              <Pressable
                onPress={() => setSettingsVisible(true)}
                style={({ pressed }) => [
                  styles.iconBtn,
                  pressed && styles.pressed,
                ]}
                accessibilityLabel="Account e cloud"
              >
                <Ionicons
                  name="cloud-done-outline"
                  size={20}
                  color={COLORS.ok}
                />
              </Pressable>
            )}

            <Pressable
              onPress={handleTestNotification}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Testa notifica"
            >
              <Ionicons
                name={
                  notificationsEnabled || Platform.OS === 'web'
                    ? 'notifications-outline'
                    : 'notifications-off-outline'
                }
                size={20}
                color={
                  notificationsEnabled
                    ? COLORS.primary
                    : COLORS.textSecondary
                }
              />
            </Pressable>

            <Pressable
              onPress={handleOpenCreate}
              style={({ pressed }) => [
                styles.addBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Nuovo</Text>
            </Pressable>
          </View>
        </View>

        {/* Status Toast */}
        {statusMessage && (
          <View style={styles.toast}>
            <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
            <Text style={styles.toastText}>{statusMessage}</Text>
          </View>
        )}

        {/* Mobile Notification Permission Warning */}
        {Platform.OS !== 'web' && !loading && !notificationsEnabled && (
          <Pressable
            onPress={handleTestNotification}
            style={styles.permissionBanner}
          >
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={COLORS.warning}
            />
            <Text style={styles.permissionText}>
              Notifiche disattivate: tocca qui per attivarle e ricevere gli avvisi
              a inizio mese.
            </Text>
          </Pressable>
        )}

        {/* Dashboard KPI */}
        <View style={styles.section}>
          <DashboardSummary
            total={stats.total}
            urgentCount={stats.urgent}
            warningCount={stats.warning}
            okCount={stats.ok}
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
          />
        </View>

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cerca per targa, nickname o note..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && Platform.OS !== 'ios' && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Vehicle List */}
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredVehicles}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <VehicleCard
                vehicle={item}
                onPress={setSelectedVehicle}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteVehicle}
              />
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons
                  name="car-sport-outline"
                  size={48}
                  color={COLORS.textMuted}
                />
                <Text style={styles.emptyTitle}>
                  {vehicles.length === 0
                    ? 'Nessun veicolo registrato'
                    : 'Nessun risultato trovato'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {vehicles.length === 0
                    ? 'Aggiungi il primo furgone o auto aziendale per monitorare la scadenza della revisione.'
                    : 'Prova a cambiare filtro o testo di ricerca.'}
                </Text>

                {vehicles.length === 0 && (
                  <View style={styles.emptyActions}>
                    <Pressable
                      onPress={handleOpenCreate}
                      style={[styles.emptyBtn, styles.emptyPrimaryBtn]}
                    >
                      <Text style={styles.emptyPrimaryText}>
                        + Aggiungi veicolo
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={handleLoadSamples}
                      style={[styles.emptyBtn, styles.emptySecondaryBtn]}
                    >
                      <Text style={styles.emptySecondaryText}>
                        Carica esempi
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            }
          />
        )}
      </View>

      <VehicleDetailModal
        vehicle={selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteVehicle}
      />

      <VehicleFormModal
        visible={modalVisible}
        initialVehicle={editingVehicle}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSaveVehicle}
      />

      {user && onSignOut && (
        <FleetSettingsModal
          visible={settingsVisible}
          userEmail={user.email ?? ''}
          userName={user.displayName ?? undefined}
          onClose={() => setSettingsVisible(false)}
          onSignOut={onSignOut}
        />
      )}
    </SafeAreaView>
  );
}

function AppContent() {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [useLocalMode, setUseLocalMode] = useState(false);

  useEffect(() => {
    const services = getFirebaseServices();
    if (!services) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(services.auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  if (!authReady) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (useLocalMode) {
    return <FleetManagerScreen user={null} />;
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <AuthScreen
          onUseLocalFallback={
            !isFirebaseConfigured ? () => setUseLocalMode(true) : undefined
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <FleetManagerScreen
      user={user}
      onSignOut={async () => {
        await signOutUser();
      }}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitles: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  permissionText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
  section: {
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  listContent: {
    gap: 12,
    paddingBottom: 28,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  emptyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyPrimaryBtn: {
    backgroundColor: COLORS.primary,
  },
  emptyPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptySecondaryBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptySecondaryText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
});
