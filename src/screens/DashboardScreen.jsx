// src/screens/DashboardScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, Animated
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { obtenerResumenMensual } from '../db/database';
import { colors, typography, spacing, borderRadius, shadows, fonts } from '../theme/phantomUI';
import AnimatedNumber  from '../components/AnimatedNumber';
import MonthSelector   from '../components/MonthSelector';

const formatCLP = (amount) => {
  return new Intl.NumberFormat('es-CL', {
    style:    'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount);
};

// ─── ANIMATED CARD ──────────────────────────────────────
const AnimatedCard = ({ children, delay = 0, style }) => {
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, delay, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={[{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }, style]}>
      {children}
    </Animated.View>
  );
};

// ─── ANIMATED PROGRESS BAR ──────────────────────────────
const AnimatedProgressBar = ({ percentage, color }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue:         percentage,
      duration:        800,
      delay:           300,
      useNativeDriver: false,
    }).start();
  }, [percentage]);
  const width = widthAnim.interpolate({
    inputRange:  [0, 100],
    outputRange: ['0%', '100%'],
  });
  return (
    <View style={styles.progressBarBg}>
      <Animated.View style={[styles.progressBarFill, { width, backgroundColor: color }]} />
    </View>
  );
};

// ─── FLOATING PARTICLES ─────────────────────────────────
const NUM_PARTICLES = 12;

