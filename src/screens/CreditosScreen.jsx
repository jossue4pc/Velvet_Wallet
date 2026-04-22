// src/screens/CreditosScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TextInput, Modal, Animated, RefreshControl, Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { agregarCredito, obtenerCreditos, pagarCuota, setCuotasPagadas, editarCredito, eliminarCredito } from '../db/database';
import { colors, typography, spacing, borderRadius, fonts } from '../theme/phantomUI';
import PhantomButton from '../components/PhantomButton';
import MoneyInput from '../components/MoneyInput';
import KeyboardModal from '../components/KeyboardModal';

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

const CreditProgressBar = ({ porcentaje, color }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: porcentaje, duration: 800, delay: 300, useNativeDriver: false,
    }).start();
  }, [porcentaje]);
  const width = widthAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return (
    <View style={styles.progressBg}>
      <Animated.View style={[styles.progressFill, { width, backgroundColor: color }]} />
    </View>
  );
};

export default function CreditosScreen() {
  const [creditos,     setCreditos]     = useState([]);
  const [refreshing,   setRefreshing]   = useState(false);
  const [modalNuevo,   setModalNuevo]   = useState(false);
  const [modalEditar,  setModalEditar]  = useState(false);
  const [editando,     setEditando]     = useState(null);

  // Campos nuevo crédito
  const [desc,           setDesc]           = useState('');
  const [montoTotal,     setMontoTotal]     = useState('');
  const [cuotasTotal,    setCuotasTotal]    = useState('');
  const [diaVencimiento, setDiaVencimiento] = useState('1');

  // Campos editar
  const [editDesc,      setEditDesc]      = useState('');
  const [editDia,       setEditDia]       = useState('');
  const [editCuotasPag, setEditCuotasPag] = useState('');

  const cargarDatos = useCallback(() => {
    setCreditos(obtenerCreditos());
  }, []);

  useFocusEffect(useCallback(() => { cargarDatos(); }, [cargarDatos]));
  const onRefresh = () => { setRefreshing(true); cargarDatos(); setRefreshing(false); };

  const totalCuotas = creditos.reduce((sum, c) => sum + c.monto_cuota, 0);
  const totalDeuda  = creditos.reduce((sum, c) => sum + (c.monto_cuota * (c.cuotas_total - c.cuotas_pagadas)), 0);

  const montoCuotaCalc = () => {
    const mt = parseFloat(montoTotal.replace(/\./g, '').replace(',', '.'));
    const ct = parseInt(cuotasTotal);
    if (!isNaN(mt) && !isNaN(ct) && ct > 0) return Math.ceil(mt / ct);
    return null;
  };

  const handleAgregar = () => {
    if (!desc.trim() || !montoTotal || !cuotasTotal.trim()) {
      Alert.alert('Error', 'Completa todos los campos'); return;
    }
    const mt = parseFloat(montoTotal);
    const ct = parseInt(cuotasTotal);
    const dv = parseInt(diaVencimiento) || 1;
    if (isNaN(mt) || isNaN(ct) || ct <= 0) { Alert.alert('Error', 'Valores inválidos'); return; }
    const mc = Math.ceil(mt / ct);
    agregarCredito(desc.trim(), mt, ct, mc, dv);
    setDesc(''); setMontoTotal(''); setCuotasTotal(''); setDiaVencimiento('1');
    setModalNuevo(false);
    cargarDatos();
  };

  const abrirEditar = (item) => {
    setEditando(item);
    setEditDesc(item.descripcion);
    setEditDia(String(item.dia_vencimiento));
    setEditCuotasPag(String(item.cuotas_pagadas));
    setModalEditar(true);
  };

  const handleEditar = () => {
    if (!editDesc.trim()) { Alert.alert('Error', 'Ingresa una descripción'); return; }
    const cuotas = parseInt(editCuotasPag);
    const dia    = parseInt(editDia) || 1;
    if (isNaN(cuotas) || cuotas < 0 || cuotas > editando.cuotas_total) {
      Alert.alert('Error', `Las cuotas pagadas deben estar entre 0 y ${editando.cuotas_total}`); return;
    }
    editarCredito(editando.id, editDesc.trim(), dia);
    setCuotasPagadas(editando.id, cuotas);
    setModalEditar(false);
    cargarDatos();
  };

  const handlePagarTotal = (item) => {
    Alert.alert('◈ PAGAR TOTAL', `¿Marcar "${item.descripcion}" como completamente pagado?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => {
        setCuotasPagadas(item.id, item.cuotas_total);
        cargarDatos();
      }},
    ]);
  };

  const handlePagarCuota = (id, desc) => {
    Alert.alert('◈ PAGAR CUOTA', `¿Registrar pago de cuota para "${desc}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => { pagarCuota(id); cargarDatos(); } },
    ]);
  };

  const handleEliminar = (id, desc) => {
    Alert.alert('◈ ELIMINAR', `¿Eliminar crédito "${desc}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarCredito(id); cargarDatos(); } },
    ]);
  };

  const cuotaPreview = montoCuotaCalc();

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
              <Text style={styles.headerTitle}>CRÉDITOS</Text>
              <View style={styles.headerAccentBar} />
            </View>
            <Text style={styles.headerSub}>// GESTIÓN DE DEUDAS //</Text>
            <View style={styles.headerUnderline} />
          </View>
        </AnimatedCard>

        {/* RESUMEN CARD */}
        <AnimatedCard delay={80}>
          <View style={styles.totalCard}>
            <View style={styles.cornerTL} />
            <View style={styles.cornerBR} />
            <Text style={styles.totalLabel}>◈ RESUMEN DE CRÉDITOS ◈</Text>
            <Text style={styles.totalAmount}>{formatCLP(totalDeuda)}</Text>
            <Text style={styles.totalSub}>DEUDA TOTAL RESTANTE</Text>
            <View style={styles.totalRow}>
              <View style={styles.totalStat}>
                <Text style={styles.totalStatValue}>{formatCLP(totalCuotas)}</Text>
                <Text style={styles.totalStatLabel}>CUOTA MENSUAL</Text>
              </View>
              <View style={styles.totalDivider} />
              <View style={styles.totalStat}>
                <Text style={styles.totalStatValue}>{creditos.length}</Text>
                <Text style={styles.totalStatLabel}>CRÉDITOS ACTIVOS</Text>
              </View>
            </View>
          </View>
        </AnimatedCard>

        {/* SECTION HEADER */}
        <AnimatedCard delay={160}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLine} />
            <Text style={styles.sectionTitle}>▸ CRÉDITOS ACTIVOS ◂</Text>
            <View style={styles.sectionLine} />
          </View>
        </AnimatedCard>

        {/* LISTA */}
        {creditos.length === 0 ? (
          <AnimatedCard delay={220}>
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>◎</Text>
              <Text style={styles.emptyText}>SIN CRÉDITOS ACTIVOS</Text>
              <Text style={styles.emptySubtext}>Toca + para registrar un crédito o préstamo</Text>
            </View>
          </AnimatedCard>
        ) : (
          creditos.map((item, index) => {
            const porcentaje      = (item.cuotas_pagadas / item.cuotas_total) * 100;
            const cuotasRestantes = item.cuotas_total - item.cuotas_pagadas;
            const deudaRestante   = cuotasRestantes * item.monto_cuota;
            const completado      = cuotasRestantes === 0;
            const progressColor   = completado ? colors.income : porcentaje > 60 ? colors.accent : colors.credit;

            // Calcular fecha estimada de término
            const calcularFechaTermino = () => {
              if (completado) return null;
              const hoy      = new Date();
              const fecha    = new Date(hoy.getFullYear(), hoy.getMonth() + cuotasRestantes, 1);
              return fecha.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
            };
            const fechaTermino = calcularFechaTermino();

            return (
              <AnimatedCard key={item.id} delay={220 + index * 80}>
                <View style={[styles.creditoCard, completado && styles.creditoCardDone]}>
                  <View style={[styles.creditoAccent, { backgroundColor: progressColor }]} />

                  <View style={styles.creditoHeader}>
                    <Text style={styles.creditoDesc}>{item.descripcion}</Text>
                    <View style={styles.creditoHeaderRight}>
                      <Text style={[styles.creditoEstado, { color: progressColor }]}>
                        {completado ? '✓ PAGADO' : `DÍA ${item.dia_vencimiento}`}
                      </Text>
                      {!completado && fechaTermino && (
                        <Text style={styles.creditoFechaTermino}>
                          Termina: {fechaTermino}
                        </Text>
                      )}
                    </View>
                  </View>

                  <CreditProgressBar porcentaje={porcentaje} color={progressColor} />
                  <View style={styles.creditoProgreso}>
                    <Text style={styles.creditoProgresoText}>
                      {item.cuotas_pagadas}/{item.cuotas_total} CUOTAS
                    </Text>
                    <Text style={[styles.creditoProgresoText, { color: progressColor }]}>
                      {porcentaje.toFixed(0)}%
                    </Text>
                  </View>

                  <View style={styles.creditoStats}>
                    <View style={styles.creditoStat}>
                      <Text style={styles.creditoStatLabel}>CUOTA MENSUAL</Text>
                      <Text style={[styles.creditoStatValue, { color: colors.credit }]}>
                        {formatCLP(item.monto_cuota)}
                      </Text>
                    </View>
                    <View style={styles.creditoStat}>
                      <Text style={styles.creditoStatLabel}>RESTANTE</Text>
                      <Text style={[styles.creditoStatValue, { color: colors.expense }]}>
                        {formatCLP(deudaRestante)}
                      </Text>
                    </View>
                    <View style={styles.creditoStat}>
                      <Text style={styles.creditoStatLabel}>TOTAL</Text>
                      <Text style={[styles.creditoStatValue, { color: colors.textSecondary }]}>
                        {formatCLP(item.monto_total)}
                      </Text>
                    </View>
                  </View>

                  {/* Acciones */}
                  <View style={styles.creditoActions}>
                    {!completado && (
                      <>
                        <PhantomButton style={styles.pagarBtn} onPress={() => handlePagarCuota(item.id, item.descripcion)}>
                          <Text style={styles.pagarBtnText}>◈ CUOTA</Text>
                        </PhantomButton>
                        <PhantomButton style={styles.pagarTotalBtn} onPress={() => handlePagarTotal(item)}>
                          <Text style={styles.pagarTotalBtnText}>✓ TOTAL</Text>
                        </PhantomButton>
                      </>
                    )}
                    <PhantomButton style={styles.editBtn} onPress={() => abrirEditar(item)}>
                      <Text style={styles.editBtnText}>✎</Text>
                    </PhantomButton>
                    <PhantomButton style={styles.deleteBtn} onPress={() => handleEliminar(item.id, item.descripcion)}>
                      <Text style={styles.deleteBtnText}>✕</Text>
                    </PhantomButton>
                  </View>
                </View>
              </AnimatedCard>
            );
          })
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <PhantomButton style={styles.fab} onPress={() => setModalNuevo(true)}>
        <Text style={styles.fabText}>+</Text>
      </PhantomButton>

      {/* MODAL NUEVO CRÉDITO */}
      <KeyboardModal visible={modalNuevo} onClose={() => {
        setModalNuevo(false);
        setDesc(''); setMontoTotal(''); setCuotasTotal(''); setDiaVencimiento('1');
      }}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ NUEVO CRÉDITO</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>DESCRIPCIÓN</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: Crédito automotriz..."
            placeholderTextColor={colors.textMuted}
            value={desc}
            onChangeText={setDesc}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>MONTO TOTAL (CLP)</Text>
          <MoneyInput
            value={montoTotal ? parseFloat(montoTotal) : 0}
            onChangeValue={(val) => setMontoTotal(String(val))}
            placeholder="Ej: 5.000.000"
          />
        </View>
        <View style={styles.inputRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.inputLabel}>N° CUOTAS</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 24"
              placeholderTextColor={colors.textMuted}
              value={cuotasTotal}
              onChangeText={setCuotasTotal}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.inputLabel}>DÍA VENCIMIENTO</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 15"
              placeholderTextColor={colors.textMuted}
              value={diaVencimiento}
              onChangeText={setDiaVencimiento}
              keyboardType="numeric"
            />
          </View>
        </View>

        {cuotaPreview && (
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>◈ CUOTA MENSUAL CALCULADA</Text>
            <Text style={styles.previewValue}>
              {cuotaPreview.toLocaleString('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 })}
            </Text>
          </View>
        )}

        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => {
            setModalNuevo(false);
            setDesc(''); setMontoTotal(''); setCuotasTotal(''); setDiaVencimiento('1');
          }}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={styles.confirmBtn} onPress={handleAgregar}>
            <Text style={styles.confirmBtnText}>CONFIRMAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>

      {/* MODAL EDITAR CRÉDITO */}
      <KeyboardModal visible={modalEditar} onClose={() => setModalEditar(false)}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ EDITAR CRÉDITO</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>DESCRIPCIÓN</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre del crédito"
            placeholderTextColor={colors.textMuted}
            value={editDesc}
            onChangeText={setEditDesc}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>DÍA DE VENCIMIENTO</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 15"
            placeholderTextColor={colors.textMuted}
            value={editDia}
            onChangeText={setEditDia}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>CUOTAS PAGADAS</Text>
          <TextInput
            style={styles.input}
            placeholder={`Máx: ${editando?.cuotas_total || 0}`}
            placeholderTextColor={colors.textMuted}
            value={editCuotasPag}
            onChangeText={setEditCuotasPag}
            keyboardType="numeric"
          />
          <Text style={styles.inputHint}>Total de cuotas: {editando?.cuotas_total || 0}</Text>
        </View>

        {editando && (
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>DEUDA RESTANTE ESTIMADA</Text>
            <Text style={styles.previewValue}>
              {Math.max(0, (editando.cuotas_total - (parseInt(editCuotasPag) || 0)) * editando.monto_cuota)
                .toLocaleString('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 })}
            </Text>
          </View>
        )}

        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => setModalEditar(false)}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={styles.confirmBtn} onPress={handleEditar}>
            <Text style={styles.confirmBtnText}>GUARDAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content:   { padding: spacing.md, paddingTop: spacing.xl + 16, gap: spacing.md },

  header:          { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  headerTopRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.credit, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.credit, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.credit + '44', marginTop: spacing.xs },

  totalCard:      { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.credit + '44', alignItems: 'center', gap: spacing.sm, overflow: 'hidden', shadowColor: colors.credit, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  cornerTL:       { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.credit, borderTopLeftRadius: borderRadius.lg },
  cornerBR:       { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.credit, borderBottomRightRadius: borderRadius.lg },
  totalLabel:     { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  totalAmount:    { color: colors.credit, fontSize: typography.hero, fontFamily: fonts.bold },
  totalSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium, letterSpacing: 2 },
  totalRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: spacing.xs },
  totalStat:      { alignItems: 'center', gap: 2 },
  totalStatValue: { color: colors.textPrimary, fontSize: typography.lg, fontFamily: fonts.bold },
  totalStatLabel: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 1 },
  totalDivider:   { width: 1, height: 32, backgroundColor: colors.border },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.credit, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  emptyCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm },
  emptyIcon:    { fontSize: 40, color: colors.textMuted },
  emptyText:    { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  emptySubtext: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },

  creditoCard:         { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, overflow: 'hidden' },
  creditoCardDone:     { borderColor: colors.income + '44', opacity: 0.7 },
  creditoAccent:       { position: 'absolute', top: 0, left: 0, bottom: 0, width: 3 },
  creditoHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  creditoDesc:         { color: colors.textPrimary, fontSize: typography.lg, fontFamily: fonts.bold, flex: 1 },
  creditoEstado:       { fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  progressBg:          { width: '100%', height: 6, backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.pill, overflow: 'hidden' },
  progressFill:        { height: 6, borderRadius: borderRadius.pill },
  creditoProgreso:     { flexDirection: 'row', justifyContent: 'space-between' },
  creditoProgresoText: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 1 },
  creditoStats:        { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.sm, padding: spacing.sm },
  creditoStat:         { alignItems: 'center', gap: 2, flex: 1 },
  creditoStatLabel:    { color: colors.textMuted, fontSize: typography.xs - 1, fontFamily: fonts.bold, letterSpacing: 1 },
  creditoStatValue:    { fontSize: typography.sm, fontFamily: fonts.bold },
  creditoActions:      { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  pagarBtn:            { flex: 1, backgroundColor: colors.credit + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.credit + '66', padding: spacing.sm, alignItems: 'center' },
  pagarBtnText:        { color: colors.credit, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  pagarTotalBtn:       { flex: 1, backgroundColor: colors.income + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.income + '66', padding: spacing.sm, alignItems: 'center' },
  pagarTotalBtnText:   { color: colors.income, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  editBtn:             { backgroundColor: colors.primary + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.primary + '44', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  editBtnText:         { color: colors.primary, fontSize: typography.sm, fontFamily: fonts.bold },
  deleteBtn:           { backgroundColor: colors.expense + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.expense + '44', paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  deleteBtnText:       { color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold },

  fab:     { position: 'absolute', bottom: 100, right: spacing.lg, width: 56, height: 56, borderRadius: 4, backgroundColor: colors.credit, alignItems: 'center', justifyContent: 'center', shadowColor: colors.credit, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8, transform: [{ skewX: '-5deg' }] },
  fabText: { color: colors.background, fontSize: 28, fontFamily: fonts.bold, marginTop: -2 },

  modalOverlay:  { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalScroll:   { justifyContent: 'flex-end', flexGrow: 1 },
  modalCard:     { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, gap: spacing.lg, overflow: 'hidden' },
  modalCornerTL: { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.credit, borderTopLeftRadius: borderRadius.xl },
  modalCornerBR: { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.credit },
  modalTitle:    { color: colors.credit, fontSize: typography.xl, fontFamily: fonts.bold, letterSpacing: 3, textAlign: 'center' },
  inputGroup:    { gap: spacing.xs },
  inputRow:      { flexDirection: 'row', gap: spacing.sm },
  inputLabel:    { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  input:         { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.medium },
  inputHint:     { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  previewCard:   { backgroundColor: colors.credit + '11', borderRadius: 4, borderWidth: 1, borderColor: colors.credit + '44', padding: spacing.md, alignItems: 'center', gap: 4 },
  previewLabel:  { color: colors.credit, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  previewValue:  { color: colors.credit, fontSize: typography.xl, fontFamily: fonts.bold },
  modalButtons:  { flexDirection: 'row', gap: spacing.sm },
  cancelBtn:     { flex: 1, padding: spacing.md, borderRadius: 4, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelBtnText: { color: colors.textSecondary, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  confirmBtn:    { flex: 1, padding: spacing.md, borderRadius: 4, backgroundColor: colors.credit, alignItems: 'center' },
  confirmBtnText:{ color: colors.background, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  creditoHeaderRight: { alignItems: 'flex-end', gap: 2 },
  creditoFechaTermino: { color: colors.textMuted, fontSize: typography.xs - 1, fontFamily: fonts.medium },
});