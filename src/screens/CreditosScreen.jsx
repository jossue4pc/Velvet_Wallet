// src/screens/CreditosScreen.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '../theme/phantomUI';

export default function CreditosScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Créditos</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  text:      { color: colors.credit, fontSize: typography.xl },
});