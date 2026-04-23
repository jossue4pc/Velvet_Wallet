// src/screens/MetaScreen.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TextInput, Modal, Animated, RefreshControl, Alert, TouchableOpacity
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  obtenerMeta, crearMeta, editarMeta, actualizarMontoMeta, eliminarMeta,
  obtenerResumenMensual, agregarGastoVariable, eliminarGastoVariable,
  agregarMovimientoMeta, obtenerMovimientosMeta, registrarAporteFijoMeta,
  obtenerGastosVariables
} from '../db/database';
import { colors, typography, spacing, borderRadius, fonts } from '../theme/phantomUI';
import PhantomButton from '../components/PhantomButton';
import MoneyInput from '../components/MoneyInput';
import KeyboardModal from '../components/KeyboardModal';

const formatCLP = (amount) => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency', currency: 'CLP', minimumFractionDigits: 0,
  }).format(amount);
};

const formatFecha = (fecha) => {
  if (!fecha) return null;
  const d = new Date(fecha);
  return d.toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric' });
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

const MetaProgressBar = ({ porcentaje, color }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: porcentaje, duration: 1000, delay: 400, useNativeDriver: false,
    }).start();
  }, [porcentaje]);
  const width = widthAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return (
    <View style={styles.progressBg}>
      <Animated.View style={[styles.progressFill, { width, backgroundColor: color }]} />
    </View>
  );
};