const Particle = ({ index }) => {
  const x       = useRef(new Animated.Value(Math.random() * 300)).current;
  const y       = useRef(new Animated.Value(Math.random() * 120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale   = useRef(new Animated.Value(Math.random() * 0.6 + 0.2)).current;

  useEffect(() => {
    const duration = 3000 + Math.random() * 4000;
    const delay    = Math.random() * 3000;
    const startX   = Math.random() * 300;
    const startY   = Math.random() * 120;
    const endX     = startX + (Math.random() - 0.5) * 80;
    const endY     = startY - 40 - Math.random() * 40;

    const animate = () => {
      x.setValue(startX);
      y.setValue(startY);
      opacity.setValue(0);
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0.6, duration: duration * 0.3, useNativeDriver: true }),
          Animated.timing(x,       { toValue: endX, duration, useNativeDriver: true }),
          Animated.timing(y,       { toValue: endY, duration, useNativeDriver: true }),
        ]),
        Animated.timing(opacity, { toValue: 0, duration: duration * 0.3, useNativeDriver: true }),
      ]).start(() => animate());
    };
    animate();
  }, []);

  const symbols = ['◈', '◎', '▸', '◉', '✦', '·', '∙'];
  const symbol  = symbols[index % symbols.length];
  const colorsP = [colors.accent, colors.primary, colors.primaryLight, colors.textMuted];
  const color   = colorsP[index % colorsP.length];

  return (
    <Animated.Text style={{
      position:  'absolute',
      color,
      fontSize:  8 + Math.random() * 6,
      opacity,
      transform: [{ translateX: x }, { translateY: y }, { scale }],
    }}>
      {symbol}
    </Animated.Text>
  );
};
// ─── MAIN SCREEN ────────────────────────────────────────
export default function DashboardScreen() {
  const [mes,  setMes]  = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [resumen, setResumen] = useState({
    totalIngresos: 0, totalGastosFijos: 0, totalGastosVariables: 0,
    totalCreditos: 0, totalGastos: 0, saldoRestante: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const cargarResumen = useCallback(() => {
    setResumen(obtenerResumenMensual(mes, anio));
  }, [mes, anio]);

  useFocusEffect(
    useCallback(() => {
      const now = new Date();
      setMes(now.getMonth() + 1);
      setAnio(now.getFullYear());
    }, [])
  );

  useFocusEffect(useCallback(() => { cargarResumen(); }, [cargarResumen]));

  const onRefresh = () => { setRefreshing(true); cargarResumen(); setRefreshing(false); };

  const cambiarMes = (dir) => {
    let nuevoMes = mes + dir, nuevoAnio = anio;
    if (nuevoMes > 12) { nuevoMes = 1;  nuevoAnio++; }
    if (nuevoMes < 1)  { nuevoMes = 12; nuevoAnio--; }
    setMes(nuevoMes); setAnio(nuevoAnio);
  };

  const porcentajeGastado = resumen.totalIngresos > 0
    ? Math.min((resumen.totalGastos / resumen.totalIngresos) * 100, 100) : 0;
  const saldoColor    = resumen.saldoRestante >= 0 ? colors.income : colors.expense;
  const progressColor = porcentajeGastado > 80 ? colors.expense : colors.accent;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {/* HEADER */}
      <AnimatedCard delay={0}>
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerAccentBar} />
            <Text style={styles.headerTitle}>VELVET WALLET</Text>
            <View style={styles.headerAccentBar} />
          </View>
          <Text style={styles.headerSub}>// PANEL DE CONTROL //</Text>
          <View style={styles.headerUnderline} />
        </View>
      </AnimatedCard>

      {/* SELECTOR DE MES */}
      <AnimatedCard delay={80}>
        <MonthSelector
          mes={mes} anio={anio}
          onPrev={() => cambiarMes(-1)}
          onNext={() => cambiarMes(1)}
          color={colors.accent}
        />
      </AnimatedCard>

      {/* SALDO PRINCIPAL */}
      <AnimatedCard delay={160}>
        <View style={styles.balanceCard}>
          <View style={styles.balanceCornerTL} />
          <View style={styles.balanceCornerBR} />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {Array.from({ length: NUM_PARTICLES }).map((_, i) => (
              <Particle key={i} index={i} />
            ))}
          </View>
          <Text style={styles.balanceLabel}>◈ SALDO DISPONIBLE ◈</Text>
          <AnimatedNumber
            value={resumen.saldoRestante}
            style={[styles.balanceAmount, { color: saldoColor }]}
          />
          <View style={styles.progressContainer}>
            <AnimatedProgressBar percentage={porcentajeGastado} color={progressColor} />
            <Text style={styles.progressLabel}>{porcentajeGastado.toFixed(1)}% CONSUMIDO</Text>
          </View>
        </View>
      </AnimatedCard>

      {/* RESUMEN HEADER */}
      <AnimatedCard delay={240}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLine} />
          <Text style={styles.sectionTitle}>▸ RESUMEN ◂</Text>
          <View style={styles.sectionLine} />
        </View>
      </AnimatedCard>

      {/* STATS GRID */}
      <View style={styles.grid}>
        <AnimatedCard delay={300} style={styles.statCardWrapper}>
          <StatCard label="INGRESOS"     value={formatCLP(resumen.totalIngresos)}       color={colors.income}       icon="↑" />
        </AnimatedCard>
        <AnimatedCard delay={350} style={styles.statCardWrapper}>
          <StatCard label="TOTAL GASTOS" value={formatCLP(resumen.totalGastos)}          color={colors.expense}      icon="↓" />
        </AnimatedCard>
        <AnimatedCard delay={400} style={styles.statCardWrapper}>
          <StatCard label="GASTOS FIJOS" value={formatCLP(resumen.totalGastosFijos)}     color={colors.primary}      icon="◉" />
        </AnimatedCard>
        <AnimatedCard delay={450} style={styles.statCardWrapper}>
          <StatCard label="VARIABLES"    value={formatCLP(resumen.totalGastosVariables)} color={colors.primaryLight} icon="◎" />
        </AnimatedCard>
        <AnimatedCard delay={500} style={{ width: '100%' }}>
          <StatCard label="CRÉDITOS"     value={formatCLP(resumen.totalCreditos)}        color={colors.credit}       icon="◈" fullWidth />
        </AnimatedCard>
      </View>

      {/* DESGLOSE HEADER */}
      <AnimatedCard delay={560}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLine} />
          <Text style={styles.sectionTitle}>▸ DESGLOSE ◂</Text>
          <View style={styles.sectionLine} />
        </View>
      </AnimatedCard>

      {/* DESGLOSE */}
      <AnimatedCard delay={620}>
        <View style={styles.desgloceCard}>
          <View style={styles.desgloceCorner} />
          <DesgloceRow label="Ingresos"         value={formatCLP(resumen.totalIngresos)}              color={colors.income}  />
          <View style={styles.desgloceDivider} />
          <DesgloceRow label="Gastos Fijos"     value={`- ${formatCLP(resumen.totalGastosFijos)}`}     color={colors.expense} />
          <DesgloceRow label="Gastos Variables" value={`- ${formatCLP(resumen.totalGastosVariables)}`} color={colors.expense} />
          <DesgloceRow label="Cuotas Créditos"  value={`- ${formatCLP(resumen.totalCreditos)}`}        color={colors.credit}  />
          <View style={styles.desgloceDividerBold} />
          <DesgloceRow label="▸ SALDO FINAL"    value={formatCLP(resumen.saldoRestante)}              color={saldoColor} bold />
        </View>
      </AnimatedCard>
    </ScrollView>
  );
}

