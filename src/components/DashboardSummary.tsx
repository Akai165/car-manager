import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants/theme';
import { FilterType } from '../types/vehicle';

interface DashboardSummaryProps {
  total: number;
  urgentCount: number;
  warningCount: number;
  okCount: number;
  activeFilter: FilterType;
  onSelectFilter: (filter: FilterType) => void;
}

interface SummaryItem {
  key: FilterType;
  label: string;
  count: number;
  accent: string;
  bg: string;
}

export function DashboardSummary({
  total,
  urgentCount,
  warningCount,
  okCount,
  activeFilter,
  onSelectFilter,
}: DashboardSummaryProps) {
  const items: SummaryItem[] = [
    {
      key: 'all',
      label: 'Tutti',
      count: total,
      accent: COLORS.primary,
      bg: COLORS.primaryLight,
    },
    {
      key: 'urgent',
      label: 'Urgenti',
      count: urgentCount,
      accent: COLORS.danger,
      bg: COLORS.dangerBg,
    },
    {
      key: 'warning',
      label: 'In arrivo',
      count: warningCount,
      accent: COLORS.warning,
      bg: COLORS.warningBg,
    },
    {
      key: 'ok',
      label: 'Regolari',
      count: okCount,
      accent: COLORS.ok,
      bg: COLORS.okBg,
    },
  ];

  return (
    <View style={styles.row}>
      {items.map((item) => {
        const isActive = activeFilter === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelectFilter(item.key)}
            style={({ pressed }) => [
              styles.card,
              isActive && { borderColor: item.accent, backgroundColor: item.bg },
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.dot, { backgroundColor: item.accent }]} />
            <Text style={[styles.count, { color: isActive ? item.accent : COLORS.text }]}>
              {item.count}
            </Text>
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 6,
  },
  count: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
