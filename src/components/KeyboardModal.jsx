// src/components/KeyboardModal.jsx
import React from 'react';
import {
  Modal, KeyboardAvoidingView, Platform,
  StyleSheet, View, ScrollView
} from 'react-native';
import { colors, borderRadius, spacing } from '../theme/phantomUI';

export default function KeyboardModal({ visible, onClose, children }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.overlay} />

        <View style={styles.card}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            bounces={false}
            contentContainerStyle={styles.scroll}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex:           1,
    justifyContent: 'flex-end',
  },
  overlay: {
    flex:            1,
    backgroundColor: colors.overlay,
  },
  card: {
    backgroundColor:      colors.surface,
    borderTopLeftRadius:  borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderWidth:          1,
    borderColor:          colors.border,
    maxHeight:            '85%',
  },
  scroll: {
    padding:       spacing.xl,
    gap:           spacing.lg,
    paddingBottom: spacing.xl * 2,
  },
});