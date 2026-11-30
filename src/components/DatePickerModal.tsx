import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { parseIsoDate, toIsoDate } from '../utils/dateUtils';

const MONTHS_IT = [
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

const WEEKDAYS_IT = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

interface DatePickerModalProps {
  visible: boolean;
  selectedIso: string | null;
  onSelect: (isoDate: string) => void;
  onClose: () => void;
}

export function DatePickerModal({
  visible,
  selectedIso,
  onSelect,
  onClose,
}: DatePickerModalProps) {
  const todayIso = toIsoDate(new Date());

  const [viewYear, setViewYear] = useState<number>(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(new Date().getMonth());

  useEffect(() => {
    if (!visible) return;
    const base = selectedIso ? parseIsoDate(selectedIso) : new Date();
    if (!Number.isNaN(base.getTime())) {
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
  }, [visible, selectedIso]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Monday-first index (0 = Mon, 6 = Sun)
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(new Date(viewYear, viewMonth, day));
      cells.push({ day, iso });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, iso: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Seleziona data</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {/* Month & Year Navigation */}
          <View style={styles.navRow}>
            <Pressable
              onPress={() => setViewYear((y) => y - 1)}
              style={styles.navBtn}
              accessibilityLabel="Anno precedente"
            >
              <Ionicons
                name="play-back-outline"
                size={16}
                color={COLORS.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={() => shiftMonth(-1)}
              style={styles.navBtn}
              accessibilityLabel="Mese precedente"
            >
              <Ionicons name="chevron-back" size={18} color={COLORS.text} />
            </Pressable>

            <Text style={styles.monthYearText}>
              {MONTHS_IT[viewMonth]} {viewYear}
            </Text>

            <Pressable
              onPress={() => shiftMonth(1)}
              style={styles.navBtn}
              accessibilityLabel="Mese successivo"
            >
              <Ionicons name="chevron-forward" size={18} color={COLORS.text} />
            </Pressable>
            <Pressable
              onPress={() => setViewYear((y) => y + 1)}
              style={styles.navBtn}
              accessibilityLabel="Anno successivo"
            >
              <Ionicons
                name="play-forward-outline"
                size={16}
                color={COLORS.textSecondary}
              />
            </Pressable>
          </View>

          {/* Weekday Headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS_IT.map((wd) => (
              <Text key={wd} style={styles.weekdayText}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.grid}>
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const isSelected = cell.iso === selectedIso;
              const isToday = cell.iso === todayIso;
              return (
                <Pressable
                  key={cell.iso}
                  onPress={() => {
                    onSelect(cell.iso!);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.dayCell,
                    isToday && !isSelected && styles.todayCell,
                    isSelected && styles.selectedCell,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isToday && !isSelected && styles.todayText,
                      isSelected && styles.selectedText,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                onSelect(todayIso);
                onClose();
              }}
              style={styles.todayBtn}
            >
              <Text style={styles.todayBtnText}>Oggi</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Chiudi</Text>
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
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  todayCell: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  selectedCell: {
    backgroundColor: COLORS.primary,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  todayText: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  selectedText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  todayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
