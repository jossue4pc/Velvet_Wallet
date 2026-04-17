// src/db/database.js
import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('velvet_wallet.db');

export const initDatabase = () => {
  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS ingresos (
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
  `);
};

// ─── INGRESOS ───────────────────────────────────────────
export const agregarIngreso = (descripcion, monto, mes, anio) => {
  return db.runSync(
    'INSERT INTO ingresos (descripcion, monto, mes, anio) VALUES (?, ?, ?, ?)',
    [descripcion, monto, mes, anio]
  );
};

export const obtenerIngresos = (mes, anio) => {
  return db.getAllSync(
    'SELECT * FROM ingresos WHERE mes = ? AND anio = ? ORDER BY created_at DESC',
    [mes, anio]
  );
};

export const eliminarIngreso = (id) => {
  return db.runSync('DELETE FROM ingresos WHERE id = ?', [id]);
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
export const agregarGastoVariable = (descripcion, monto, categoria, mes, anio) => {
  return db.runSync(
    'INSERT INTO gastos_variables (descripcion, monto, categoria, mes, anio) VALUES (?, ?, ?, ?, ?)',
    [descripcion, monto, categoria, mes, anio]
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
    'UPDATE creditos SET cuotas_pagadas = cuotas_pagadas + 1 WHERE id = ?',
    [id]
  );
};

export const eliminarCredito = (id) => {
  return db.runSync('UPDATE creditos SET activo = 0 WHERE id = ?', [id]);
};

// ─── RESUMEN MENSUAL ─────────────────────────────────────
export const obtenerResumenMensual = (mes, anio) => {
  const ingresos = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM ingresos WHERE mes = ? AND anio = ?',
    [mes, anio]
  );
  const gastosFijos = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_fijos WHERE activo = 1'
  );
  const gastosVariables = db.getFirstSync(
    'SELECT COALESCE(SUM(monto), 0) as total FROM gastos_variables WHERE mes = ? AND anio = ?',
    [mes, anio]
  );
  const creditos = db.getFirstSync(
    'SELECT COALESCE(SUM(monto_cuota), 0) as total FROM creditos WHERE activo = 1'
  );

  const totalIngresos   = ingresos?.total || 0;
  const totalGastos     = (gastosFijos?.total || 0) + (gastosVariables?.total || 0) + (creditos?.total || 0);
  const saldoRestante   = totalIngresos - totalGastos;

  return {
    totalIngresos,
    totalGastosFijos:     gastosFijos?.total     || 0,
    totalGastosVariables: gastosVariables?.total || 0,
    totalCreditos:        creditos?.total        || 0,
    totalGastos,
    saldoRestante,
  };
};