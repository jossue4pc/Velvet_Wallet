# 💎 Velvet Wallet

> Aplicación de finanzas personales para Android con estética **Phantom UI** inspirada en la saga Persona.

---

## 📲 Descargar la App

### ⬇️ [Descargar última versión (APK)](../../releases/latest)

> **Requisitos:** Android 8.0 o superior

### Pasos para instalar:
1. Descarga el archivo `.apk` desde la sección **[Releases](../../releases)**
2. En tu Android, ve a **Ajustes → Seguridad** (o Privacidad)
3. Activa **"Instalar apps de fuentes desconocidas"**
4. Abre el archivo `.apk` descargado e instala
5. ¡Listo! Busca **Velvet Wallet** en tu app drawer

---

## 📦 Releases

| Versión | Fecha | Cambios |
|---------|-------|---------|
| [v1.1](../../releases/tag/v1.1) | Abril 2026 | Fix teclado, formato miles CLP, sueldo por mes, meta aporte automático, proyección créditos, fix retiro parcial |
| [v1.0](../../releases/tag/v1.0) | Abril 2026 | Release inicial — Dashboard, Ingresos, Gastos, Créditos, Meta de ahorro |

---

## ✨ Características

### 💰 Ingresos
- Sueldo base configurable **por mes/año** — los cambios no afectan meses anteriores
- Registro de ingresos extra (freelance, bonos, etc.) por mes

### 📊 Gastos
- **Gastos fijos** — arriendo, servicios, etc. (aplican todos los meses)
- **Gastos variables** — registro puntual por mes con categorías
- Categorías: General, Arriendo, Servicios, Alimentación, Transporte, Salud, Educación, Entretenimiento

### 💳 Créditos
- Registro de préstamos con cálculo automático de cuota mensual
- Barra de progreso de cuotas pagadas
- Proyección de fecha de término
- Pago de cuota individual o pago total
- Edición de cuotas pagadas (útil para créditos ya en curso)

### 🎯 Meta de Ahorro
- Definir objetivo de compra con precio y fecha límite
- Proyección automática de meses necesarios según saldo disponible
- Aporte mensual configurable (manual o automático)
- Historial de depósitos y retiros
- Los ahorros se reflejan en gastos variables del mes

### 📈 Dashboard
- Saldo disponible del mes en tiempo real
- Barra de progreso de gasto mensual
- Desglose completo: ingresos, gastos fijos, variables y créditos
- Selector de mes con transición animada

---

## 🎨 Phantom UI

Tema visual inspirado en la estética de los juegos **Persona**, con:
- Paleta **midnight blue** con acentos cyan eléctrico
- Fuente **Rajdhani** (angular, tecnológica, estilo HUD)
- Animaciones de entrada escalonadas
- Partículas flotantes en la tarjeta de saldo
- Esquinas decorativas cortadas estilo Persona
- Scanlines sutiles de fondo
- Tab bar con indicadores animados
- Botones con feedback táctil (scale spring)

---

## 🛠️ Tech Stack

| Tecnología | Uso |
|-----------|-----|
| React Native | Framework principal |
| Expo | Build y desarrollo |
| expo-sqlite | Base de datos local |
| @react-navigation/native | Navegación |
| @expo-google-fonts/rajdhani | Tipografía |
| EAS Build | Generación de APK |

---

## 🗄️ Base de Datos

SQLite local (`velvet_wallet_v3.db`) con las siguientes tablas:

- `configuracion` — configuración general
- `sueldos` — sueldo base por mes/año
- `ingresos_extra` — ingresos puntuales por mes
- `gastos_fijos` — gastos recurrentes mensuales
- `gastos_variables` — gastos puntuales por mes
- `creditos` — préstamos y créditos activos
- `meta_ahorro` — objetivo de ahorro activo
- `meta_movimientos` — historial de depósitos y retiros

---

## 🚀 Instalación para Desarrollo

### Requisitos
- Node.js 18+
- Expo CLI
- Cuenta en [expo.dev](https://expo.dev)

### Setup

```bash
# Clonar el repositorio
git clone https://github.com/TUUSUARIO/VelvetWallet.git
cd VelvetWallet

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npx expo start
```

### Probar en dispositivo
1. Instala **Expo Go** desde Play Store
2. Escanea el QR que aparece en la terminal
3. Asegúrate que el teléfono y PC estén en la misma red WiFi

### Generar APK

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Login
eas login

# Build APK
eas build -p android --profile preview
```

---

## 📁 Estructura del Proyecto

```
VelvetWallet/
├── src/
│   ├── components/
│   │   ├── AnimatedNumber.jsx    # Contador animado
│   │   ├── KeyboardModal.jsx     # Modal con soporte de teclado
│   │   ├── MoneyInput.jsx        # Input con formato CLP
│   │   ├── MonthSelector.jsx     # Selector de mes animado
│   │   ├── PhantomButton.jsx     # Botón con feedback táctil
│   │   └── ScanlineBackground.jsx # Fondo con scanlines
│   ├── db/
│   │   └── database.js           # SQLite + todas las queries
│   ├── navigation/
│   │   └── MainNavigator.jsx     # Tab bar animada
│   ├── screens/
│   │   ├── DashboardScreen.jsx   # Panel principal
│   │   ├── IngresosScreen.jsx    # Gestión de ingresos
│   │   ├── GastosScreen.jsx      # Gestión de gastos
│   │   ├── CreditosScreen.jsx    # Gestión de créditos
│   │   └── MetaScreen.jsx        # Meta de ahorro
│   └── theme/
│       └── phantomUI.js          # Colores, tipografía, estilos
├── App.js
├── app.json
└── eas.json
```

---

## 💡 Funcionalidades Clave

- **Moneda:** Peso Chileno (CLP) con formato automático de miles
- **Sueldo histórico:** Cada mes guarda su propio sueldo, cambios futuros no afectan meses anteriores
- **Ahorro integrado:** Los aportes a la meta se registran como gastos variables y afectan el saldo
- **Retiro parcial:** Retirar de la meta reduce el gasto variable proporcionalmente, no lo elimina
- **Fecha automática:** La app siempre abre en el mes actual

---

## 📋 Cómo publicar una nueva Release en GitHub

1. Ve a tu repositorio en GitHub
2. Clic en **"Releases"** → **"Draft a new release"**
3. En **"Choose a tag"** escribe el número de versión (ej: `v1.2`) y crea el tag
4. Agrega el título y descripción de los cambios
5. Arrastra el archivo `.apk` descargado de EAS Build a la sección **"Attach binaries"**
6. Clic en **"Publish release"**

---

*Velvet Wallet — Phantom UI © 2026*
