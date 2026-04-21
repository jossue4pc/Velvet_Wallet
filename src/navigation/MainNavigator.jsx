// src/navigation/MainNavigator.jsx
import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors, typography, fonts } from '../theme/phantomUI';
import MetaScreen from '../screens/MetaScreen';

import DashboardScreen from '../screens/DashboardScreen';
import IngresosScreen  from '../screens/IngresosScreen';
import GastosScreen    from '../screens/GastosScreen';
import CreditosScreen  from '../screens/CreditosScreen';

const Tab = createBottomTabNavigator();

const ICONS = {
  Dashboard: '◈',
  Ingresos:  '↑',
  Gastos:    '↓',
  Créditos:  '◎',
  Meta:      '◇',
};

const ScanLine = () => {
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.delay(2000),
        Animated.timing(scanAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const translateY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-40, 40] });
  const opacity    = scanAnim.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 0.8, 0.8, 0] });

  return (
    <Animated.View style={[styles.scanLine, { opacity, transform: [{ translateY }] }]} />
  );
};

const TabIcon = ({ label, focused }) => {
  const scaleAnim = useRef(new Animated.Value(focused ? 1 : 0.85)).current;
  const glowAnim  = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const slideAnim = useRef(new Animated.Value(focused ? 0 : 6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: focused ? 1 : 0.85, friction: 6, useNativeDriver: true }),
      Animated.timing(glowAnim,  { toValue: focused ? 1 : 0, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: focused ? 0 : 6, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [focused]);

  return (
    <Animated.View style={[
      styles.iconContainer,
      { transform: [{ scale: scaleAnim }, { translateY: slideAnim }] }
    ]}>
      <Animated.View style={[styles.iconGlow, { opacity: glowAnim }]} />
      {focused && <ScanLine />}
      {focused && <Animated.View style={[styles.topIndicator, { opacity: glowAnim }]} />}
      <Animated.Text style={[
        styles.iconSymbol,
        focused ? styles.iconFocused : styles.iconUnfocused,
        { opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }
      ]}>
        {ICONS[label]}
      </Animated.Text>
      <Text style={[styles.iconLabel, focused && styles.labelFocused]}>
        {label.toUpperCase()}
      </Text>
      {focused && <Animated.View style={[styles.activeDot, { opacity: glowAnim }]} />}
    </Animated.View>
  );
};

export default function MainNavigator() {
  const screens = {
    Dashboard: DashboardScreen,
    Ingresos:  IngresosScreen,
    Gastos:    GastosScreen,
    Créditos:  CreditosScreen,
    Meta:      MetaScreen,
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown:     false,
        tabBarStyle:     styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      {Object.keys(screens).map((name) => (
        <Tab.Screen
          key={name}
          name={name}
          component={screens[name]}
          options={{
            tabBarIcon: ({ focused }) => <TabIcon label={name} focused={focused} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth:  1,
    borderTopColor:  colors.border,
    height:          90,
    paddingBottom:   8,
    paddingTop:      8,
    elevation:       20,
  },
  iconContainer: {
    alignItems:     'center',
    justifyContent: 'center',
    width:          70,
    height:         56,
    gap:            2,
    position:       'relative',
    overflow:       'hidden',
  },
  iconGlow: {
    position:        'absolute',
    width:           52,
    height:          52,
    borderRadius:    8,
    backgroundColor: colors.accentGlow,
  },
  scanLine: {
    position:        'absolute',
    left:            0,
    right:           0,
    height:          1.5,
    backgroundColor: colors.accent,
    shadowColor:     colors.accent,
    shadowOffset:    { width: 0, height: 0 },
    shadowOpacity:   1,
    shadowRadius:    4,
  },
  topIndicator: {
    position:        'absolute',
    top:             -8,
    width:           24,
    height:          2,
    backgroundColor: colors.accent,
    borderRadius:    2,
    transform:       [{ skewX: '-20deg' }],
  },
  iconSymbol:   { fontSize: 22 },
  iconFocused:  { color: colors.accent },
  iconUnfocused:{ color: colors.textMuted },
  iconLabel: {
    fontSize:      8,
    color:         colors.textMuted,
    fontFamily:    fonts.bold,
    letterSpacing: 0.5,
  },
  labelFocused: { color: colors.accent },
  activeDot: {
    width:           16,
    height:          2,
    borderRadius:    1,
    backgroundColor: colors.accent,
    transform:       [{ skewX: '-20deg' }],
  },
});