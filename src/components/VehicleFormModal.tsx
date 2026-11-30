import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, URGENCY_THEME } from '../constants/theme';
import { TIRE_TYPE_LABELS, TireType, Vehicle } from '../types/vehicle';
import { DatePickerModal } from './DatePickerModal';
import {
  formatItalianShortDate,
  getNotificationTriggerDate,
  getRevisionCountdown,
  maskItalianDateInput,
  parseIsoDate,
  parseItalianDateInput,
  toIsoDate,
} from '../utils/dateUtils';

export interface VehicleFormValues {
  plate: string;
  nickname: string;
  revisionDate: string; // ISO YYYY-MM-DD
  currentKm?: number;
  tireType?: TireType;
  lastServiceKm?: number;
  lastServiceDate?: string; // ISO YYYY-MM-DD
}

const TIRE_OPTIONS: Array<{ value: TireType | undefined; label: string }> = [
  { value: undefined, label: 'Non specificato' },
  { value: 'estive', label: TIRE_TYPE_LABELS.estive },
  { value: 'invernali', label: TIRE_TYPE_LABELS.invernali },
  { value: 'quattro_stagioni', label: TIRE_TYPE_LABELS.quattro_stagioni },
  { value: 'ms_neve', label: TIRE_TYPE_LABELS.ms_neve },
];

interface VehicleFormModalProps {
  visible: boolean;
  initialVehicle: Vehicle | null;
  onClose: () => void;
  onSubmit: (values: VehicleFormValues) => void;
}

