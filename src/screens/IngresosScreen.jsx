// src/screens/IngresosScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Animated, RefreshControl, Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { setConfig, getConfig, agregarIngresoExtra, obtenerIngresosExtra, eliminarIngresoExtra } from '../db/database';
import { colors, typography, spacing, borderRadius, fonts } from '../theme/phantomUI';
import MonthSelector from '../components/MonthSelector';
import PhantomButton from '../components/PhantomButton';

const MESES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
];

const formatCLP = (amount) => {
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

export default function IngresosScreen() {
  const [mes,  setMes]  = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());

  const [sueldoBase,    setSueldoBase]    = useState(0);
  const [ingresosExtra, setIngresosExtra] = useState([]);
  const [refreshing,    setRefreshing]    = useState(false);

  const [modalSueldo,  setModalSueldo]  = useState(false);
  const [nuevoSueldo,  setNuevoSueldo]  = useState('');
  const [modalExtra,   setModalExtra]   = useState(false);
  const [descripcion,  setDescripcion]  = useState('');
  const [monto,        setMonto]        = useState('');

  const cargarDatos = useCallback(() => {
    setSueldoBase(parseFloat(getConfig('sueldo_base', '0')));
    setIngresosExtra(obtenerIngresosExtra(mes, anio));
  }, [mes, anio]);

  useFocusEffect(
    useCallback(() => {
      const now = new Date();
      setMes(now.getMonth() + 1);
      setAnio(now.getFullYear());
    }, [])
  );

  useFocusEffect(useCallback(() => { cargarDatos(); }, [cargarDatos]));
  const onRefresh = () => { setRefreshing(true); cargarDatos(); setRefreshing(false); };

  const cambiarMes = (dir) => {
    let nuevoMes = mes + dir, nuevoAnio = anio;
    if (nuevoMes > 12) { nuevoMes = 1;  nuevoAnio++; }
    if (nuevoMes < 1)  { nuevoMes = 12; nuevoAnio--; }
    setMes(nuevoMes); setAnio(nuevoAnio);
  };

  const totalExtra    = ingresosExtra.reduce((sum, i) => sum + i.monto, 0);
  const totalIngresos = sueldoBase + totalExtra;

  const handleGuardarSueldo = () => {
    const montoNum = parseFloat(nuevoSueldo.replace(/\./g, '').replace(',', '.'));
    if (isNaN(montoNum) || montoNum < 0) { Alert.alert('Error', 'Ingresa un monto válido'); return; }
    setConfig('sueldo_base', montoNum);
    setModalSueldo(false);
    setNuevoSueldo('');
    cargarDatos();
  };

  const handleAgregarExtra = () => {
    if (!descripcion.trim() || !monto.trim()) { Alert.alert('Error', 'Completa todos los campos'); return; }
    const montoNum = parseFloat(monto.replace(/\./g, '').replace(',', '.'));
    if (isNaN(montoNum) || montoNum <= 0) { Alert.alert('Error', 'Ingresa un monto válido'); return; }
    agregarIngresoExtra(descripcion.trim(), montoNum, mes, anio);
    setDescripcion(''); setMonto('');
    setModalExtra(false);
    cargarDatos();
  };

  const handleEliminarExtra = (id, desc) => {
    Alert.alert('◈ ELIMINAR', `¿Eliminar "${desc}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarIngresoExtra(id); cargarDatos(); } },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        {/* HEADER */}
        <AnimatedCard delay={0}>
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <View style={styles.headerAccentBar} />
              <Text style={styles.headerTitle}>INGRESOS</Text>
              <View style={styles.headerAccentBar} />
            </View>
            <Text style={styles.headerSub}>// REGISTRO DE ENTRADAS //</Text>
            <View style={styles.headerUnderline} />
          </View>
        </AnimatedCard>

        {/* SELECTOR MES */}
        <AnimatedCard delay={80}>
          <MonthSelector
            mes={mes} anio={anio}
            onPrev={() => cambiarMes(-1)}
            onNext={() => cambiarMes(1)}
            color={colors.income}
          />
        </AnimatedCard>

        {/* TOTAL CARD */}
        <AnimatedCard delay={160}>
          <View style={styles.totalCard}>
            <View style={styles.cornerTL} />
            <View style={styles.cornerBR} />
            <Text style={styles.totalLabel}>◈ TOTAL INGRESOS ◈</Text>
            <Text style={styles.totalAmount}>{formatCLP(totalIngresos)}</Text>
            <View style={styles.totalRow}>
              <Text style={styles.totalSub}>Sueldo: {formatCLP(sueldoBase)}</Text>
              <Text style={styles.totalSub}>Extra: {formatCLP(totalExtra)}</Text>
            </View>
          </View>
        </AnimatedCard>

        {/* SUELDO BASE */}
        <AnimatedCard delay={240}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLine} />
            <Text style={styles.sectionTitle}>▸ SUELDO BASE ◂</Text>
            <View style={styles.sectionLine} />
          </View>
        </AnimatedCard>

        <AnimatedCard delay={300}>
          <View style={styles.sueldoCard}>
            <View style={styles.sueldoAccent} />
            <View style={styles.sueldoInfo}>
              <Text style={styles.sueldoLabel}>SUELDO MENSUAL</Text>
              <Text style={styles.sueldoMonto}>{formatCLP(sueldoBase)}</Text>
              <Text style={styles.sueldoSub}>Aplica todos los meses</Text>
            </View>
            <PhantomButton
              style={styles.editBtn}
              onPress={() => { setNuevoSueldo(String(sueldoBase)); setModalSueldo(true); }}
            >
              <Text style={styles.editBtnText}>EDITAR</Text>
            </PhantomButton>
          </View>
        </AnimatedCard>

        {/* INGRESOS EXTRA */}
        <AnimatedCard delay={380}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLine} />
            <Text style={styles.sectionTitle}>▸ INGRESOS EXTRA ◂</Text>
            <View style={styles.sectionLine} />
          </View>
        </AnimatedCard>

        {ingresosExtra.length === 0 ? (
          <AnimatedCard delay={440}>
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>↑</Text>
              <Text style={styles.emptyText}>SIN INGRESOS EXTRA</Text>
              <Text style={styles.emptySubtext}>Toca + para agregar bonos, freelance, etc.</Text>
            </View>
          </AnimatedCard>
        ) : (
          ingresosExtra.map((item, index) => (
            <AnimatedCard key={item.id} delay={440 + index * 60}>
              <View style={styles.extraCard}>
                <View style={styles.extraAccent} />
                <View style={styles.extraInfo}>
                  <Text style={styles.extraDesc}>{item.descripcion}</Text>
                  <Text style={styles.extraFecha}>{MESES[mes - 1]} {anio}</Text>
                </View>
                <View style={styles.extraRight}>
                  <Text style={styles.extraMonto}>{formatCLP(item.monto)}</Text>
                  <PhantomButton
                    onPress={() => handleEliminarExtra(item.id, item.descripcion)}
                    style={styles.deleteBtn}
                  >
                    <Text style={styles.deleteBtnText}>✕</Text>
                  </PhantomButton>
                </View>
              </View>
            </AnimatedCard>
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <PhantomButton style={styles.fab} onPress={() => setModalExtra(true)}>
        <Text style={styles.fabText}>+</Text>
      </PhantomButton>

      {/* MODAL SUELDO */}
      <Modal visible={modalSueldo} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalCornerTL} />
            <View style={styles.modalCornerBR} />
            <Text style={styles.modalTitle}>◈ SUELDO BASE</Text>
            <Text style={styles.modalSubtitle}>Este monto se usará en todos los meses automáticamente</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MONTO MENSUAL (CLP)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 800000"
                placeholderTextColor={colors.textMuted}
                value={nuevoSueldo}
                onChangeText={setNuevoSueldo}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.modalButtons}>
              <PhantomButton style={styles.cancelBtn} onPress={() => { setModalSueldo(false); setNuevoSueldo(''); }}>
                <Text style={styles.cancelBtnText}>CANCELAR</Text>
              </PhantomButton>
              <PhantomButton style={styles.confirmBtn} onPress={handleGuardarSueldo}>
                <Text style={styles.confirmBtnText}>GUARDAR</Text>
              </PhantomButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL INGRESO EXTRA */}
      <Modal visible={modalExtra} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalCornerTL} />
            <View style={styles.modalCornerBR} />
            <Text style={styles.modalTitle}>◈ INGRESO EXTRA</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>DESCRIPCIÓN</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Freelance, Bono..."
                placeholderTextColor={colors.textMuted}
                value={descripcion}
                onChangeText={setDescripcion}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MONTO (CLP)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 150000"
                placeholderTextColor={colors.textMuted}
                value={monto}
                onChangeText={setMonto}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.modalButtons}>
              <PhantomButton style={styles.cancelBtn} onPress={() => { setModalExtra(false); setDescripcion(''); setMonto(''); }}>
                <Text style={styles.cancelBtnText}>CANCELAR</Text>
              </PhantomButton>
              <PhantomButton style={styles.confirmBtn} onPress={handleAgregarExtra}>
                <Text style={styles.confirmBtnText}>CONFIRMAR</Text>
              </PhantomButton>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content:   { padding: spacing.md, paddingTop: spacing.xl + 16, gap: spacing.md },

  header:          { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  headerTopRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.income, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.income, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.income + '44', marginTop: spacing.xs },

  totalCard:   { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.income + '44', alignItems: 'center', gap: spacing.xs, overflow: 'hidden', shadowColor: colors.income, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  cornerTL:    { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.income, borderTopLeftRadius: borderRadius.lg },
  cornerBR:    { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.income, borderBottomRightRadius: borderRadius.lg },
  totalLabel:  { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  totalAmount: { color: colors.income, fontSize: typography.hero, fontFamily: fonts.bold },
  totalRow:    { flexDirection: 'row', gap: spacing.lg },
  totalSub:    { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium, letterSpacing: 1 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.income, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  sueldoCard:   { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, overflow: 'hidden' },
  sueldoAccent: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 3, backgroundColor: colors.income },
  sueldoInfo:   { flex: 1, gap: 2 },
  sueldoLabel:  { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  sueldoMonto:  { color: colors.income, fontSize: typography.xl, fontFamily: fonts.bold },
  sueldoSub:    { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  editBtn:      { backgroundColor: colors.income + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.income + '66', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  editBtnText:  { color: colors.income, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },

  emptyCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm },
  emptyIcon:    { fontSize: 40, color: colors.textMuted },
  emptyText:    { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  emptySubtext: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },

  extraCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, overflow: 'hidden' },
  extraAccent:  { position: 'absolute', top: 0, left: 0, bottom: 0, width: 3, backgroundColor: colors.primaryLight },
  extraInfo:    { flex: 1, gap: 2 },
  extraDesc:    { color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.semibold },
  extraFecha:   { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium, letterSpacing: 1 },
  extraRight:   { alignItems: 'flex-end', gap: spacing.xs },
  extraMonto:   { color: colors.primaryLight, fontSize: typography.lg, fontFamily: fonts.bold },
  deleteBtn:    { backgroundColor: colors.expense + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.expense + '44', paddingHorizontal: spacing.sm, paddingVertical: 2 },
  deleteBtnText:{ color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold },

  fab:     { position: 'absolute', bottom: 100, right: spacing.lg, width: 56, height: 56, borderRadius: 4, backgroundColor: colors.income, alignItems: 'center', justifyContent: 'center', shadowColor: colors.income, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8, transform: [{ skewX: '-5deg' }] },
  fabText: { color: colors.background, fontSize: 28, fontFamily: fonts.bold, marginTop: -2 },

  modalOverlay:  { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalCard:     { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, gap: spacing.lg, overflow: 'hidden' },
  modalCornerTL: { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.income, borderTopLeftRadius: borderRadius.xl },
  modalCornerBR: { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.income },
  modalTitle:    { color: colors.income, fontSize: typography.xl, fontFamily: fonts.bold, letterSpacing: 3, textAlign: 'center' },
  modalSubtitle: { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.medium, textAlign: 'center', marginTop: -spacing.sm },
  inputGroup:    { gap: spacing.xs },
  inputLabel:    { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  input:         { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.medium },
  modalButtons:  { flexDirection: 'row', gap: spacing.sm },
  cancelBtn:     { flex: 1, padding: spacing.md, borderRadius: 4, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelBtnText: { color: colors.textSecondary, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  confirmBtn:    { flex: 1, padding: spacing.md, borderRadius: 4, backgroundColor: colors.income, alignItems: 'center' },
  confirmBtnText:{ color: colors.background, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
});