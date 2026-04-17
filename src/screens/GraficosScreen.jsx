// src/screens/GraficosScreen.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '../theme/phantomUI';

export default function GraficosScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Gráficos</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  text:      { color: colors.primary, fontSize: typography.xl },
});