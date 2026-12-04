import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, URGENCY_THEME } from '../constants/theme';
import { TIRE_TYPE_LABELS, Vehicle } from '../types/vehicle';
import {
  formatItalianDate,
  formatItalianShortDate,
  formatKm,
  getNotificationTriggerDate,
  getRevisionCountdown,
  toIsoDate,
} from '../utils/dateUtils';

interface VehicleDetailModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

interface DetailRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  muted?: boolean;
}

function DetailRow({ icon, label, value, muted }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconBox}>
        <Ionicons
          name={icon}
          size={22}
          color={muted ? COLORS.textMuted : COLORS.primary}
        />
      </View>
      <View style={styles.detailTextBox}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={[styles.detailValue, muted && styles.detailValueMuted]}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function VehicleDetailModal({
  vehicle,
  onClose,
  onEdit,
  onDelete,
}: VehicleDetailModalProps) {
  if (!vehicle) return null;

  const countdown = getRevisionCountdown(vehicle.revisionDate);
  const theme = URGENCY_THEME[countdown.urgency];
  const triggerDate = getNotificationTriggerDate(vehicle.revisionDate);

  const notificationText =
    countdown.daysRemaining < 0
      ? 'Revisione già scaduta'
      : triggerDate.getTime() <= Date.now()
      ? 'Mese di scadenza in corso'
      : `${formatItalianShortDate(toIsoDate(triggerDate))} alle 09:00`;

  const currentKmNumberText =
    vehicle.currentKm !== undefined ? formatKm(vehicle.currentKm) : null;
  const currentKmText = currentKmNumberText
    ? vehicle.currentKmDate
      ? `${currentKmNumberText} — ${formatItalianShortDate(vehicle.currentKmDate)}`
      : currentKmNumberText
    : vehicle.currentKmDate
    ? `Lettura del ${formatItalianShortDate(vehicle.currentKmDate)}`
    : null;

  const tireText = vehicle.tireType ? TIRE_TYPE_LABELS[vehicle.tireType] : null;
  const insuranceExpiryText = vehicle.insuranceExpiryDate
    ? formatItalianDate(vehicle.insuranceExpiryDate)
    : null;
  const trimmedRentalAgency = vehicle.rentalAgency?.trim() || null;
  const trimmedNotes = vehicle.notes?.trim() || null;

  const serviceKmText =
    vehicle.lastServiceKm !== undefined ? formatKm(vehicle.lastServiceKm) : null;
  const serviceSummary = serviceKmText
    ? vehicle.lastServiceDate
      ? `${serviceKmText} — ${formatItalianShortDate(vehicle.lastServiceDate)}`
      : serviceKmText
    : vehicle.lastServiceDate
    ? formatItalianShortDate(vehicle.lastServiceDate)
    : null;

  return (
    <Modal
      visible={vehicle !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.title}>{vehicle.nickname}</Text>
              <View style={styles.plateRow}>
                <View style={styles.platePill}>
                  <View style={styles.plateStripe}>
                    <Text style={styles.plateCountry}>I</Text>
                  </View>
                  <Text style={styles.plateText}>{vehicle.plate}</Text>
                </View>

                <View
                  style={[
                    styles.badge,
                    { backgroundColor: theme.bg, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.badgeText, { color: theme.badgeText }]}>
                    {theme.label}
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={12}
              style={styles.closeIconBtn}
              accessibilityLabel="Chiudi scheda veicolo"
            >
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {/* Large Countdown Hero */}
            <View
              style={[
                styles.countdownHero,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <View style={styles.countdownHeroHeader}>
                <Ionicons name="time-outline" size={26} color={theme.accent} />
                <Text style={[styles.countdownHeroTitle, { color: theme.badgeText }]}>
                  {countdown.label}
                </Text>
              </View>
              <Text style={styles.countdownHeroSub}>{countdown.sublabel}</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.max(6, Math.round(countdown.progress * 100))}%`,
                      backgroundColor: theme.accent,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Large Readable Details */}
            <View style={styles.detailsList}>
              <DetailRow
                icon="calendar-outline"
                label="Scadenza Revisione"
                value={formatItalianDate(vehicle.revisionDate)}
              />
              <DetailRow
                icon="notifications-outline"
                label="Notifica Inizio Mese"
                value={
                  Platform.OS === 'web'
                    ? `${notificationText} (app mobile)`
                    : notificationText
                }
              />
              <DetailRow
                icon="shield-checkmark-outline"
                label="Scadenza Assicurazione"
                value={insuranceExpiryText ?? 'Non registrata'}
                muted={!insuranceExpiryText}
              />
              <DetailRow
                icon="business-outline"
                label="Agenzia Noleggio"
                value={trimmedRentalAgency ?? 'Non specificata'}
                muted={!trimmedRentalAgency}
              />
              <DetailRow
                icon="speedometer-outline"
                label="Chilometri Attuali"
                value={currentKmText ?? 'Non registrati'}
                muted={!currentKmText}
              />
              <DetailRow
                icon="disc-outline"
                label="Treno di Gomme"
                value={tireText ?? 'Non specificato'}
                muted={!tireText}
              />
              <DetailRow
                icon="build-outline"
                label="Ultimo Tagliando"
                value={serviceSummary ?? 'Non registrato'}
                muted={!serviceSummary}
              />
            </View>

            {/* Note Aggiuntive Card */}
            <View
              style={[
                styles.notesCard,
                trimmedNotes ? styles.notesCardFilled : styles.notesCardEmpty,
              ]}
            >
              <View style={styles.notesCardHeader}>
                <View
                  style={[
                    styles.notesIconBadge,
                    trimmedNotes
                      ? styles.notesIconBadgeFilled
                      : styles.notesIconBadgeEmpty,
                  ]}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color={trimmedNotes ? COLORS.primary : COLORS.textMuted}
                  />
                </View>
                <Text style={styles.notesCardTitle}>Note Aggiuntive</Text>
              </View>

              <Text
                style={
                  trimmedNotes ? styles.notesCardBody : styles.notesCardPlaceholder
                }
              >
                {trimmedNotes ?? 'Nessuna nota aggiuntiva registrata.'}
              </Text>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                onClose();
                onEdit(vehicle);
              }}
              style={({ pressed }) => [
                styles.footerBtn,
                styles.editBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="create-outline" size={20} color="#FFFFFF" />
              <Text style={styles.editBtnText}>Modifica</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                onDelete(vehicle);
              }}
              style={({ pressed }) => [
                styles.footerBtn,
                styles.deleteBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
              <Text style={styles.deleteBtnText}>Elimina</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '92%',
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flex: 1,
    gap: 10,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
  },
  plateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  platePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  plateStripe: {
    backgroundColor: COLORS.plateBlue,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  plateCountry: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  plateText: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COLORS.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 20,
    gap: 16,
  },
  countdownHero: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    gap: 6,
  },
  countdownHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countdownHeroTitle: {
    fontSize: 21,
    fontWeight: '800',
    flex: 1,
  },
  countdownHeroSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.09)',
    overflow: 'hidden',
    marginTop: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  detailsList: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
  },
  detailIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTextBox: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  detailValueMuted: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  notesCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    gap: 10,
  },
  notesCardFilled: {
    backgroundColor: '#F8FAFF',
    borderColor: '#BFDBFE',
  },
  notesCardEmpty: {
    backgroundColor: COLORS.bg,
    borderColor: COLORS.border,
  },
  notesCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notesIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  notesIconBadgeFilled: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  notesIconBadgeEmpty: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  notesCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notesCardBody: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: COLORS.text,
  },
  notesCardPlaceholder: {
    fontSize: 14,
    fontStyle: 'italic',
    color: COLORS.textMuted,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  editBtn: {
    backgroundColor: COLORS.primary,
  },
  editBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1.5,
    borderColor: COLORS.dangerBorder,
  },
  deleteBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.danger,
  },
  pressed: {
    opacity: 0.8,
  },
});
