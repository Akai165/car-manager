import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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

interface VehicleCardProps {
  vehicle: Vehicle;
  onPress: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

export function VehicleCard({
  vehicle,
  onPress,
  onEdit,
  onDelete,
}: VehicleCardProps) {
  const countdown = getRevisionCountdown(vehicle.revisionDate);
  const theme = URGENCY_THEME[countdown.urgency];
  const triggerDate = getNotificationTriggerDate(vehicle.revisionDate);
  const hasCustomNickname =
    vehicle.nickname.trim().toUpperCase() !== vehicle.plate.trim().toUpperCase();

  const notificationText =
    countdown.daysRemaining < 0
      ? 'Notifica: scaduta'
      : triggerDate.getTime() <= Date.now()
      ? 'Notifica: mese in corso'
      : `Notifica: ${formatItalianShortDate(toIsoDate(triggerDate))}`;

  const formattedKm =
    vehicle.lastServiceKm !== undefined
      ? formatKm(vehicle.lastServiceKm)
      : null;

  const serviceSummary = formattedKm
    ? vehicle.lastServiceDate
      ? `${formattedKm} (${formatItalianShortDate(vehicle.lastServiceDate)})`
      : formattedKm
    : vehicle.lastServiceDate
    ? formatItalianShortDate(vehicle.lastServiceDate)
    : null;

  const formattedCurrentKm =
    vehicle.currentKm !== undefined ? formatKm(vehicle.currentKm) : null;

  const currentKmText = formattedCurrentKm
    ? vehicle.currentKmDate
      ? `${formattedCurrentKm} (${formatItalianShortDate(vehicle.currentKmDate)})`
      : formattedCurrentKm
    : vehicle.currentKmDate
    ? formatItalianShortDate(vehicle.currentKmDate)
    : null;

  const tireLabel = vehicle.tireType ? TIRE_TYPE_LABELS[vehicle.tireType] : null;
  const insuranceText = vehicle.insuranceExpiryDate
    ? formatItalianShortDate(vehicle.insuranceExpiryDate)
    : null;
  const trimmedRentalAgency = vehicle.rentalAgency?.trim() || null;
  const trimmedNotes = vehicle.notes?.trim() || null;

  return (
    <View style={styles.card}>
      <View style={[styles.accentBar, { backgroundColor: theme.accent }]} />

      <View style={styles.content}>
        <Pressable
          onPress={() => onPress(vehicle)}
          style={({ pressed }) => [styles.cardBodyPressable, pressed && styles.pressed]}
          accessibilityLabel={`Apri scheda ${vehicle.nickname}`}
        >
        {/* Header: Nickname + Plate + Urgency Badge */}
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <View style={styles.nicknameRow}>
              <Text style={styles.nickname} numberOfLines={1}>
                {vehicle.nickname}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.textMuted}
              />
            </View>
            <View style={styles.platePill}>
              <View style={styles.plateStripe}>
                <Text style={styles.plateCountry}>I</Text>
              </View>
              <Text style={styles.plateText}>{vehicle.plate}</Text>
            </View>
            {!hasCustomNickname && (
              <Text style={styles.autoNickHint}>Nickname = Targa</Text>
            )}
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

        {/* Countdown Box */}
        <View
          style={[
            styles.countdownBox,
            { backgroundColor: theme.bg, borderColor: theme.border },
          ]}
        >
          <View style={styles.countdownHeader}>
            <Ionicons name="time-outline" size={18} color={theme.accent} />
            <Text style={[styles.countdownLabel, { color: theme.badgeText }]}>
              {countdown.label}
            </Text>
          </View>
          <Text style={styles.countdownSublabel}>{countdown.sublabel}</Text>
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

        {/* Metadata Row */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={COLORS.textSecondary}
            />
            <Text style={styles.metaText}>
              Scadenza: <Text style={styles.metaBold}>{formatItalianDate(vehicle.revisionDate)}</Text>
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons
              name="notifications-outline"
              size={14}
              color={COLORS.textSecondary}
            />
            <Text style={styles.metaText}>
              {Platform.OS === 'web' ? `${notificationText} (app)` : notificationText}
            </Text>
          </View>
        </View>

        {/* Km & Gomme Row */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailChip}>
            <Ionicons
              name="speedometer-outline"
              size={14}
              color={currentKmText ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.metaText}>
              Km:{' '}
              <Text style={currentKmText ? styles.metaBold : styles.metaMuted}>
                {currentKmText ?? '—'}
              </Text>
            </Text>
          </View>

          <View style={styles.detailChip}>
            <Ionicons
              name="disc-outline"
              size={14}
              color={tireLabel ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.metaText}>
              Gomme:{' '}
              <Text style={tireLabel ? styles.metaBold : styles.metaMuted}>
                {tireLabel ?? '—'}
              </Text>
            </Text>
          </View>
        </View>

        {/* Assicurazione & Noleggio Row */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailChip}>
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color={insuranceText ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.metaText} numberOfLines={1}>
              Assic.:{' '}
              <Text style={insuranceText ? styles.metaBold : styles.metaMuted}>
                {insuranceText ?? '—'}
              </Text>
            </Text>
          </View>

          <View style={styles.detailChip}>
            <Ionicons
              name="business-outline"
              size={14}
              color={trimmedRentalAgency ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.metaText} numberOfLines={1}>
              Noleggio:{' '}
              <Text
                style={trimmedRentalAgency ? styles.metaBold : styles.metaMuted}
              >
                {trimmedRentalAgency ?? '—'}
              </Text>
            </Text>
          </View>
        </View>

        {/* Tagliando Row */}
        <View style={styles.serviceRow}>
          <Ionicons
            name="build-outline"
            size={14}
            color={serviceSummary ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={styles.metaText}>
            Ultimo tagliando:{' '}
            <Text style={serviceSummary ? styles.metaBold : styles.metaMuted}>
              {serviceSummary ?? 'non registrato'}
            </Text>
          </Text>
        </View>

        {/* Note aggiuntive */}
        {trimmedNotes && (
          <View style={styles.notesRow}>
            <Ionicons
              name="document-text-outline"
              size={14}
              color={COLORS.primary}
              style={styles.notesIcon}
            />
            <Text style={styles.notesText} numberOfLines={2}>
              <Text style={styles.notesLabel}>Note: </Text>
              {trimmedNotes}
            </Text>
          </View>
        )}
        </Pressable>

        {/* Actions */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => onEdit(vehicle)}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.editBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.primary} />
            <Text style={styles.editBtnText}>Modifica</Text>
          </Pressable>

          <Pressable
            onPress={() => onDelete(vehicle)}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.deleteBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            <Text style={styles.deleteBtnText}>Elimina</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  accentBar: {
    width: 6,
  },
  content: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  cardBodyPressable: {
    gap: 10,
  },
  nicknameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
    gap: 6,
  },
  nickname: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  platePill: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  plateStripe: {
    backgroundColor: COLORS.plateBlue,
    paddingHorizontal: 5,
    paddingVertical: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plateCountry: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  plateText: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  autoNickHint: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  countdownBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  countdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdownLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  countdownSublabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  metaBold: {
    fontWeight: '700',
    color: COLORS.text,
  },
  metaMuted: {
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  detailChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  notesIcon: {
    marginTop: 2,
  },
  notesText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.text,
  },
  notesLabel: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  editBtn: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  pressed: {
    opacity: 0.75,
  },
});
