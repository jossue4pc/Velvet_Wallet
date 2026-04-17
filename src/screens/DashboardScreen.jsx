// src/screens/DashboardScreen.jsx
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { obtenerResumenMensual } from '../db/database';
import { colors, typography, spacing, borderRadius, shadows } from '../theme/phantomUI';

const MESES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
];

const formatCLP = (amount) => {
  return new Intl.NumberFormat('es-CL', {
    style:    'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount);
};

export default function DashboardScreen() {
  const now     = new Date();
  const [mes,  setMes]  = useState(now.getMonth() + 1);
  const [anio, setAnio] = useState(now.getFullYear());
  const [resumen, setResumen] = useState({
    totalIngresos:        0,
    totalGastosFijos:     0,
    totalGastosVariables: 0,
    totalCreditos:        0,
    totalGastos:          0,
    saldoRestante:        0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const cargarResumen = useCallback(() => {
    const data = obtenerResumenMensual(mes, anio);
    setResumen(data);
  }, [mes, anio]);

  useFocusEffect(
    useCallback(() => { cargarResumen(); }, [cargarResumen])
  );

  const onRefresh = () => {
    setRefreshing(true);
    cargarResumen();
    setRefreshing(false);
  };

  const cambiarMes = (dir) => {
    let nuevoMes  = mes + dir;
    let nuevoAnio = anio;
    if (nuevoMes > 12) { nuevoMes = 1;  nuevoAnio++; }
    if (nuevoMes < 1)  { nuevoMes = 12; nuevoAnio--; }
    setMes(nuevoMes);
    setAnio(nuevoAnio);
  };

  const porcentajeGastado = resumen.totalIngresos > 0
    ? Math.min((resumen.totalGastos / resumen.totalIngresos) * 100, 100)
    : 0;

  const saldoColor = resumen.saldoRestante >= 0 ? colors.income : colors.expense;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerAccentBar} />
          <Text style={styles.headerTitle}>VELVET WALLET</Text>
          <View style={styles.headerAccentBar} />
        </View>
        <Text style={styles.headerSub}>// PANEL DE CONTROL //</Text>
        <View style={styles.headerUnderline} />
      </View>

      {/* SELECTOR DE MES */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={() => cambiarMes(-1)} style={styles.monthBtn}>
          <Text style={styles.monthBtnText}>◂</Text>
        </TouchableOpacity>
        <View style={styles.monthTextContainer}>
          <Text style={styles.monthText}>{MESES[mes - 1].toUpperCase()}</Text>
          <Text style={styles.monthYear}>{anio}</Text>
        </View>
        <TouchableOpacity onPress={() => cambiarMes(1)} style={styles.monthBtn}>
          <Text style={styles.monthBtnText}>▸</Text>
        </TouchableOpacity>
      </View>

      {/* SALDO PRINCIPAL */}
      <View style={styles.balanceCard}>
        <View style={styles.balanceCornerTL} />
        <View style={styles.balanceCornerBR} />
        <Text style={styles.balanceLabel}>◈ SALDO DISPONIBLE ◈</Text>
        <Text style={[styles.balanceAmount, { color: saldoColor }]}>
          {formatCLP(resumen.saldoRestante)}
        </Text>
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, {
              width:           `${porcentajeGastado}%`,
              backgroundColor: porcentajeGastado > 80 ? colors.expense : colors.accent,
            }]} />
            <View style={[styles.progressGlow, {
              width:           `${porcentajeGastado}%`,
              backgroundColor: porcentajeGastado > 80 ? colors.expense : colors.accent,
            }]} />
          </View>
          <Text style={styles.progressLabel}>
            {porcentajeGastado.toFixed(1)}% CONSUMIDO
          </Text>
        </View>
      </View>

      {/* STATS GRID */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionLine} />
        <Text style={styles.sectionTitle}>▸ RESUMEN ◂</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.grid}>
        <StatCard label="INGRESOS"       value={formatCLP(resumen.totalIngresos)}        color={colors.income}      icon="↑" />
        <StatCard label="TOTAL GASTOS"   value={formatCLP(resumen.totalGastos)}           color={colors.expense}     icon="↓" />
        <StatCard label="GASTOS FIJOS"   value={formatCLP(resumen.totalGastosFijos)}      color={colors.primary}     icon="◉" />
        <StatCard label="VARIABLES"      value={formatCLP(resumen.totalGastosVariables)}  color={colors.primaryLight}icon="◎" />
        <StatCard label="CRÉDITOS"       value={formatCLP(resumen.totalCreditos)}         color={colors.credit}      icon="◈" fullWidth />
      </View>

      {/* DESGLOSE */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionLine} />
        <Text style={styles.sectionTitle}>▸ DESGLOSE ◂</Text>
        <View style={styles.sectionLine} />
      </View>

      <View style={styles.desgloceCard}>
        <View style={styles.desgloceCorner} />
        <DesgloceRow label="Ingresos"         value={formatCLP(resumen.totalIngresos)}              color={colors.income}  />
        <View style={styles.desgloceDivider} />
        <DesgloceRow label="Gastos Fijos"     value={`- ${formatCLP(resumen.totalGastosFijos)}`}     color={colors.expense} />
        <DesgloceRow label="Gastos Variables" value={`- ${formatCLP(resumen.totalGastosVariables)}`} color={colors.expense} />
        <DesgloceRow label="Cuotas Créditos"  value={`- ${formatCLP(resumen.totalCreditos)}`}        color={colors.credit}  />
        <View style={styles.desgloceDividerBold} />
        <DesgloceRow label="▸ SALDO FINAL"   value={formatCLP(resumen.saldoRestante)}              color={saldoColor} bold />
      </View>

    </ScrollView>
  );
}

