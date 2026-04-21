// src/theme/phantomUI.js
// Phantom UI — Velvet Wallet Theme (Persona 3 Reload inspired)

export const colors = {
    // Fondos
    background:     '#050A18',
    surface:        '#0A1628',
    surfaceAlt:     '#0F1F3D',
    card:           '#0D1B35',
  
    // Azules principales
    primary:        '#1E90FF',
    primaryLight:   '#4FAFFF',
    primaryDark:    '#0A5FCC',
  
    // Cyan / acento eléctrico
    accent:         '#00CFFF',
    accentGlow:     '#00CFFF33',
  
    // Textos
    textPrimary:    '#E8F4FF',
    textSecondary:  '#7AA5CC',
    textMuted:      '#3A5F8A',
  
    // Estados financieros
    income:         '#00E5A0',   // verde Persona
    expense:        '#FF4C6A',   // rojo/rosa
    credit:         '#FFB830',   // amarillo/dorado
    neutral:        '#7AA5CC',
  
    // Bordes y separadores
    border:         '#1A3A6A',
    borderGlow:     '#1E90FF44',
  
    // Overlay
    overlay:        '#050A18CC',
  };
  
  export const typography = {
    // Tamaños
    xs:   10,
    sm:   12,
    md:   14,
    lg:   16,
    xl:   20,
    xxl:  28,
    hero: 40,
  
    // Pesos
    regular:    '400',
    medium:     '500',
    bold:       '700',
    black:      '900',
  };
  
  export const spacing = {
    xs:  4,
    sm:  8,
    md:  16,
    lg:  24,
    xl:  32,
    xxl: 48,
  };
  
  export const borderRadius = {
    sm:   4,
    md:   8,
    lg:   16,
    xl:   24,
    pill: 999,
  };
  
  export const shadows = {
    glow: {
      shadowColor:   '#1E90FF',
      shadowOffset:  { width: 0, height: 0 },
      shadowOpacity: 0.6,
      shadowRadius:  12,
      elevation:     8,
    },
    accentGlow: {
      shadowColor:   '#00CFFF',
      shadowOffset:  { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius:  10,
      elevation:     6,
    },
    card: {
      shadowColor:   '#000',
      shadowOffset:  { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius:  8,
      elevation:     5,
    },
  };
  
  export default {
    colors,
    typography,
    spacing,
    borderRadius,
    shadows,
    fonts,
  };

  // Agrega esto al final de phantomUI.js, antes del export default
export const fonts = {
  regular:  'Rajdhani_400Regular',
  medium:   'Rajdhani_500Medium',
  semibold: 'Rajdhani_600SemiBold',
  bold:     'Rajdhani_700Bold',
};