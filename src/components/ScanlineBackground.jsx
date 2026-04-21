// src/components/ScanlineBackground.jsx
import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../theme/phantomUI';

const { width, height } = Dimensions.get('window');
const LINE_HEIGHT = 4;
const LINE_COUNT  = Math.ceil(height / LINE_HEIGHT);

export default function ScanlineBackground({ children }) {
  const scrollAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(scrollAnim, {
        toValue:         1,
        duration:        8000,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const translateY = scrollAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [0, LINE_HEIGHT * 2],
  });

  return (
    <View style={styles.container}>
      {/* Scanlines layer */}
      <Animated.View style={[styles.scanlinesWrapper, { transform: [{ translateY }] }]}>
        {Array.from({ length: LINE_COUNT + 2 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.scanline,
              { opacity: i % 2 === 0 ? 0.03 : 0 }
            ]}
          />
        ))}
      </Animated.View>

      {/* Corner decorations */}
      <View style={styles.cornerTL} />
      <View style={styles.cornerTR} />
      <View style={styles.cornerBL} />
      <View style={styles.cornerBR} />

      {/* Vignette */}
      <View style={styles.vignette} pointerEvents="none" />

      {/* Content */}
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    backgroundColor: colors.background,
    overflow:        'hidden',
  },
  scanlinesWrapper: {
    position: 'absolute',
    top:      -LINE_HEIGHT * 2,
    left:     0,
    right:    0,
    bottom:   0,
  },
  scanline: {
    width:           '100%',
    height:          LINE_HEIGHT / 2,
    backgroundColor: '#00CFFF',
    marginBottom:    LINE_HEIGHT / 2,
  },

  // Corner decorations estilo Persona
  cornerTL: {
    position:        'absolute',
    top:             40,
    left:            12,
    width:           20,
    height:          20,
    borderTopWidth:  2,
    borderLeftWidth: 2,
    borderColor:     colors.accent,
    opacity:         0.4,
  },
  cornerTR: {
    position:         'absolute',
    top:              40,
    right:            12,
    width:            20,
    height:           20,
    borderTopWidth:   2,
    borderRightWidth: 2,
    borderColor:      colors.accent,
    opacity:          0.4,
  },
  cornerBL: {
    position:          'absolute',
    bottom:            95,
    left:              12,
    width:             20,
    height:            20,
    borderBottomWidth: 2,
    borderLeftWidth:   2,
    borderColor:       colors.accent,
    opacity:           0.4,
  },
  cornerBR: {
    position:          'absolute',
    bottom:            95,
    right:             12,
    width:             20,
    height:            20,
    borderBottomWidth: 2,
    borderRightWidth:  2,
    borderColor:       colors.accent,
    opacity:           0.4,
  },

  // Vignette oscuro en los bordes
  vignette: {
    position:        'absolute',
    top:             0,
    left:            0,
    right:           0,
    bottom:          0,
    borderWidth:     40,
    borderColor:     'rgba(0,0,0,0.4)',
    pointerEvents:   'none',
  },
  content: {
    flex: 1,
  },
});