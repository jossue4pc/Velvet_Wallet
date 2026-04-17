// src/screens/GastosScreen.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '../theme/phantomUI';

export default function GastosScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Gastos</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  text:      { color: colors.expense, fontSize: typography.xl },
});