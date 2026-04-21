// src/screens/GastosScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Animated, RefreshControl, Alert
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  agregarGastoFijo, obtenerGastosFijos, eliminarGastoFijo, editarGastoFijo,
  agregarGastoVariable, obtenerGastosVariables, eliminarGastoVariable
} from '../db/database';
import { colors, typography, spacing, borderRadius, fonts } from '../theme/phantomUI';
import MonthSelector from '../components/MonthSelector';
import PhantomButton from '../components/PhantomButton';

const CATEGORIAS = ['General','Arriendo','Servicios','Alimentación','Transporte','Salud','Educación','Entretenimiento','Otro'];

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

export default function GastosScreen() {
  const [mes,  setMes]  = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());

  const [gastosFijos,     setGastosFijos]     = useState([]);
  const [gastosVariables, setGastosVariables] = useState([]);
  const [refreshing,      setRefreshing]      = useState(false);
  const [tab,             setTab]             = useState('fijos');

  const [modalFijo,     setModalFijo]     = useState(false);
  const [editandoFijo,  setEditandoFijo]  = useState(null);
  const [descFijo,      setDescFijo]      = useState('');
  const [montoFijo,     setMontoFijo]     = useState('');
  const [categoriaFijo, setCategoriaFijo] = useState('General');

  const [modalVariable,     setModalVariable]     = useState(false);
  const [descVariable,      setDescVariable]      = useState('');
  const [montoVariable,     setMontoVariable]     = useState('');
  const [categoriaVariable, setCategoriaVariable] = useState('General');

  const cargarDatos = useCallback(() => {
    setGastosFijos(obtenerGastosFijos());
    setGastosVariables(obtenerGastosVariables(mes, anio));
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

  const totalFijos     = gastosFijos.reduce((sum, g) => sum + g.monto, 0);
  const totalVariables = gastosVariables.reduce((sum, g) => sum + g.monto, 0);
  const totalGastos    = totalFijos + totalVariables;

  const abrirModalFijo = (item = null) => {
    if (item) {
      setEditandoFijo(item);
      setDescFijo(item.descripcion);
      setMontoFijo(String(item.monto));
      setCategoriaFijo(item.categoria);
    } else {
      setEditandoFijo(null);
      setDescFijo(''); setMontoFijo(''); setCategoriaFijo('General');
    }
    setModalFijo(true);
  };

  const handleGuardarFijo = () => {
    if (!descFijo.trim() || !montoFijo.trim()) { Alert.alert('Error', 'Completa todos los campos'); return; }
    const montoNum = parseFloat(montoFijo.replace(/\./g, '').replace(',', '.'));
    if (isNaN(montoNum) || montoNum <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    if (editandoFijo) {
      editarGastoFijo(editandoFijo.id, descFijo.trim(), montoNum, categoriaFijo);
    } else {
      agregarGastoFijo(descFijo.trim(), montoNum, categoriaFijo);
    }
    setModalFijo(false);
    cargarDatos();
  };

  const handleEliminarFijo = (id, desc) => {
    Alert.alert('◈ ELIMINAR', `¿Eliminar "${desc}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarGastoFijo(id); cargarDatos(); } },
    ]);
  };

  const handleGuardarVariable = () => {
    if (!descVariable.trim() || !montoVariable.trim()) { Alert.alert('Error', 'Completa todos los campos'); return; }
    const montoNum = parseFloat(montoVariable.replace(/\./g, '').replace(',', '.'));
    if (isNaN(montoNum) || montoNum <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    agregarGastoVariable(descVariable.trim(), montoNum, categoriaVariable, mes, anio);
    setDescVariable(''); setMontoVariable(''); setCategoriaVariable('General');
    setModalVariable(false);
    cargarDatos();
  };

  const handleEliminarVariable = (id, desc) => {
    Alert.alert('◈ ELIMINAR', `¿Eliminar "${desc}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarGastoVariable(id); cargarDatos(); } },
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
              <Text style={styles.headerTitle}>GASTOS</Text>
              <View style={styles.headerAccentBar} />
            </View>
            <Text style={styles.headerSub}>// REGISTRO DE SALIDAS //</Text>
            <View style={styles.headerUnderline} />
          </View>
        </AnimatedCard>

        {/* SELECTOR MES */}
        <AnimatedCard delay={80}>
          <MonthSelector
            mes={mes} anio={anio}
            onPrev={() => cambiarMes(-1)}
            onNext={() => cambiarMes(1)}
            color={colors.expense}
          />
        </AnimatedCard>

        {/* TOTAL CARD */}
        <AnimatedCard delay={160}>
          <View style={styles.totalCard}>
            <View style={styles.cornerTL} />
            <View style={styles.cornerBR} />
            <Text style={styles.totalLabel}>◈ TOTAL GASTOS ◈</Text>
            <Text style={styles.totalAmount}>{formatCLP(totalGastos)}</Text>
            <View style={styles.totalRow}>
              <Text style={styles.totalSub}>Fijos: {formatCLP(totalFijos)}</Text>
              <Text style={styles.totalSub}>Variables: {formatCLP(totalVariables)}</Text>
            </View>
          </View>
        </AnimatedCard>

        {/* TABS */}
        <AnimatedCard delay={240}>
          <View style={styles.tabContainer}>
            <PhantomButton
              style={[styles.tabBtn, tab === 'fijos' && styles.tabBtnActive]}
              onPress={() => setTab('fijos')}
            >
              <Text style={[styles.tabText, tab === 'fijos' && styles.tabTextActive]}>
                FIJOS ({gastosFijos.length})
              </Text>
            </PhantomButton>
            <PhantomButton
              style={[styles.tabBtn, tab === 'variables' && styles.tabBtnActive]}
              onPress={() => setTab('variables')}
            >
              <Text style={[styles.tabText, tab === 'variables' && styles.tabTextActive]}>
                VARIABLES ({gastosVariables.length})
              </Text>
            </PhantomButton>
          </View>
        </AnimatedCard>

        {/* GASTOS FIJOS */}
        {tab === 'fijos' && (
          <>
            <AnimatedCard delay={300}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLine} />
                <Text style={styles.sectionTitle}>▸ GASTOS FIJOS ◂</Text>
                <View style={styles.sectionLine} />
              </View>
            </AnimatedCard>
            {gastosFijos.length === 0 ? (
              <AnimatedCard delay={360}>
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>◉</Text>
                  <Text style={styles.emptyText}>SIN GASTOS FIJOS</Text>
                  <Text style={styles.emptySubtext}>Toca + para agregar arriendo, servicios, etc.</Text>
                </View>
              </AnimatedCard>
            ) : (
              gastosFijos.map((item, index) => (
                <AnimatedCard key={item.id} delay={360 + index * 60}>
                  <View style={styles.gastoCard}>
                    <View style={[styles.gastoAccent, { backgroundColor: colors.primary }]} />
                    <View style={styles.gastoInfo}>
                      <Text style={styles.gastoDesc}>{item.descripcion}</Text>
                      <Text style={styles.gastoCat}>{item.categoria.toUpperCase()}</Text>
                    </View>
                    <View style={styles.gastoRight}>
                      <Text style={[styles.gastoMonto, { color: colors.expense }]}>{formatCLP(item.monto)}</Text>
                      <View style={styles.gastoActions}>
                        <PhantomButton onPress={() => abrirModalFijo(item)} style={styles.editBtn}>
                          <Text style={styles.editBtnText}>✎</Text>
                        </PhantomButton>
                        <PhantomButton onPress={() => handleEliminarFijo(item.id, item.descripcion)} style={styles.deleteBtn}>
                          <Text style={styles.deleteBtnText}>✕</Text>
                        </PhantomButton>
                      </View>
                    </View>
                  </View>
                </AnimatedCard>
              ))
            )}
          </>
        )}

        {/* GASTOS VARIABLES */}
        {tab === 'variables' && (
          <>
            <AnimatedCard delay={300}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionLine} />
                <Text style={styles.sectionTitle}>▸ GASTOS VARIABLES ◂</Text>
                <View style={styles.sectionLine} />
              </View>
            </AnimatedCard>
            {gastosVariables.length === 0 ? (
              <AnimatedCard delay={360}>
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>◎</Text>
                  <Text style={styles.emptyText}>SIN GASTOS VARIABLES</Text>
                  <Text style={styles.emptySubtext}>Toca + para agregar gastos del mes.</Text>
                </View>
              </AnimatedCard>
            ) : (
              gastosVariables.map((item, index) => (
                <AnimatedCard key={item.id} delay={360 + index * 60}>
                  <View style={styles.gastoCard}>
                    <View style={[styles.gastoAccent, { backgroundColor: colors.primaryLight }]} />
                    <View style={styles.gastoInfo}>
                      <Text style={styles.gastoDesc}>{item.descripcion}</Text>
                      <Text style={styles.gastoCat}>{item.categoria.toUpperCase()}</Text>
                    </View>
                    <View style={styles.gastoRight}>
                      <Text style={[styles.gastoMonto, { color: colors.expense }]}>{formatCLP(item.monto)}</Text>
                      <PhantomButton onPress={() => handleEliminarVariable(item.id, item.descripcion)} style={styles.deleteBtn}>
                        <Text style={styles.deleteBtnText}>✕</Text>
                      </PhantomButton>
                    </View>
                  </View>
                </AnimatedCard>
              ))
            )}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <PhantomButton
        style={styles.fab}
        onPress={() => tab === 'fijos' ? abrirModalFijo() : setModalVariable(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </PhantomButton>

      {/* MODAL GASTO FIJO */}
      <Modal visible={modalFijo} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalCornerTL} />
            <View style={styles.modalCornerBR} />
            <Text style={styles.modalTitle}>{editandoFijo ? '◈ EDITAR GASTO FIJO' : '◈ NUEVO GASTO FIJO'}</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>DESCRIPCIÓN</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Arriendo, Luz, Internet..."
                placeholderTextColor={colors.textMuted}
                value={descFijo}
                onChangeText={setDescFijo}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MONTO (CLP)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 350000"
                placeholderTextColor={colors.textMuted}
                value={montoFijo}
                onChangeText={setMontoFijo}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CATEGORÍA</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                {CATEGORIAS.map(cat => (
                  <PhantomButton
                    key={cat}
                    style={[styles.catChip, categoriaFijo === cat && styles.catChipActive]}
                    onPress={() => setCategoriaFijo(cat)}
                  >
                    <Text style={[styles.catChipText, categoriaFijo === cat && styles.catChipTextActive]}>
                      {cat}
                    </Text>
                  </PhantomButton>
                ))}
              </ScrollView>
            </View>
            <View style={styles.modalButtons}>
              <PhantomButton style={styles.cancelBtn} onPress={() => setModalFijo(false)}>
                <Text style={styles.cancelBtnText}>CANCELAR</Text>
              </PhantomButton>
              <PhantomButton style={styles.confirmBtn} onPress={handleGuardarFijo}>
                <Text style={styles.confirmBtnText}>GUARDAR</Text>
              </PhantomButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL GASTO VARIABLE */}
      <Modal visible={modalVariable} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalCornerTL} />
            <View style={styles.modalCornerBR} />
            <Text style={styles.modalTitle}>◈ NUEVO GASTO VARIABLE</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>DESCRIPCIÓN</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Supermercado, Taxi..."
                placeholderTextColor={colors.textMuted}
                value={descVariable}
                onChangeText={setDescVariable}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MONTO (CLP)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 50000"
                placeholderTextColor={colors.textMuted}
                value={montoVariable}
                onChangeText={setMontoVariable}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CATEGORÍA</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                {CATEGORIAS.map(cat => (
                  <PhantomButton
                    key={cat}
                    style={[styles.catChip, categoriaVariable === cat && styles.catChipActive]}
                    onPress={() => setCategoriaVariable(cat)}
                  >
                    <Text style={[styles.catChipText, categoriaVariable === cat && styles.catChipTextActive]}>
                      {cat}
                    </Text>
                  </PhantomButton>
                ))}
              </ScrollView>
            </View>
            <View style={styles.modalButtons}>
              <PhantomButton style={styles.cancelBtn} onPress={() => { setModalVariable(false); setDescVariable(''); setMontoVariable(''); }}>
                <Text style={styles.cancelBtnText}>CANCELAR</Text>
              </PhantomButton>
              <PhantomButton style={styles.confirmBtn} onPress={handleGuardarVariable}>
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
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.expense, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.expense, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.expense + '44', marginTop: spacing.xs },

  totalCard:   { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.expense + '44', alignItems: 'center', gap: spacing.xs, overflow: 'hidden', shadowColor: colors.expense, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  cornerTL:    { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.expense, borderTopLeftRadius: borderRadius.lg },
  cornerBR:    { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.expense, borderBottomRightRadius: borderRadius.lg },
  totalLabel:  { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  totalAmount: { color: colors.expense, fontSize: typography.hero, fontFamily: fonts.bold },
  totalRow:    { flexDirection: 'row', gap: spacing.lg },
  totalSub:    { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium, letterSpacing: 1 },

  tabContainer: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  tabBtn:       { flex: 1, padding: spacing.md, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.expense + '22', borderBottomWidth: 2, borderBottomColor: colors.expense },
  tabText:      { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  tabTextActive:{ color: colors.expense },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  emptyCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm },
  emptyIcon:    { fontSize: 40, color: colors.textMuted },
  emptyText:    { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  emptySubtext: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },

  gastoCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, overflow: 'hidden' },
  gastoAccent:  { position: 'absolute', top: 0, left: 0, bottom: 0, width: 3 },
  gastoInfo:    { flex: 1, gap: 2 },
  gastoDesc:    { color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.semibold },
  gastoCat:     { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  gastoRight:   { alignItems: 'flex-end', gap: spacing.xs },
  gastoMonto:   { fontSize: typography.lg, fontFamily: fonts.bold },
  gastoActions: { flexDirection: 'row', gap: spacing.xs },
  editBtn:      { backgroundColor: colors.primary + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.primary + '44', paddingHorizontal: spacing.sm, paddingVertical: 2 },
  editBtnText:  { color: colors.primary, fontSize: typography.sm, fontFamily: fonts.bold },
  deleteBtn:    { backgroundColor: colors.expense + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.expense + '44', paddingHorizontal: spacing.sm, paddingVertical: 2 },
  deleteBtnText:{ color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold },

  fab:     { position: 'absolute', bottom: 100, right: spacing.lg, width: 56, height: 56, borderRadius: 4, backgroundColor: colors.expense, alignItems: 'center', justifyContent: 'center', shadowColor: colors.expense, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8, transform: [{ skewX: '-5deg' }] },
  fabText: { color: colors.background, fontSize: 28, fontFamily: fonts.bold, marginTop: -2 },

  modalOverlay:  { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalCard:     { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, gap: spacing.lg, overflow: 'hidden' },
  modalCornerTL: { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.expense, borderTopLeftRadius: borderRadius.xl },
  modalCornerBR: { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.expense },
  modalTitle:    { color: colors.expense, fontSize: typography.xl, fontFamily: fonts.bold, letterSpacing: 3, textAlign: 'center' },
  inputGroup:    { gap: spacing.xs },
  inputLabel:    { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  input:         { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.medium },
  catScroll:     { marginTop: spacing.xs },
  catChip:       { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 4, borderWidth: 1, borderColor: colors.border, marginRight: spacing.xs, backgroundColor: colors.surfaceAlt },
  catChipActive: { backgroundColor: colors.expense + '33', borderColor: colors.expense },
  catChipText:   { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  catChipTextActive: { color: colors.expense },
  modalButtons:  { flexDirection: 'row', gap: spacing.sm },
  cancelBtn:     { flex: 1, padding: spacing.md, borderRadius: 4, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelBtnText: { color: colors.textSecondary, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  confirmBtn:    { flex: 1, padding: spacing.md, borderRadius: 4, backgroundColor: colors.expense, alignItems: 'center' },
  confirmBtnText:{ color: colors.background, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
});