const StatCard = ({ label, value, color, icon, fullWidth }) => (
  <View style={[styles.statCard, fullWidth && styles.statCardFull]}>
    <View style={[styles.statAccentLine, { backgroundColor: color }]} />
    <Text style={[styles.statIcon, { color }]}>{icon}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
  </View>
);

const DesgloceRow = ({ label, value, color, bold }) => (
  <View style={styles.desgloceRow}>
    <Text style={[styles.desgloceLabel, bold && styles.desgloceBold]}>{label}</Text>
    <Text style={[styles.desgloceValue, { color }, bold && styles.desgloceBold]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content:   { padding: spacing.md, paddingTop: spacing.xl + 16, paddingBottom: spacing.xl, gap: spacing.md },

  header:          { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  headerTopRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.accent, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.accent, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.borderGlow, marginTop: spacing.xs },

  balanceCard:     { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.borderGlow, alignItems: 'center', gap: spacing.sm, overflow: 'hidden', ...shadows.glow },
  balanceCornerTL: { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.accent, borderTopLeftRadius: borderRadius.lg },
  balanceCornerBR: { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.accent, borderBottomRightRadius: borderRadius.lg },
  balanceLabel:    { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  balanceAmount:   { fontSize: typography.hero, fontFamily: fonts.bold },
  progressContainer: { width: '100%', gap: 6 },
  progressBarBg:   { width: '100%', height: 8, backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.pill, overflow: 'hidden' },
  progressBarFill: { height: 8, borderRadius: borderRadius.pill },
  progressLabel:   { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 2, textAlign: 'right' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.accent, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  grid:            { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCardWrapper: { width: '47.5%' },
  statCard:        { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: 4, overflow: 'hidden' },
  statCardFull:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statAccentLine:  { position: 'absolute', top: 0, left: 0, right: 0, height: 2 },
  statIcon:        { fontSize: typography.xl, fontFamily: fonts.bold, marginTop: spacing.xs },
  statLabel:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  statValue:       { fontSize: typography.md, fontFamily: fonts.bold },

  desgloceCard:        { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, overflow: 'hidden' },
  desgloceCorner:      { position: 'absolute', top: 0, right: 0, width: 0, height: 0, borderTopWidth: 24, borderLeftWidth: 24, borderTopColor: colors.primary, borderLeftColor: 'transparent' },
  desgloceRow:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  desgloceLabel:       { color: colors.textSecondary, fontSize: typography.md, fontFamily: fonts.medium },
  desgloceValue:       { fontSize: typography.md, fontFamily: fonts.semibold },
  desgloceBold:        { fontFamily: fonts.bold, fontSize: typography.lg },
  desgloceDivider:     { height: 1, backgroundColor: colors.border },
  desgloceDividerBold: { height: 1, backgroundColor: colors.primary, opacity: 0.5 },
});