export default function MetaScreen() {
  const now = new Date();
  const [meta,         setMeta]         = useState(null);
  const [movimientos,  setMovimientos]  = useState([]);
  const [refreshing,   setRefreshing]   = useState(false);
  const [saldoMensual, setSaldoMensual] = useState(0);

  const [modalNueva,     setModalNueva]     = useState(false);
  const [modalEditar,    setModalEditar]    = useState(false);
  const [modalAbonar,    setModalAbonar]    = useState(false);
  const [modalRetirar,   setModalRetirar]   = useState(false);
  const [modalHistorial, setModalHistorial] = useState(false);

  const [desc,             setDesc]             = useState('');
  const [montoObj,         setMontoObj]         = useState(0);
  const [fechaObj,         setFechaObj]         = useState('');
  const [montoMov,         setMontoMov]         = useState(0);
  const [aporteFijo,       setAporteFijo]       = useState(0);
  const [aporteAutomatico, setAporteAutomatico] = useState(false);

  const cargarDatos = useCallback(() => {
    const m = obtenerMeta();
    setMeta(m);
    if (m) {
      setMovimientos(obtenerMovimientosMeta(m.id));
      registrarAporteFijoMeta(m, now.getMonth() + 1, now.getFullYear());
    }
    const resumen = obtenerResumenMensual(now.getMonth() + 1, now.getFullYear());
    setSaldoMensual(resumen.saldoRestante > 0 ? resumen.saldoRestante : 0);
  }, []);

  useFocusEffect(useCallback(() => { cargarDatos(); }, [cargarDatos]));
  const onRefresh = () => { setRefreshing(true); cargarDatos(); setRefreshing(false); };

  const calcularProyeccion = (meta, saldoMensual) => {
    if (!meta) return null;
    const faltante   = meta.monto_objetivo - meta.monto_actual;
    const porcentaje = Math.min((meta.monto_actual / meta.monto_objetivo) * 100, 100);
    const completado = faltante <= 0;
    let mesesRestantes = null, fechaEstimada = null, ahorroPorMes = null, estadoFecha = null;

    const aporteRef = meta.aporte_fijo > 0 ? meta.aporte_fijo : saldoMensual;

    if (!completado && aporteRef > 0) {
      mesesRestantes = Math.ceil(faltante / aporteRef);
      const hoy      = new Date();
      fechaEstimada  = new Date(hoy.setMonth(hoy.getMonth() + mesesRestantes));
    }

    if (meta.fecha_objetivo && !completado) {
      const hoy       = new Date();
      const objetivo  = new Date(meta.fecha_objetivo);
      const mesesDisp = Math.ceil((objetivo - hoy) / (1000 * 60 * 60 * 24 * 30));
      if (mesesDisp > 0 && saldoMensual > 0) {
        ahorroPorMes = Math.ceil(faltante / mesesDisp);
        estadoFecha  = ahorroPorMes <= saldoMensual ? 'ok' : 'ajustado';
      } else if (mesesDisp <= 0) {
        estadoFecha = 'vencido';
      }
    }
    return { faltante, porcentaje, completado, mesesRestantes, fechaEstimada, ahorroPorMes, estadoFecha };
  };

  const proyeccion    = meta ? calcularProyeccion(meta, saldoMensual) : null;
  const progressColor = proyeccion?.completado ? colors.income
    : (proyeccion?.porcentaje || 0) > 60 ? colors.accent : colors.primary;

  const handleCrearMeta = () => {
    if (!desc.trim() || !montoObj) { Alert.alert('Error', 'Completa los campos obligatorios'); return; }
    if (isNaN(montoObj) || montoObj <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    crearMeta(desc.trim(), montoObj, fechaObj.trim() || null, aporteFijo || 0, aporteAutomatico ? 1 : 0);
    setDesc(''); setMontoObj(0); setFechaObj(''); setAporteFijo(0); setAporteAutomatico(false);
    setModalNueva(false);
    cargarDatos();
  };

  const abrirEditar = () => {
    setDesc(meta.descripcion);
    setMontoObj(meta.monto_objetivo);
    setFechaObj(meta.fecha_objetivo || '');
    setAporteFijo(meta.aporte_fijo || 0);
    setAporteAutomatico(meta.aporte_automatico === 1);
    setModalEditar(true);
  };

  const handleEditarMeta = () => {
    if (!desc.trim() || !montoObj) { Alert.alert('Error', 'Completa los campos'); return; }
    if (isNaN(montoObj) || montoObj <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    editarMeta(meta.id, desc.trim(), montoObj, fechaObj.trim() || null, aporteFijo || 0, aporteAutomatico ? 1 : 0);
    setModalEditar(false);
    cargarDatos();
  };

  const handleAbonar = () => {
    if (isNaN(montoMov) || montoMov <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    const nuevoMonto = Math.min((meta.monto_actual || 0) + montoMov, meta.monto_objetivo);
    actualizarMontoMeta(meta.id, nuevoMonto);
    agregarGastoVariable(`Ahorro: ${meta.descripcion}`, montoMov, 'Ahorro', now.getMonth() + 1, now.getFullYear(), 1);
    agregarMovimientoMeta(meta.id, 'deposito', montoMov, '', now.getMonth() + 1, now.getFullYear());
    setMontoMov(0);
    setModalAbonar(false);
    cargarDatos();
  };

  const handleRetirar = () => {
    if (isNaN(montoMov) || montoMov <= 0) { Alert.alert('Error', 'Monto inválido'); return; }
    if (montoMov > meta.monto_actual) { Alert.alert('Error', 'No puedes retirar más de lo ahorrado'); return; }
    actualizarMontoMeta(meta.id, meta.monto_actual - montoMov);

    // Buscar el gasto de ahorro más reciente del mes
    const gastosAhorro = obtenerGastosVariables(now.getMonth() + 1, now.getFullYear())
      .filter(g => g.es_ahorro === 1)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    if (gastosAhorro.length > 0) {
      const gastoReciente = gastosAhorro[0];
      if (gastoReciente.monto <= montoMov) {
        // Eliminar el gasto completo
        eliminarGastoVariable(gastoReciente.id);
      } else {
        // Reducir el gasto en el monto retirado
        const { editarGastoVariable } = require('../db/database');
        editarGastoVariable(gastoReciente.id, gastoReciente.monto - montoMov);
      }
    }

    agregarMovimientoMeta(meta.id, 'retiro', montoMov, '', now.getMonth() + 1, now.getFullYear());
    setMontoMov(0);
    setModalRetirar(false);
    cargarDatos();
  };

  const handleEliminar = () => {
    Alert.alert('◈ ELIMINAR META', '¿Eliminar esta meta de ahorro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { eliminarMeta(meta.id); cargarDatos(); } },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <AnimatedCard delay={0}>
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <View style={styles.headerAccentBar} />
              <Text style={styles.headerTitle}>META</Text>
              <View style={styles.headerAccentBar} />
            </View>
            <Text style={styles.headerSub}>// PROYECCIÓN DE AHORRO //</Text>
            <View style={styles.headerUnderline} />
          </View>
        </AnimatedCard>

        {!meta ? (
          <AnimatedCard delay={160}>
            <View style={styles.emptyCard}>
              <View style={styles.emptyCornerTL} />
              <View style={styles.emptyCornerBR} />
              <Text style={styles.emptyIcon}>◎</Text>
              <Text style={styles.emptyText}>SIN META ACTIVA</Text>
              <Text style={styles.emptySubtext}>
                Define un objetivo de ahorro y la app calculará cuánto tiempo necesitas para lograrlo
              </Text>
              <PhantomButton style={styles.newMetaBtn} onPress={() => setModalNueva(true)}>
                <Text style={styles.newMetaBtnText}>◈ CREAR META</Text>
              </PhantomButton>
            </View>
          </AnimatedCard>
        ) : (
          <>
            <AnimatedCard delay={80}>
              <View style={[styles.metaCard, proyeccion?.completado && styles.metaCardDone]}>
                <View style={[styles.metaAccent, { backgroundColor: progressColor }]} />
                <View style={styles.metaCornerTL} />
                <View style={styles.metaCornerBR} />
                <View style={styles.metaHeader}>
                  <Text style={styles.metaDesc}>{meta.descripcion}</Text>
                  {proyeccion?.completado && (
                    <Text style={[styles.metaEstado, { color: colors.income }]}>✓ LOGRADO</Text>
                  )}
                </View>
                {meta.fecha_objetivo && (
                  <Text style={styles.metaFecha}>🗓 {formatFecha(meta.fecha_objetivo)}</Text>
                )}
                {meta.aporte_fijo > 0 && (
                  <View style={styles.aporteInfo}>
                    <Text style={styles.aporteInfoText}>
                      {meta.aporte_automatico
                        ? `◈ Aporte automático: ${formatCLP(meta.aporte_fijo)}/mes`
                        : `◎ Aporte sugerido: ${formatCLP(meta.aporte_fijo)}/mes`}
                    </Text>
                  </View>
                )}
                <View style={styles.montosRow}>
                  <View style={styles.montoItem}>
                    <Text style={styles.montoLabel}>AHORRADO</Text>
                    <Text style={[styles.montoValue, { color: progressColor }]}>{formatCLP(meta.monto_actual)}</Text>
                  </View>
                  <View style={styles.montoDivider} />
                  <View style={styles.montoItem}>
                    <Text style={styles.montoLabel}>OBJETIVO</Text>
                    <Text style={[styles.montoValue, { color: colors.textPrimary }]}>{formatCLP(meta.monto_objetivo)}</Text>
                  </View>
                  <View style={styles.montoDivider} />
                  <View style={styles.montoItem}>
                    <Text style={styles.montoLabel}>FALTANTE</Text>
                    <Text style={[styles.montoValue, { color: colors.expense }]}>
                      {formatCLP(Math.max(proyeccion?.faltante || 0, 0))}
                    </Text>
                  </View>
                </View>
                <MetaProgressBar porcentaje={proyeccion?.porcentaje || 0} color={progressColor} />
                <View style={styles.progresoRow}>
                  <Text style={styles.progresoText}>PROGRESO</Text>
                  <Text style={[styles.progresoText, { color: progressColor }]}>
                    {(proyeccion?.porcentaje || 0).toFixed(1)}%
                  </Text>
                </View>
                {!proyeccion?.completado && (
                  <View style={styles.accionesRow}>
                    <PhantomButton style={styles.abonarBtn} onPress={() => setModalAbonar(true)}>
                      <Text style={styles.abonarBtnText}>+ AHORRAR</Text>
                    </PhantomButton>
                    <PhantomButton style={styles.retirarBtn} onPress={() => setModalRetirar(true)}>
                      <Text style={styles.retirarBtnText}>- RETIRAR</Text>
                    </PhantomButton>
                  </View>
                )}
                <View style={styles.accionesRow}>
                  <PhantomButton style={styles.editBtn} onPress={abrirEditar}>
                    <Text style={styles.editBtnText}>✎ EDITAR</Text>
                  </PhantomButton>
                  <PhantomButton style={styles.historialBtn} onPress={() => setModalHistorial(true)}>
                    <Text style={styles.historialBtnText}>◈ HISTORIAL</Text>
                  </PhantomButton>
                  <PhantomButton style={styles.deleteBtn} onPress={handleEliminar}>
                    <Text style={styles.deleteBtnText}>✕</Text>
                  </PhantomButton>
                </View>
              </View>
            </AnimatedCard>

            {!proyeccion?.completado && (
              <>
                <AnimatedCard delay={240}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionLine} />
                    <Text style={styles.sectionTitle}>▸ PROYECCIÓN ◂</Text>
                    <View style={styles.sectionLine} />
                  </View>
                </AnimatedCard>
                <AnimatedCard delay={300}>
                  <View style={styles.proyeccionCard}>
                    <View style={styles.proyeccionCorner} />
                    <View style={styles.proyeccionRow}>
                      <Text style={styles.proyeccionLabel}>SALDO MENSUAL DISPONIBLE</Text>
                      <Text style={[styles.proyeccionValue, { color: colors.income }]}>{formatCLP(saldoMensual)}</Text>
                    </View>
                    {meta.aporte_fijo > 0 && (
                      <View style={styles.proyeccionRow}>
                        <Text style={styles.proyeccionLabel}>APORTE MENSUAL CONFIGURADO</Text>
                        <Text style={[styles.proyeccionValue, { color: colors.accent }]}>{formatCLP(meta.aporte_fijo)}</Text>
                      </View>
                    )}
                    <View style={styles.proyeccionDivider} />
                    {proyeccion?.mesesRestantes !== null && (
                      <View style={styles.proyeccionRow}>
                        <Text style={styles.proyeccionLabel}>
                          {meta.aporte_fijo > 0 ? 'CON APORTE CONFIGURADO' : 'AHORRANDO TODO EL SALDO'}
                        </Text>
                        <View style={styles.proyeccionRight}>
                          <Text style={[styles.proyeccionValue, { color: colors.accent }]}>
                            {proyeccion.mesesRestantes} {proyeccion.mesesRestantes === 1 ? 'MES' : 'MESES'}
                          </Text>
                          {proyeccion.fechaEstimada && (
                            <Text style={styles.proyeccionSub}>
                              {proyeccion.fechaEstimada.toLocaleDateString('es-CL', { year: 'numeric', month: 'long' })}
                            </Text>
                          )}
                        </View>
                      </View>
                    )}
                    {saldoMensual === 0 && (
                      <View style={[styles.alertaCard, { borderColor: colors.expense + '44', backgroundColor: colors.expense + '11' }]}>
                        <Text style={[styles.alertaText, { color: colors.expense }]}>⚠ Sin saldo disponible este mes para ahorrar</Text>
                      </View>
                    )}
                    {meta.fecha_objetivo && (
                      <>
                        <View style={styles.proyeccionDivider} />
                        <View style={styles.proyeccionRow}>
                          <Text style={styles.proyeccionLabel}>FECHA OBJETIVO</Text>
                          <Text style={[styles.proyeccionValue, { color: colors.credit }]}>{formatFecha(meta.fecha_objetivo)}</Text>
                        </View>
                        {proyeccion?.ahorroPorMes && (
                          <View style={styles.proyeccionRow}>
                            <Text style={styles.proyeccionLabel}>DEBES AHORRAR POR MES</Text>
                            <Text style={[styles.proyeccionValue, {
                              color: proyeccion.estadoFecha === 'ok' ? colors.income : colors.expense
                            }]}>{formatCLP(proyeccion.ahorroPorMes)}</Text>
                          </View>
                        )}
                        {proyeccion?.estadoFecha === 'ok' && (
                          <View style={[styles.alertaCard, { borderColor: colors.income + '44', backgroundColor: colors.income + '11' }]}>
                            <Text style={[styles.alertaText, { color: colors.income }]}>✓ Vas bien! Tu saldo cubre el ahorro necesario</Text>
                          </View>
                        )}
                        {proyeccion?.estadoFecha === 'ajustado' && (
                          <View style={[styles.alertaCard, { borderColor: colors.expense + '44', backgroundColor: colors.expense + '11' }]}>
                            <Text style={[styles.alertaText, { color: colors.expense }]}>⚠ Necesitas ahorrar más de tu saldo actual para llegar a tiempo</Text>
                          </View>
                        )}
                        {proyeccion?.estadoFecha === 'vencido' && (
                          <View style={[styles.alertaCard, { borderColor: colors.expense + '44', backgroundColor: colors.expense + '11' }]}>
                            <Text style={[styles.alertaText, { color: colors.expense }]}>✕ La fecha objetivo ya pasó</Text>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                </AnimatedCard>
              </>
            )}

            {proyeccion?.completado && (
              <AnimatedCard delay={240}>
                <View style={[styles.proyeccionCard, { borderColor: colors.income + '44' }]}>
                  <Text style={[styles.proyeccionLabel, { color: colors.income, textAlign: 'center', fontSize: typography.md }]}>
                    🎉 ¡META ALCANZADA!
                  </Text>
                  <Text style={[styles.proyeccionSub, { textAlign: 'center', marginTop: spacing.xs }]}>
                    Lograste juntar {formatCLP(meta.monto_objetivo)} para {meta.descripcion}
                  </Text>
                  <PhantomButton style={[styles.newMetaBtn, { marginTop: spacing.md }]}
                    onPress={() => { eliminarMeta(meta.id); cargarDatos(); }}>
                    <Text style={styles.newMetaBtnText}>◈ CREAR NUEVA META</Text>
                  </PhantomButton>
                </View>
              </AnimatedCard>
            )}
          </>
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {!meta && (
        <PhantomButton style={styles.fab} onPress={() => setModalNueva(true)}>
          <Text style={styles.fabText}>+</Text>
        </PhantomButton>
      )}

      {/* MODAL NUEVA META */}
      <KeyboardModal visible={modalNueva} onClose={() => { setModalNueva(false); setDesc(''); setMontoObj(0); setFechaObj(''); setAporteFijo(0); setAporteAutomatico(false); }}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ NUEVA META</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>¿QUÉ QUIERES COMPRAR?</Text>
          <TextInput style={styles.input} placeholder="Ej: MacBook, Viaje, Auto..." placeholderTextColor={colors.textMuted} value={desc} onChangeText={setDesc} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>PRECIO OBJETIVO (CLP)</Text>
          <MoneyInput onChangeValue={(val) => setMontoObj(val)} placeholder="Ej: 800.000" />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>FECHA LÍMITE (OPCIONAL)</Text>
          <TextInput style={styles.input} placeholder="Ej: 2025-12-31" placeholderTextColor={colors.textMuted} value={fechaObj} onChangeText={setFechaObj} />
          <Text style={styles.inputHint}>Formato: AAAA-MM-DD</Text>
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>APORTE MENSUAL (OPCIONAL)</Text>
          <MoneyInput onChangeValue={(val) => setAporteFijo(val)} placeholder="Ej: 50.000" />
        </View>
        <PhantomButton
          style={[styles.toggleBtn, aporteAutomatico && styles.toggleBtnActive]}
          onPress={() => setAporteAutomatico(!aporteAutomatico)}
        >
          <Text style={[styles.toggleBtnText, aporteAutomatico && styles.toggleBtnTextActive]}>
            {aporteAutomatico ? '◈ APORTE AUTOMÁTICO ACTIVADO' : '◎ ACTIVAR APORTE AUTOMÁTICO'}
          </Text>
        </PhantomButton>
        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => { setModalNueva(false); setDesc(''); setMontoObj(0); setFechaObj(''); setAporteFijo(0); setAporteAutomatico(false); }}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={styles.confirmBtn} onPress={handleCrearMeta}>
            <Text style={styles.confirmBtnText}>CREAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>

      {/* MODAL EDITAR META */}
      <KeyboardModal visible={modalEditar} onClose={() => setModalEditar(false)}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ EDITAR META</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>NOMBRE</Text>
          <TextInput style={styles.input} placeholder="Ej: MacBook..." placeholderTextColor={colors.textMuted} value={desc} onChangeText={setDesc} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>PRECIO OBJETIVO (CLP)</Text>
          <MoneyInput onChangeValue={(val) => setMontoObj(val)} placeholder="Ej: 800.000" />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>FECHA LÍMITE (OPCIONAL)</Text>
          <TextInput style={styles.input} placeholder="Ej: 2025-12-31" placeholderTextColor={colors.textMuted} value={fechaObj} onChangeText={setFechaObj} />
          <Text style={styles.inputHint}>Formato: AAAA-MM-DD</Text>
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>APORTE MENSUAL (OPCIONAL)</Text>
          <MoneyInput onChangeValue={(val) => setAporteFijo(val)} placeholder="Ej: 50.000" />
        </View>
        <PhantomButton
          style={[styles.toggleBtn, aporteAutomatico && styles.toggleBtnActive]}
          onPress={() => setAporteAutomatico(!aporteAutomatico)}
        >
          <Text style={[styles.toggleBtnText, aporteAutomatico && styles.toggleBtnTextActive]}>
            {aporteAutomatico ? '◈ APORTE AUTOMÁTICO ACTIVADO' : '◎ ACTIVAR APORTE AUTOMÁTICO'}
          </Text>
        </PhantomButton>
        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => setModalEditar(false)}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={styles.confirmBtn} onPress={handleEditarMeta}>
            <Text style={styles.confirmBtnText}>GUARDAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>

      {/* MODAL ABONAR */}
      <KeyboardModal visible={modalAbonar} onClose={() => { setModalAbonar(false); setMontoMov(0); }}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ REGISTRAR AHORRO</Text>
        <Text style={styles.modalSubtitle}>Se descontará de tu saldo del mes actual</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>MONTO A AHORRAR (CLP)</Text>
          <MoneyInput onChangeValue={(val) => setMontoMov(val)} placeholder="Ej: 50.000" />
        </View>
        {saldoMensual > 0 && (
          <View style={styles.sugerenciaCard}>
            <Text style={styles.sugerenciaLabel}>SALDO DISPONIBLE ESTE MES</Text>
            <Text style={styles.sugerenciaValue}>{formatCLP(saldoMensual)}</Text>
          </View>
        )}
        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => { setModalAbonar(false); setMontoMov(0); }}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={styles.confirmBtn} onPress={handleAbonar}>
            <Text style={styles.confirmBtnText}>CONFIRMAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>

      {/* MODAL RETIRAR */}
      <KeyboardModal visible={modalRetirar} onClose={() => { setModalRetirar(false); setMontoMov(0); }}>
        <View style={styles.modalCornerTL} />
        <View style={styles.modalCornerBR} />
        <Text style={styles.modalTitle}>◈ RETIRAR AHORRO</Text>
        <Text style={styles.modalSubtitle}>El monto volverá a tu saldo disponible</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>MONTO A RETIRAR (CLP)</Text>
          <MoneyInput onChangeValue={(val) => setMontoMov(val)} placeholder="Ej: 20.000" />
        </View>
        {meta && (
          <View style={[styles.sugerenciaCard, { borderColor: colors.expense + '44', backgroundColor: colors.expense + '11' }]}>
            <Text style={[styles.sugerenciaLabel, { color: colors.expense }]}>AHORRADO ACTUALMENTE</Text>
            <Text style={[styles.sugerenciaValue, { color: colors.expense }]}>{formatCLP(meta.monto_actual)}</Text>
          </View>
        )}
        <View style={styles.modalButtons}>
          <PhantomButton style={styles.cancelBtn} onPress={() => { setModalRetirar(false); setMontoMov(0); }}>
            <Text style={styles.cancelBtnText}>CANCELAR</Text>
          </PhantomButton>
          <PhantomButton style={[styles.confirmBtn, { backgroundColor: colors.expense }]} onPress={handleRetirar}>
            <Text style={styles.confirmBtnText}>RETIRAR</Text>
          </PhantomButton>
        </View>
      </KeyboardModal>

      {/* MODAL HISTORIAL */}
      <Modal visible={modalHistorial} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalCornerTL} />
            <View style={styles.modalCornerBR} />
            <Text style={styles.modalTitle}>◈ HISTORIAL</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {movimientos.length === 0 ? (
                <Text style={[styles.proyeccionSub, { textAlign: 'center', padding: spacing.lg }]}>
                  Sin movimientos registrados
                </Text>
              ) : (
                movimientos.map((mov, i) => (
                  <View key={mov.id} style={[styles.movRow, i < movimientos.length - 1 && styles.movRowBorder]}>
                    <View style={[styles.movTipo, { backgroundColor: mov.tipo === 'retiro' ? colors.expense + '22' : colors.income + '22' }]}>
                      <Text style={{ color: mov.tipo === 'retiro' ? colors.expense : colors.income, fontSize: 16 }}>
                        {mov.tipo === 'retiro' ? '↓' : mov.tipo === 'aporte_auto' ? '◈' : '↑'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.movDesc}>
                        {mov.tipo === 'deposito' ? 'Depósito' : mov.tipo === 'aporte_auto' ? 'Aporte automático' : 'Retiro'}
                      </Text>
                      <Text style={styles.movFecha}>
                        {new Date(mov.created_at).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </Text>
                    </View>
                    <Text style={[styles.movMonto, { color: mov.tipo === 'retiro' ? colors.expense : colors.income }]}>
                      {mov.tipo === 'retiro' ? '-' : '+'}{formatCLP(mov.monto)}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.confirmBtn, { flex: 0, marginTop: spacing.sm }]}
              onPress={() => setModalHistorial(false)}
            >
              <Text style={styles.confirmBtnText}>CERRAR</Text>
            </TouchableOpacity>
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
  headerAccentBar: { width: 32, height: 3, backgroundColor: colors.accent, transform: [{ skewX: '-20deg' }] },
  headerTitle:     { color: colors.accent, fontSize: typography.xxl, fontFamily: fonts.bold, letterSpacing: 6 },
  headerSub:       { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 3 },
  headerUnderline: { width: 120, height: 1, backgroundColor: colors.borderGlow, marginTop: spacing.xs },

  emptyCard:      { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.xl, borderWidth: 1, borderColor: colors.borderGlow, alignItems: 'center', gap: spacing.md, overflow: 'hidden' },
  emptyCornerTL:  { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.accent, borderTopLeftRadius: borderRadius.lg },
  emptyCornerBR:  { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.accent, borderBottomRightRadius: borderRadius.lg },
  emptyIcon:      { fontSize: 48, color: colors.accent },
  emptyText:      { color: colors.textPrimary, fontSize: typography.lg, fontFamily: fonts.bold, letterSpacing: 2 },
  emptySubtext:   { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.medium, textAlign: 'center', lineHeight: 20 },
  newMetaBtn:     { backgroundColor: colors.accent + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.accent, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, marginTop: spacing.xs },
  newMetaBtnText: { color: colors.accent, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },

  metaCard:         { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.borderGlow, gap: spacing.md, overflow: 'hidden' },
  metaCardDone:     { borderColor: colors.income + '66' },
  metaAccent:       { position: 'absolute', top: 0, left: 0, right: 0, height: 2 },
  metaCornerTL:     { position: 'absolute', top: 0, left: 0, width: 32, height: 32, borderTopWidth: 2, borderLeftWidth: 2, borderColor: colors.accent, borderTopLeftRadius: borderRadius.lg },
  metaCornerBR:     { position: 'absolute', bottom: 0, right: 0, width: 32, height: 32, borderBottomWidth: 2, borderRightWidth: 2, borderColor: colors.accent, borderBottomRightRadius: borderRadius.lg },
  metaHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaDesc:         { color: colors.textPrimary, fontSize: typography.xl, fontFamily: fonts.bold, flex: 1 },
  metaEstado:       { fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  metaFecha:        { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  aporteInfo:       { backgroundColor: colors.accent + '11', borderRadius: 4, borderWidth: 1, borderColor: colors.accent + '33', padding: spacing.sm },
  aporteInfoText:   { color: colors.accent, fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 1 },

  montosRow:    { flexDirection: 'row', alignItems: 'center' },
  montoItem:    { flex: 1, alignItems: 'center', gap: 2 },
  montoLabel:   { color: colors.textMuted, fontSize: typography.xs - 1, fontFamily: fonts.bold, letterSpacing: 1 },
  montoValue:   { fontSize: typography.md, fontFamily: fonts.bold },
  montoDivider: { width: 1, height: 32, backgroundColor: colors.border },

  progressBg:   { width: '100%', height: 10, backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.pill, overflow: 'hidden' },
  progressFill: { height: 10, borderRadius: borderRadius.pill },
  progresoRow:  { flexDirection: 'row', justifyContent: 'space-between' },
  progresoText: { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },

  accionesRow:      { flexDirection: 'row', gap: spacing.sm },
  abonarBtn:        { flex: 1, backgroundColor: colors.accent + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.accent + '66', padding: spacing.sm, alignItems: 'center' },
  abonarBtnText:    { color: colors.accent, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  retirarBtn:       { flex: 1, backgroundColor: colors.expense + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.expense + '66', padding: spacing.sm, alignItems: 'center' },
  retirarBtnText:   { color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  editBtn:          { flex: 1, backgroundColor: colors.primary + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.primary + '44', padding: spacing.sm, alignItems: 'center' },
  editBtnText:      { color: colors.primary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  historialBtn:     { flex: 1, backgroundColor: colors.credit + '22', borderRadius: 4, borderWidth: 1, borderColor: colors.credit + '44', padding: spacing.sm, alignItems: 'center' },
  historialBtnText: { color: colors.credit, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1 },
  deleteBtn:        { backgroundColor: colors.expense + '11', borderRadius: 4, borderWidth: 1, borderColor: colors.expense + '33', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, alignItems: 'center' },
  deleteBtnText:    { color: colors.expense, fontSize: typography.xs, fontFamily: fonts.bold },

  toggleBtn:           { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.primary, padding: spacing.md, alignItems: 'center' },
  toggleBtnActive:     { backgroundColor: colors.accent + '33', borderColor: colors.accent },
  toggleBtnText:       { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  toggleBtnTextActive: { color: colors.accent },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionLine:   { flex: 1, height: 1, backgroundColor: colors.border },
  sectionTitle:  { color: colors.accent, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 3 },

  proyeccionCard:    { backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, overflow: 'hidden' },
  proyeccionCorner:  { position: 'absolute', top: 0, right: 0, width: 0, height: 0, borderTopWidth: 24, borderLeftWidth: 24, borderTopColor: colors.primary, borderLeftColor: 'transparent' },
  proyeccionRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  proyeccionLabel:   { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 1, flex: 1 },
  proyeccionValue:   { fontSize: typography.md, fontFamily: fonts.bold },
  proyeccionRight:   { alignItems: 'flex-end', gap: 2 },
  proyeccionSub:     { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  proyeccionDivider: { height: 1, backgroundColor: colors.border },
  alertaCard:        { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.border, padding: spacing.sm },
  alertaText:        { fontSize: typography.xs, fontFamily: fonts.semibold, letterSpacing: 0.5 },

  movRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  movRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  movTipo:      { width: 36, height: 36, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  movDesc:      { color: colors.textPrimary, fontSize: typography.sm, fontFamily: fonts.semibold },
  movFecha:     { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  movMonto:     { fontSize: typography.md, fontFamily: fonts.bold },

  fab:     { position: 'absolute', bottom: 100, right: spacing.lg, width: 56, height: 56, borderRadius: 4, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', shadowColor: colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 12, elevation: 8, transform: [{ skewX: '-5deg' }] },
  fabText: { color: colors.background, fontSize: 28, fontFamily: fonts.bold, marginTop: -2 },

  modalOverlay:   { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalCard:      { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.xl, borderWidth: 1, borderColor: colors.border, gap: spacing.lg, overflow: 'hidden' },
  modalCornerTL:  { position: 'absolute', top: 0, left: 0, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderColor: colors.accent, borderTopLeftRadius: borderRadius.xl },
  modalCornerBR:  { position: 'absolute', bottom: 0, right: 0, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderColor: colors.accent },
  modalTitle:     { color: colors.accent, fontSize: typography.xl, fontFamily: fonts.bold, letterSpacing: 3, textAlign: 'center' },
  modalSubtitle:  { color: colors.textMuted, fontSize: typography.sm, fontFamily: fonts.medium, textAlign: 'center', marginTop: -spacing.sm },
  inputGroup:     { gap: spacing.xs },
  inputLabel:     { color: colors.textSecondary, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  input:          { backgroundColor: colors.surfaceAlt, borderRadius: 4, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.textPrimary, fontSize: typography.md, fontFamily: fonts.medium },
  inputHint:      { color: colors.textMuted, fontSize: typography.xs, fontFamily: fonts.medium },
  sugerenciaCard: { backgroundColor: colors.accent + '11', borderRadius: 4, borderWidth: 1, borderColor: colors.accent + '33', padding: spacing.sm, alignItems: 'center', gap: 2 },
  sugerenciaLabel:{ color: colors.accent, fontSize: typography.xs, fontFamily: fonts.bold, letterSpacing: 2 },
  sugerenciaValue:{ color: colors.accent, fontSize: typography.lg, fontFamily: fonts.bold },
  modalButtons:   { flexDirection: 'row', gap: spacing.sm },
  cancelBtn:      { flex: 1, padding: spacing.md, borderRadius: 4, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelBtnText:  { color: colors.textSecondary, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
  confirmBtn:     { flex: 1, padding: spacing.md, borderRadius: 4, backgroundColor: colors.accent, alignItems: 'center' },
  confirmBtnText: { color: colors.background, fontSize: typography.sm, fontFamily: fonts.bold, letterSpacing: 2 },
});