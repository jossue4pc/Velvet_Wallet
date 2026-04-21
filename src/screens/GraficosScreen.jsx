// src/screens/GraficosScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions, Animated, RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BarChart, LineChart } from 'react-native-chart-kit';
import { obtenerResumenMensual, obtenerDatosAnuales, obtenerGastosPorCategoria } from '../db/database';
import { colors, typography, spacing, borderRadius, fonts } from '../theme/phantomUI';
import MonthSelector from '../components/MonthSelector';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - spacing.md * 2 - 2;

const MESES_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const formatCLP = (amount) => {
  if (Math.abs(amount) >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
  if (Math.abs(amount) >= 1000)    return `$${(amount / 1000).toFixed(0)}K`;
  return `$${amount}`;
};

const formatCLPFull = (amount) => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency', currency: 'CLP', minimumFractionDigits: 0,
  }).format(amount);
};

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

// ─── DONA CUSTOM ────────────────────────────────────────
const DonaChart = ({ datos }) => {
  if (!datos || datos.length === 0) return null;

  const total    = datos.reduce((s, d) => s + d.total, 0);
  const donaColors = [
    colors.primary, colors.accent, colors.income, colors.credit,
    colors.expense, colors.primaryLight, '#FF8C42', '#A855F7',
  ];

  let acumulado = 0;
  const segmentos = datos.map((d, i) => {
    const porcentaje = d.total / total;
    const inicio     = acumulado;
    acumulado       += porcentaje;
    return { ...d, porcentaje, inicio, color: donaColors[i % donaColors.length] };
  });

  const size   = 160;
  const radio  = 60;
  const grosor = 24;
  const cx     = size / 2;
  const cy     = size / 2;

  const polarToCartesian = (angle, r) => ({
    x: cx + r * Math.cos(angle - Math.PI / 2),
    y: cy + r * Math.sin(angle - Math.PI / 2),
  });

  const arcPath = (inicio, fin, r) => {
    const start    = polarToCartesian(inicio * 2 * Math.PI, r);
    const end      = polarToCartesian(fin * 2 * Math.PI, r);
    const largeArc = fin - inicio > 0.5 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  };

  const Svg    = require('react-native-svg').Svg;
  const Path   = require('react-native-svg').Path;
  const Circle = require('react-native-svg').Circle;

  return (
    <View style={styles.donaContainer}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={radio} fill="transparent" stroke={colors.surfaceAlt} strokeWidth={grosor} />
        {segmentos.map((seg, i) => (
          <Path
            key={i}
            d={arcPath(seg.inicio, seg.inicio + seg.porcentaje, radio)}
            fill="transparent"
            stroke={seg.color}
            strokeWidth={grosor}
            strokeLinecap="butt"
          />
        ))}
      </Svg>
      <View style={styles.donaLeyenda}>
        {segmentos.map((seg, i) => (
          <View key={i} style={styles.donaLeyendaItem}>
            <View style={[styles.donaLeyendaDot, { backgroundColor: seg.color }]} />
            <Text style={styles.donaLeyendaText} numberOfLines={1}>
              {seg.categoria}
            </Text>
            <Text style={[styles.donaLeyendaValor, { color: seg.color }]}>
              {(seg.porcentaje * 100).toFixed(0)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const chartConfig = {
  backgroundGradientFrom:   colors.card,
  backgroundGradientTo:     colors.card,
  backgroundGradientFromOpacity: 0,
  backgroundGradientToOpacity:   0,
  color:        (opacity = 1) => `rgba(0, 207, 255, ${opacity})`,
  labelColor:   (opacity = 1) => `rgba(122, 165, 204, ${opacity})`,
  strokeWidth:  2,
  barPercentage: 0.6,
  useShadowColorFromDataset: false,
  propsForDots: {
    r:           '4',
    strokeWidth: '2',
    stroke:      colors.accent,
  },
  propsForBackgroundLines: {
    strokeDasharray: '',
    stroke:          colors.border,
    strokeWidth:     1,
  },
};

export default function GraficosScreen() {
  const now  = new Date();
  const [mes,  setMes]  = useState(now.getMonth() + 1);
  const [anio, setAnio] = useState(now.getFullYear());
  const [resumen,     setResumen]     = useState(null);
  const [datosAnuales, setDatosAnuales] = useState([]);
  const [categorias,  setCategorias]  = useState([]);
  const [refreshing,  setRefreshing]  = useState(false);

  const cargarDatos = useCallback(() => {
    setResumen(obtenerResumenMensual(mes, anio));
    setDatosAnuales(obtenerDatosAnuales(anio));
    setCategorias(obtenerGastosPorCategoria(mes, anio));
  }, [mes, anio]);

  useFocusEffect(useCallback(() => { cargarDatos(); }, [cargarDatos]));
  const onRefresh = () => { setRefreshing(true); cargarDatos(); setRefreshing(false); };

  const cambiarMes = (dir) => {
    let nuevoMes = mes + dir, nuevoAnio = anio;
    if (nuevoMes > 12) { nuevoMes = 1;  nuevoAnio++; }
    if (nuevoMes < 1)  { nuevoMes = 12; nuevoAnio--; }
    setMes(nuevoMes); setAnio(nuevoAnio);
  };

  // Datos para gráfico de barras (ingresos vs gastos)
  const barData = {
    labels:   MESES_SHORT,
    datasets: [
      {
        data:  datosAnuales.map(d => d.ingresos || 0),
        color: (opacity = 1) => `rgba(0, 229, 160, ${opacity})`,
      },
      {
        data:  datosAnuales.map(d => d.gastos || 0),
        color: (opacity = 1) => `rgba(255, 76, 106, ${opacity})`,
      },
    ],
    legend: ['Ingresos', 'Gastos'],
  };

  // Datos para gráfico de línea (saldo)
  const lineData = {
    labels:   MESES_SHORT,
    datasets: [
      {
        data:        datosAnuales.map(d => d.saldo || 0),
        color:       (opacity = 1) => `rgba(0, 207, 255, ${opacity})`,
        strokeWidth: 2,
      },
    ],
  };

  const hayDatos = datosAnuales.some(d => d.ingresos > 0 || d.gastos > 0);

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
            <Text style={styles.headerTitle}>GRÁFICOS</Text>
            <View style={styles.headerAccentBar} />
          </View>
          <Text style={styles.headerSub}>// ANÁLISIS FINANCIERO //</Text>
          <View style={styles.headerUnderline} />
        </View>
      </AnimatedCard>

      {/* SELECTOR MES */}
      <AnimatedCard delay={80}>
        <MonthSelector
          mes={mes} anio={anio}
          onPrev={() => cambiarMes(-1)}
          onNext={() => cambiarMes(1)}
          color={colors.primary}
        />
      </AnimatedCard>

      {/* RESUMEN MES */}
      {resumen && (
        <AnimatedCard delay={160}>
          <View style={styles.resumenCard}>
            <View style={styles.cornerTL} />
            <View style={styles.cornerBR} />
            <Text style={styles.resumenTitle}>◈ {MESES[mes-1].toUpperCase()} {anio} ◈</Text>
            <View style={styles.resumenRow}>
              <View style={styles.resumenStat}>
                <Text style={[styles.resumenValue, { color: colors.income }]}>
                  {formatCLPFull(resumen.totalIngresos)}
                </Text>
                <Text style={styles.resumenLabel}>INGRESOS</Text>
              </View>
              <View style={styles.resumenDivider} />
              <View style={styles.resumenStat}>
                <Text style={[styles.resumenValue, { color: colors.expense }]}>
                  {formatCLPFull(resumen.totalGastos)}
                </Text>
                <Text style={styles.resumenLabel}>GASTOS</Text>
              </View>
              <View style={styles.resumenDivider} />
              <View style={styles.resumenStat}>
                <Text style={[styles.resumenValue, { color: resumen.saldoRestante >= 0 ? colors.income : colors.expense }]}>
                  {formatCLPFull(resumen.saldoRestante)}
                </Text>
                <Text style={styles.resumenLabel}>SALDO</Text>
              </View>
            </View>
          </View>
        </AnimatedCard>
      )}

      {!hayDatos ? (
        <AnimatedCard delay={240}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>▦</Text>
            <Text style={styles.emptyText}>SIN DATOS SUFICIENTES</Text>
            <Text style={styles.emptySubtext}>Agrega ingresos y gastos para ver los gráficos</Text>
          </View>
        </AnimatedCard>
      ) : (
        <>
          {/* GRÁFICO BARRAS */}
          <AnimatedCard delay={240}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionLine} />
              <Text style={styles.sectionTitle}>▸ INGRESOS VS GASTOS ◂</Text>
              <View style={styles.sectionLine} />
            </View>
          </AnimatedCard>

          <AnimatedCard delay={300}>
            <View style={styles.chartCard}>
              <View style={styles.chartLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
                  <Text style={styles.legendText}>Ingresos</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
                  <Text style={styles.legendText}>Gastos</Text>
                </View>
              </View>
              <BarChart
                data={barData}
                width={CHART_WIDTH - spacing.md * 2}
                height={200}
                chartConfig={chartConfig}
                style={styles.chart}
                showValuesOnTopOfBars={false}
                withInnerLines={true}
                segments={4}
                yAxisLabel=""
                yAxisSuffix=""
                formatYLabel={(v) => formatCLP(parseFloat(v))}
                withLegend={false}
              />
            </View>
          </AnimatedCard>

          {/* GRÁFICO LÍNEA */}
          <AnimatedCard delay={380}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionLine} />
              <Text style={styles.sectionTitle}>▸ EVOLUCIÓN DEL SALDO ◂</Text>
              <View style={styles.sectionLine} />
            </View>
          </AnimatedCard>

          <AnimatedCard delay={440}>
            <View style={styles.chartCard}>
              <LineChart
                data={lineData}
                width={CHART_WIDTH - spacing.md * 2}
                height={200}
                chartConfig={{
                  ...chartConfig,
                  color: (opacity = 1) => `rgba(0, 207, 255, ${opacity})`,
                }}
                style={styles.chart}
                bezier
                withInnerLines={true}
                segments={4}
                yAxisLabel=""
                yAxisSuffix=""
                formatYLabel={(v) => formatCLP(parseFloat(v))}
                getDotColor={(dataPoint) => dataPoint >= 0 ? colors.income : colors.expense}
              />
            </View>
          </AnimatedCard>

          {/* GRÁFICO DONA */}
          {categorias.length > 0 && (
            <>
              <AnimatedCard delay={520}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionLine} />
                  <Text style={styles.sectionTitle}>▸ GASTOS POR CATEGORÍA ◂</Text>
                  <View style={styles.sectionLine} />
                </View>
              </AnimatedCard>

              <AnimatedCard delay={580}>
                <View style={styles.chartCard}>
                  <Text style={styles.chartSubtitle}>{MESES[mes-1]} {anio}</Text>
                  <DonaChart datos={categorias} />
                  <View style={styles.categoriasTotal}>
                    <Text style={styles.categoriasTotalLabel}>TOTAL GASTOS</Text>
                    <Text style={styles.categoriasTotalValue}>
                      {formatCLPFull(categorias.reduce((s, c) => s + c.total, 0))}
                    </Text>
                  </View>
                </View>
              </AnimatedCard>
            </>
          )}
        </>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content:   { padding: spacing.md, paddingTop: spacing.xl + 16, gap: spacing.md },

  header:          { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  headerTopRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.primary, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.primary, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.primary + '44', marginTop: spacing.xs },

  resumenCard:    { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.primary + '44', gap: spacing.sm, overflow: 'hidden', shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  cornerTL:       { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.primary, borderTopLeftRadius: borderRadius.lg },
  cornerBR:       { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.primary, borderBottomRightRadius: borderRadius.lg },
  resumenTitle:   { color: colors.primary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3, textAlign: 'center' },
  resumenRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resumenStat:    { flex: 1, alignItems: 'center', gap: 2 },
  resumenValue:   { fontSize: typography.sm, fontFamily: fonts.bold },
  resumenLabel:   { color: colors.textMuted, fontSize: typography.xs - 1, fontFamily: fonts.bold, letterSpacing: 1 },
  resumenDivider: { width: 1, height: 32, backgroundColor: colors.border },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.primary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  emptyCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm },
  emptyIcon:    { fontSize: 40, color: colors.textMuted },
  emptyText:    { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  emptySubtext: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium, textAlign: 'center' },

  chartCard:      { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', overflow: 'hidden' },
  chart:          { borderRadius: borderRadius.sm, marginTop: spacing.xs },
  chartSubtitle:  { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 2, marginBottom: spacing.sm },
  chartLegend:    { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.sm },
  legendItem:     { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot:      { width: 8, height: 8, borderRadius: 4 },
  legendText:     { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.semibold },

  donaContainer:    { flexDirection: 'row', alignItems: 'center', gap: spacing.md, width: '100%' },
  donaLeyenda:      { flex: 1, gap: spacing.xs },
  donaLeyendaItem:  { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  donaLeyendaDot:   { width: 8, height: 8, borderRadius: 4 },
  donaLeyendaText:  { flex: 1, color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.medium },
  donaLeyendaValor: { fontSize: typography.xs, fontFamily: fonts.bold },

  categoriasTotal:      { marginTop: spacing.md, alignItems: 'center', gap: 2 },
  categoriasTotalLabel: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  categoriasTotalValue: { color: colors.primary, fontSize: typography.lg, fontFamily: fonts.bold },
});