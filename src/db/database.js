// src/db/database.js
import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('velvet_wallet_v2.db');

export const initDatabase = () => {
  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS configuracion (
      clave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ingresos_extra (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion TEXT    NOT NULL,
      monto       REAL    NOT NULL,
      mes         INTEGER NOT NULL,
      anio        INTEGER NOT NULL,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gastos_fijos (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion TEXT    NOT NULL,
      monto       REAL    NOT NULL,
      categoria   TEXT    DEFAULT 'general',
      activo      INTEGER DEFAULT 1,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gastos_variables (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion TEXT    NOT NULL,
      monto       REAL    NOT NULL,
      categoria   TEXT    DEFAULT 'general',
      mes         INTEGER NOT NULL,
      anio        INTEGER NOT NULL,
      es_ahorro   INTEGER DEFAULT 0,
      created_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS creditos (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion     TEXT    NOT NULL,
      monto_total     REAL    NOT NULL,
      cuotas_total    INTEGER NOT NULL,
      cuotas_pagadas  INTEGER DEFAULT 0,
      monto_cuota     REAL    NOT NULL,
      dia_vencimiento INTEGER DEFAULT 1,
      activo          INTEGER DEFAULT 1,
      created_at      TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meta_ahorro (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion    TEXT    NOT NULL,
      monto_objetivo REAL    NOT NULL,
      monto_actual   REAL    DEFAULT 0,
      fecha_objetivo TEXT    NULL,
      activo         INTEGER DEFAULT 1,
      created_at     TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meta_movimientos (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      meta_id     INTEGER NOT NULL,
      tipo        TEXT    NOT NULL,
      monto       REAL    NOT NULL,
      descripcion TEXT    DEFAULT '',
      mes         INTEGER NOT NULL,
      anio        INTEGER NOT NULL,
      created_at  TEXT    DEFAULT (datetime('now'))
    );
  `);
};

// ─── CONFIGURACIÓN ───────────────────────────────────────
export const setConfig = (clave, valor) => {
  return db.runSync(
    'INSERT OR REPLACE INTO configuracion (clave, valor) VALUES (?, ?)',
    [clave, String(valor)]
  );
};

export const getConfig = (clave, defaultValue = null) => {
  const row = db.getFirstSync('SELECT valor FROM configuracion WHERE clave = ?', [clave]);
  return row ? row.valor : defaultValue;
};

// ─── INGRESOS EXTRA ──────────────────────────────────────
export const agregarIngresoExtra = (descripcion, monto, mes, anio) => {
  return db.runSync(
    'INSERT INTO ingresos_extra (descripcion, monto, mes, anio) VALUES (?, ?, ?, ?)',
    [descripcion, monto, mes, anio]
  );
};

export const obtenerIngresosExtra = (mes, anio) => {
  return db.getAllSync(
    'SELECT * FROM ingresos_extra WHERE mes = ? AND anio = ? ORDER BY created_at DESC',
    [mes, anio]
  );
};

export const eliminarIngresoExtra = (id) => {
  return db.runSync('DELETE FROM ingresos_extra WHERE id = ?', [id]);
};

// ─── GASTOS FIJOS ────────────────────────────────────────
export const agregarGastoFijo = (descripcion, monto, categoria) => {
  return db.runSync(
    'INSERT INTO gastos_fijos (descripcion, monto, categoria) VALUES (?, ?, ?)',
    [descripcion, monto, categoria]
  );
};

export const obtenerGastosFijos = () => {
  return db.getAllSync(
    'SELECT * FROM gastos_fijos WHERE activo = 1 ORDER BY categoria, descripcion'
  );
};

export const eliminarGastoFijo = (id) => {
  return db.runSync('UPDATE gastos_fijos SET activo = 0 WHERE id = ?', [id]);
};

export const editarGastoFijo = (id, descripcion, monto, categoria) => {
  return db.runSync(
    'UPDATE gastos_fijos SET descripcion = ?, monto = ?, categoria = ? WHERE id = ?',
    [descripcion, monto, categoria, id]
  );
};

// ─── GASTOS VARIABLES ────────────────────────────────────
export const agregarGastoVariable = (descripcion, monto, categoria, mes, anio, esAhorro = 0) => {
  return db.runSync(
    'INSERT INTO gastos_variables (descripcion, monto, categoria, mes, anio, es_ahorro) VALUES (?, ?, ?, ?, ?, ?)',
    [descripcion, monto, categoria, mes, anio, esAhorro]
  );
};

export const obtenerGastosVariables = (mes, anio) => {
  return db.getAllSync(
    'SELECT * FROM gastos_variables WHERE mes = ? AND anio = ? ORDER BY created_at DESC',
    [mes, anio]
  );
};

export const eliminarGastoVariable = (id) => {
  return db.runSync('DELETE FROM gastos_variables WHERE id = ?', [id]);
};

// ─── CRÉDITOS ────────────────────────────────────────────
export const agregarCredito = (descripcion, montoTotal, cuotasTotal, montoCuota, diaVencimiento) => {
  return db.runSync(
    'INSERT INTO creditos (descripcion, monto_total, cuotas_total, monto_cuota, dia_vencimiento) VALUES (?, ?, ?, ?, ?)',
    [descripcion, montoTotal, cuotasTotal, montoCuota, diaVencimiento]
  );
};

export const obtenerCreditos = () => {
  return db.getAllSync(
    'SELECT * FROM creditos WHERE activo = 1 ORDER BY created_at DESC'
  );
};

export const pagarCuota = (id) => {
  return db.runSync(
    'UPDATE creditos SET cuotas_pagadas = cuotas_pagadas + 1 WHERE id = ?', [id]
  );
};

export const setCuotasPagadas = (id, cuotas) => {
  return db.runSync(
    'UPDATE creditos SET cuotas_pagadas = ? WHERE id = ?', [cuotas, id]
  );
};

export const editarCredito = (id, descripcion, diaVencimiento) => {
  return db.runSync(
    'UPDATE creditos SET descripcion = ?, dia_vencimiento = ? WHERE id = ?',
    [descripcion, diaVencimiento, id]
  );
};

export const eliminarCredito = (id) => {
  return db.runSync('UPDATE creditos SET activo = 0 WHERE id = ?', [id]);
};

// ─── META DE AHORRO ──────────────────────────────────────
export const obtenerMeta = () => {
  return db.getFirstSync(
    'SELECT * FROM meta_ahorro WHERE activo = 1 ORDER BY created_at DESC'
  );
};

export const crearMeta = (descripcion, montoObjetivo, fechaObjetivo = null) => {
  db.runSync('UPDATE meta_ahorro SET activo = 0');
  return db.runSync(
    'INSERT INTO meta_ahorro (descripcion, monto_objetivo, fecha_objetivo) VALUES (?, ?, ?)',
    [descripcion, montoObjetivo, fechaObjetivo]
  );
};

export const editarMeta = (id, descripcion, montoObjetivo, fechaObjetivo) => {
  return db.runSync(
    'UPDATE meta_ahorro SET descripcion = ?, monto_objetivo = ?, fecha_objetivo = ? WHERE id = ?',
    [descripcion, montoObjetivo, fechaObjetivo, id]
  );
};

export const actualizarMontoMeta = (id, montoActual) => {
  return db.runSync(
    'UPDATE meta_ahorro SET monto_actual = ? WHERE id = ?',
    [montoActual, id]
  );
};

export const eliminarMeta = (id) => {
  return db.runSync('UPDATE meta_ahorro SET activo = 0 WHERE id = ?', [id]);
};

// ─── META MOVIMIENTOS ────────────────────────────────────
export const agregarMovimientoMeta = (metaId, tipo, monto, descripcion, mes, anio) => {
  return db.runSync(
    'INSERT INTO meta_movimientos (meta_id, tipo, monto, descripcion, mes, anio) VALUES (?, ?, ?, ?, ?, ?)',
    [metaId, tipo, monto, descripcion, mes, anio]
  );
};

export const obtenerMovimientosMeta = (metaId) => {
  return db.getAllSync(
    'SELECT * FROM meta_movimientos WHERE meta_id = ? ORDER BY created_at DESC',
    [metaId]
  );
};

// ─── RESUMEN MENSUAL ─────────────────────────────────────
export const obtenerResumenMensual = (mes, anio) => {
  const sueldoBase      = parseFloat(getConfig('sueldo_base', '0'));
  const ingresosExtra   = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM ingresos_extra WHERE mes = ? AND anio = ?',
    [mes, anio]
  );
  const gastosFijos     = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_fijos WHERE activo = 1'
  );
  const gastosVariables = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_variables WHERE mes = ? AND anio = ?',
    [mes, anio]
  );
  const creditos = db.getFirstSync(
    'SELECT COALESCE(SUM(monto_cuota), 0) as total FROM creditos WHERE activo = 1'
  );

  const totalIngresos = sueldoBase + (ingresosExtra?.total || 0);
  const totalGastos   = (gastosFijos?.total || 0) + (gastosVariables?.total || 0) + (creditos?.total || 0);
  const saldoRestante = totalIngresos - totalGastos;

  return {
    sueldoBase,
    totalIngresosExtra:   ingresosExtra?.total   || 0,
    totalIngresos,
    totalGastosFijos:     gastosFijos?.total     || 0,
    totalGastosVariables: gastosVariables?.total || 0,
    totalCreditos:        creditos?.total        || 0,
    totalGastos,
    saldoRestante,
  };
};

// ─── DATOS ANUALES ───────────────────────────────────────
export const obtenerDatosAnuales = (anio) => {
  const meses = [];
  for (let m = 1; m <= 12; m++) {
    const sueldoBase  = parseFloat(getConfig('sueldo_base', '0'));
    const extras      = db.getFirstSync(
      'SELECT COALESCE(SUM(monto), 0) as total FROM ingresos_extra WHERE mes = ? AND anio = ?', [m, anio]
    );
    const variables   = db.getFirstSync(
      'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_variables WHERE mes = ? AND anio = ?', [m, anio]
    );
    const fijos       = db.getFirstSync(
      'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_fijos WHERE activo = 1'
    );
    const creditos    = db.getFirstSync(
      'SELECT COALESCE(SUM(monto_cuota), 0) as total FROM creditos WHERE activo = 1'
    );
    const totalIngresos = sueldoBase + (extras?.total || 0);
    const totalGastos   = (fijos?.total || 0) + (variables?.total || 0) + (creditos?.total || 0);
    meses.push({ mes: m, ingresos: totalIngresos, gastos: totalGastos, saldo: totalIngresos - totalGastos });
  }
  return meses;
};

export const obtenerGastosPorCategoria = (mes, anio) => {
  const fijos     = db.getAllSync(
    'SELECT categoria, SUM(monto) as total FROM gastos_fijos WHERE activo = 1 GROUP BY categoria'
  );
  const variables = db.getAllSync(
    'SELECT categoria, SUM(monto) as total FROM gastos_variables WHERE mes = ? AND anio = ? GROUP BY categoria',
    [mes, anio]
  );
  const mapa = {};
  fijos.forEach(f    => { mapa[f.categoria] = (mapa[f.categoria] || 0) + f.total; });
  variables.forEach(v => { mapa[v.categoria] = (mapa[v.categoria] || 0) + v.total; });
  return Object.entries(mapa).map(([categoria, total]) => ({ categoria, total }));
};