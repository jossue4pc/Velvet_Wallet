// src/components/MoneyInput.jsx
import React, { useState } from 'react';
import { TextInput, StyleSheet } from 'react-native';
import { colors, typography, spacing, fonts } from '../theme/phantomUI';

export default function MoneyInput({ onChangeValue, placeholder, style }) {
  const [display, setDisplay] = useState('');

  const handleChange = (texto) => {
    const soloNumeros = texto.replace(/\D/g, '');
    const formateado  = soloNumeros ? parseInt(soloNumeros).toLocaleString('es-CL') : '';
    setDisplay(formateado);
    onChangeValue(soloNumeros ? parseFloat(soloNumeros) : 0);
  };

  return (
    <TextInput
      style={[styles.input, style]}
      placeholder={placeholder || 'Ej: 800.000'}
      placeholderTextColor={colors.textMuted}
      value={display}
      onChangeText={handleChange}
      keyboardType="numeric"
    />
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius:    4,
    borderWidth:     1,
    borderColor:     colors.border,
    padding:         spacing.md,
    color:           colors.textPrimary,
    fontSize:        typography.md,
    fontFamily:      fonts.medium,
  },
});