// ─── SUB COMPONENTES ────────────────────────────────────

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

// ─── STYLES ─────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.background,
  },
  content: {
    padding:        spacing.md,
    paddingTop:     spacing.xl + 16,
    paddingBottom:  spacing.xl,
    gap:            spacing.md,
  },

  // Header
  header: {
    alignItems:   'center',
    gap:          spacing.xs,
    marginBottom: spacing.sm,
  },
  headerTopRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            spacing.sm,
  },
  headerAccentBar: {
    width:           32,
    height:          3,
    backgroundColor: colors.accent,
    transform:       [{ skewX: '-20deg' }],
  },
  headerTitle: {
    color:         colors.accent,
    fontSize:      typography.xxl,
    fontWeight:    typography.black,
    letterSpacing: 6,
  },
  headerSub: {
    color:         colors.textMuted,
    fontSize:      typography.xs,
    letterSpacing: 3,
    fontWeight:    typography.bold,
  },
  headerUnderline: {
    width:           120,
    height:          1,
    backgroundColor: colors.borderGlow,
    marginTop:       spacing.xs,
  },

  // Month selector
  monthSelector: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             spacing.lg,
    backgroundColor: colors.surface,
    borderRadius:    borderRadius.md,
    padding:         spacing.sm,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  monthBtn: {
    padding:         spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius:    borderRadius.sm,
    borderWidth:     1,
    borderColor:     colors.primary,
    width:           40,
    height:          40,
    alignItems:      'center',
    justifyContent:  'center',
  },
  monthBtnText: {
    color:    colors.accent,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  monthTextContainer: {
    alignItems: 'center',
    minWidth:   160,
  },
  monthText: {
    color:         colors.textPrimary,
    fontSize:      typography.lg,
    fontWeight:    typography.black,
    letterSpacing: 3,
  },
  monthYear: {
    color:         colors.textMuted,
    fontSize:      typography.xs,
    letterSpacing: 2,
  },

  // Balance card
  balanceCard: {
    backgroundColor: colors.card,
    borderRadius:    borderRadius.lg,
    padding:         spacing.lg,
    borderWidth:     1,
    borderColor:     colors.borderGlow,
    alignItems:      'center',
    gap:             spacing.sm,
    overflow:        'hidden',
    ...shadows.glow,
  },
  balanceCornerTL: {
    position:        'absolute',
    top:             0,
    left:            0,
    width:           40,
    height:          40,
    borderTopWidth:  3,
    borderLeftWidth: 3,
    borderColor:     colors.accent,
    borderTopLeftRadius: borderRadius.lg,
  },
  balanceCornerBR: {
    position:         'absolute',
    bottom:           0,
    right:            0,
    width:            40,
    height:           40,
    borderBottomWidth: 3,
    borderRightWidth:  3,
    borderColor:       colors.accent,
    borderBottomRightRadius: borderRadius.lg,
  },
  balanceLabel: {
    color:         colors.textSecondary,
    fontSize:      typography.xs,
    letterSpacing: 3,
    fontWeight:    typography.bold,
  },
  balanceAmount: {
    fontSize:      typography.hero,
    fontWeight:    typography.black,
    letterSpacing: -1,
  },
  progressContainer: {
    width: '100%',
    gap:   6,
  },
  progressBarBg: {
    width:           '100%',
    height:          8,
    backgroundColor: colors.surfaceAlt,
    borderRadius:    borderRadius.pill,
    overflow:        'hidden',
  },
  progressBarFill: {
    position:     'absolute',
    height:       8,
    borderRadius: borderRadius.pill,
    opacity:      0.9,
  },
  progressGlow: {
    position:     'absolute',
    height:       8,
    borderRadius: borderRadius.pill,
    opacity:      0.3,
    top:          2,
  },
  progressLabel: {
    color:         colors.textMuted,
    fontSize:      typography.xs,
    letterSpacing: 2,
    textAlign:     'right',
  },

  // Section headers
  sectionHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            spacing.sm,
  },
  sectionLine: {
    flex:            1,
    height:          1,
    backgroundColor: colors.border,
  },
  sectionTitle: {
    color:         colors.accent,
    fontSize:      typography.xs,
    fontWeight:    typography.bold,
    letterSpacing: 3,
  },

  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           spacing.sm,
  },
  statCard: {
    backgroundColor: colors.card,
    borderRadius:    borderRadius.md,
    padding:         spacing.md,
    borderWidth:     1,
    borderColor:     colors.border,
    width:           '47.5%',
    gap:             4,
    overflow:        'hidden',
  },
  statCardFull: {
    width:          '100%',
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
  },
  statAccentLine: {
    position: 'absolute',
    top:      0,
    left:     0,
    right:    0,
    height:   2,
  },
  statIcon: {
    fontSize:   typography.xl,
    marginTop:  spacing.xs,
  },
  statLabel: {
    color:         colors.textMuted,
    fontSize:      typography.xs,
    letterSpacing: 1,
    fontWeight:    typography.bold,
  },
  statValue: {
    fontSize:   typography.md,
    fontWeight: typography.bold,
  },

  // Desgloce
  desgloceCard: {
    backgroundColor: colors.card,
    borderRadius:    borderRadius.md,
    padding:         spacing.md,
    borderWidth:     1,
    borderColor:     colors.border,
    gap:             spacing.sm,
    overflow:        'hidden',
  },
  desgloceCorner: {
    position:        'absolute',
    top:             0,
    right:           0,
    width:           0,
    height:          0,
    borderTopWidth:  24,
    borderLeftWidth: 24,
    borderTopColor:  colors.primary,
    borderLeftColor: 'transparent',
  },
  desgloceRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  desgloceLabel: {
    color:    colors.textSecondary,
    fontSize: typography.md,
  },
  desgloceValue: {
    fontSize:   typography.md,
    fontWeight: typography.medium,
  },
  desgloceBold: {
    fontWeight: typography.black,
    fontSize:   typography.lg,
  },
  desgloceDivider: {
    height:          1,
    backgroundColor: colors.border,
  },
  desgloceDividerBold: {
    height:          1,
    backgroundColor: colors.primary,
    opacity:         0.5,
  },
});