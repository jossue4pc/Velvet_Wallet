// src/components/MonthSelector.jsx
import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors, typography, fonts, spacing } from '../theme/phantomUI';
import PhantomButton from './PhantomButton';

const MESES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
];

const SlideMonth = ({ mes, anio, color }) => {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim  = useRef(new Animated.Value(1)).current;
  const prevMes   = useRef(mes);

  useEffect(() => {
    if (prevMes.current === mes) return;
    const dir = mes > prevMes.current || (prevMes.current === 12 && mes === 1) ? 1 : -1;
    prevMes.current = mes;

    slideAnim.setValue(30 * dir);
    fadeAnim.setValue(0);

    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue:         0,
        friction:        8,
        tension:         120,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue:         1,
        duration:        250,
        useNativeDriver: true,
      }),
    ]).start();
  }, [mes]);

  return (
    <Animated.View style={[
      styles.monthTextContainer,
      { opacity: fadeAnim, transform: [{ translateX: slideAnim }] }
    ]}>
      <Text style={[styles.monthText, { color: colors.textPrimary }]}>
        {MESES[mes - 1].toUpperCase()}
      </Text>
      <Text style={styles.monthYear}>{anio}</Text>
    </Animated.View>
  );
};

export default function MonthSelector({ mes, anio, onPrev, onNext, color }) {
  const accentColor = color || colors.accent;

  return (
    <View style={[styles.monthSelector, { borderColor: colors.border }]}>
      <PhantomButton onPress={onPrev} style={[styles.monthBtn, { borderColor: accentColor + '66' }]}>
        <Text style={[styles.monthBtnText, { color: accentColor }]}>◂</Text>
      </PhantomButton>
      <SlideMonth mes={mes} anio={anio} color={accentColor} />
      <PhantomButton onPress={onNext} style={[styles.monthBtn, { borderColor: accentColor + '66' }]}>
        <Text style={[styles.monthBtnText, { color: accentColor }]}>▸</Text>
      </PhantomButton>
    </View>
  );
}

const styles = StyleSheet.create({
  monthSelector: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             spacing.lg,
    backgroundColor: colors.surface,
    borderRadius:    4,
    padding:         spacing.sm,
    borderWidth:     1,
  },
  monthBtn: {
    padding:         spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius:    4,
    borderWidth:     1,
    width:           40,
    height:          40,
    alignItems:      'center',
    justifyContent:  'center',
  },
  monthBtnText: {
    fontSize:   typography.lg,
    fontFamily: fonts.bold,
  },
  monthTextContainer: {
    alignItems: 'center',
    minWidth:   160,
  },
  monthText: {
    fontSize:      typography.lg,
    fontFamily:    fonts.bold,
    letterSpacing: 3,
  },
  monthYear: {
    color:         colors.textMuted,
    fontSize:      typography.xs,
    fontFamily:    fonts.medium,
    letterSpacing: 2,
  },
});