export function VehicleFormModal({
  visible,
  initialVehicle,
  onClose,
  onSubmit,
}: VehicleFormModalProps) {
  const [plate, setPlate] = useState('');
  const [nickname, setNickname] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [currentKmInput, setCurrentKmInput] = useState('');
  const [tireType, setTireType] = useState<TireType | undefined>(undefined);
  const [tireDropdownOpen, setTireDropdownOpen] = useState(false);
  const [serviceKmInput, setServiceKmInput] = useState('');
  const [serviceDateInput, setServiceDateInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'revision' | 'service' | null>(
    null
  );

  useEffect(() => {
    if (!visible) return;
    if (initialVehicle) {
      setPlate(initialVehicle.plate);
      setNickname(
        initialVehicle.nickname.trim().toUpperCase() ===
          initialVehicle.plate.trim().toUpperCase()
          ? ''
          : initialVehicle.nickname
      );
      setDateInput(formatItalianShortDate(initialVehicle.revisionDate));
      setCurrentKmInput(
        initialVehicle.currentKm !== undefined
          ? String(initialVehicle.currentKm)
          : ''
      );
      setTireType(initialVehicle.tireType);
      setServiceKmInput(
        initialVehicle.lastServiceKm !== undefined
          ? String(initialVehicle.lastServiceKm)
          : ''
      );
      setServiceDateInput(
        initialVehicle.lastServiceDate
          ? formatItalianShortDate(initialVehicle.lastServiceDate)
          : ''
      );
    } else {
      setPlate('');
      setNickname('');
      setDateInput('');
      setCurrentKmInput('');
      setTireType(undefined);
      setServiceKmInput('');
      setServiceDateInput('');
    }
    setTireDropdownOpen(false);
    setError(null);
  }, [visible, initialVehicle]);

  const parsedIso = parseItalianDateInput(dateInput);
  const parsedServiceIso = parseItalianDateInput(serviceDateInput);
  const previewCountdown = parsedIso ? getRevisionCountdown(parsedIso) : null;
  const previewTrigger = parsedIso ? getNotificationTriggerDate(parsedIso) : null;

  const applyQuickOffset = (yearsToAdd: number, endOfMonth = false) => {
    const base = parsedIso ? parseIsoDate(parsedIso) : new Date();
    let next: Date;
    if (endOfMonth) {
      next = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    } else {
      next = new Date(
        base.getFullYear() + yearsToAdd,
        base.getMonth(),
        base.getDate()
      );
    }
    setDateInput(formatItalianShortDate(toIsoDate(next)));
    setError(null);
  };

  const handleSave = () => {
    const cleanPlate = plate.trim().toUpperCase().replace(/\s+/g, ' ');
    if (cleanPlate.length < 4) {
      setError('Inserisci una targa valida (almeno 4 caratteri).');
      return;
    }

    const isoDate = parseItalianDateInput(dateInput);
    if (!isoDate) {
      setError('Inserisci una data valida nel formato GG/MM/AAAA.');
      return;
    }

    const cleanCurrentKmDigits = currentKmInput.replace(/\D/g, '');
    const parsedCurrentKm = cleanCurrentKmDigits
      ? Number(cleanCurrentKmDigits)
      : undefined;

    const cleanKmDigits = serviceKmInput.replace(/\D/g, '');
    const parsedServiceKm = cleanKmDigits ? Number(cleanKmDigits) : undefined;

    let isoServiceDate: string | undefined;
    if (serviceDateInput.trim().length > 0) {
      const parsed = parseItalianDateInput(serviceDateInput);
      if (!parsed) {
        setError(
          'Data ultimo tagliando non valida (usa GG/MM/AAAA oppure lascia vuoto).'
        );
        return;
      }
      isoServiceDate = parsed;
    }

    const cleanNickname = nickname.trim() || cleanPlate;

    onSubmit({
      plate: cleanPlate,
      nickname: cleanNickname,
      revisionDate: isoDate,
      currentKm: parsedCurrentKm,
      tireType,
      lastServiceKm: parsedServiceKm,
      lastServiceDate: isoServiceDate,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {initialVehicle ? 'Modifica Veicolo' : 'Nuovo Veicolo'}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
            keyboardShouldPersistTaps="handled"
          >
            {/* Targa */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Targa <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={plate}
                onChangeText={(text) => {
                  setPlate(text.toUpperCase());
                  setError(null);
                }}
                placeholder="Es. GH 412 KL"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={12}
                style={[styles.input, styles.plateInput]}
              />
            </View>

            {/* Nickname */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nickname (opzionale)</Text>
              <TextInput
                value={nickname}
                onChangeText={setNickname}
                placeholder="Es. Furgone Ducato (se vuoto usa la targa)"
                placeholderTextColor={COLORS.textMuted}
                maxLength={40}
                style={styles.input}
              />
              <Text style={styles.helperText}>
                Se lasciato vuoto verrà impostata automaticamente la targa.
              </Text>
            </View>

            {/* Data scadenza */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Scadenza Revisione (GG/MM/AAAA) <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.dateInputRow}>
                <TextInput
                  value={dateInput}
                  onChangeText={(text) => {
                    setDateInput(maskItalianDateInput(text));
                    setError(null);
                  }}
                  placeholder="Es. 31/03/2027"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                  style={[styles.input, styles.dateTextInput]}
                />
                <Pressable
                  onPress={() => setPickerTarget('revision')}
                  style={styles.calendarBtn}
                  accessibilityLabel="Apri selettore data revisione"
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </Pressable>
              </View>

              <View style={styles.quickChipsRow}>
                <Pressable
                  onPress={() => applyQuickOffset(1)}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>+1 anno</Text>
                </Pressable>
                <Pressable
                  onPress={() => applyQuickOffset(2)}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>+2 anni</Text>
                </Pressable>
                <Pressable
                  onPress={() => applyQuickOffset(0, true)}
                  style={styles.chip}
                >
                  <Text style={styles.chipText}>Fine mese</Text>
                </Pressable>
              </View>
            </View>

            {/* Live Preview */}
            {previewCountdown && previewTrigger && (
              <View
                style={[
                  styles.previewBox,
                  {
                    backgroundColor: URGENCY_THEME[previewCountdown.urgency].bg,
                    borderColor: URGENCY_THEME[previewCountdown.urgency].border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.previewTitle,
                    { color: URGENCY_THEME[previewCountdown.urgency].badgeText },
                  ]}
                >
                  {previewCountdown.label}
                </Text>
                <Text style={styles.previewSubtitle}>
                  Notifica inizio mese:{' '}
                  {formatItalianShortDate(toIsoDate(previewTrigger))} alle 09:00
                </Text>
              </View>
            )}

            {/* Chilometri e Gomme (opzionali) */}
            <View style={styles.sectionDivider} />
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Chilometri attuali (opzionale)
              </Text>
              <TextInput
                value={currentKmInput}
                onChangeText={(text) => {
                  setCurrentKmInput(text.replace(/\D/g, ''));
                  setError(null);
                }}
                placeholder="Es. 92400"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                maxLength={7}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Treno di gomme (opzionale)</Text>
              <Pressable
                onPress={() => setTireDropdownOpen((open) => !open)}
                style={styles.dropdownTrigger}
              >
                <Text
                  style={[
                    styles.dropdownTriggerText,
                    !tireType && styles.dropdownPlaceholder,
                  ]}
                >
                  {tireType ? TIRE_TYPE_LABELS[tireType] : 'Seleziona tipo gomme...'}
                </Text>
                <Ionicons
                  name={tireDropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={COLORS.textSecondary}
                />
              </Pressable>

              {tireDropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {TIRE_OPTIONS.map((opt) => {
                    const isSelected = tireType === opt.value;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => {
                          setTireType(opt.value);
                          setTireDropdownOpen(false);
                        }}
                        style={[
                          styles.dropdownOption,
                          isSelected && styles.dropdownOptionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dropdownOptionText,
                            isSelected && styles.dropdownOptionTextSelected,
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={COLORS.primary}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Tagliando (opzionale) */}
            <View style={styles.sectionDivider} />
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Ultimo tagliando — Chilometri (opzionale)
              </Text>
              <TextInput
                value={serviceKmInput}
                onChangeText={(text) => {
                  setServiceKmInput(text.replace(/\D/g, ''));
                  setError(null);
                }}
                placeholder="Es. 85000"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                maxLength={7}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Data ultimo tagliando (opzionale)
              </Text>
              <View style={styles.dateInputRow}>
                <TextInput
                  value={serviceDateInput}
                  onChangeText={(text) => {
                    setServiceDateInput(maskItalianDateInput(text));
                    setError(null);
                  }}
                  placeholder="Es. 15/06/2026"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="number-pad"
                  maxLength={10}
                  style={[styles.input, styles.dateTextInput]}
                />
                <Pressable
                  onPress={() => setPickerTarget('service')}
                  style={styles.calendarBtn}
                  accessibilityLabel="Apri selettore data tagliando"
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </Pressable>
              </View>
            </View>

            {error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={onClose} style={[styles.btn, styles.cancelBtn]}>
              <Text style={styles.cancelBtnText}>Annulla</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={[styles.btn, styles.saveBtn]}>
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>
                {initialVehicle ? 'Salva modifiche' : 'Aggiungi veicolo'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <DatePickerModal
        visible={pickerTarget !== null}
        selectedIso={pickerTarget === 'service' ? parsedServiceIso : parsedIso}
        onSelect={(iso) => {
          const formatted = formatItalianShortDate(iso);
          if (pickerTarget === 'service') {
            setServiceDateInput(formatted);
          } else {
            setDateInput(formatted);
          }
          setError(null);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  formBody: {
    padding: 18,
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  required: {
    color: COLORS.danger,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  plateInput: {
    fontWeight: '800',
    letterSpacing: 1.2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateTextInput: {
    flex: 1,
  },
  calendarBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownTriggerText: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '600',
  },
  dropdownPlaceholder: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  dropdownMenu: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  dropdownOptionSelected: {
    backgroundColor: '#EFF6FF',
  },
  dropdownOptionText: {
    fontSize: 14,
    color: COLORS.text,
  },
  dropdownOptionTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 3,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  previewSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtn: {
    backgroundColor: COLORS.surfaceMuted,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
