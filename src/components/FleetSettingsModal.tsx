import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

interface FleetSettingsModalProps {
  visible: boolean;
  userEmail: string;
  userName?: string;
  onClose: () => void;
  onSignOut: () => Promise<void>;
}

export function FleetSettingsModal({
  visible,
  userEmail,
  userName,
  onClose,
  onSignOut,
}: FleetSettingsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Account e Cloud</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.infoCard}>
            {Boolean(userName) && (
              <View style={styles.row}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.rowText} numberOfLines={1}>
                  {userName}
                </Text>
              </View>
            )}
            <View style={styles.row}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={COLORS.textSecondary}
              />
              <Text style={styles.rowText} numberOfLines={1}>
                {userEmail}
              </Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="cloud-done-outline" size={18} color={COLORS.ok} />
              <Text style={styles.rowText}>
                Dati personali sincronizzati in cloud
              </Text>
            </View>
          </View>

          <Pressable
            onPress={async () => {
              onClose();
              await onSignOut();
            }}
            style={({ pressed }) => [
              styles.dangerBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.dangerBtnText}>Esci dall’account</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  infoCard: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    marginBottom: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  dangerBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
  pressed: { opacity: 0.8 },
});
