// src/navigation/MainNavigator.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors, typography, spacing } from '../theme/phantomUI';

import DashboardScreen  from '../screens/DashboardScreen';
import IngresosScreen   from '../screens/IngresosScreen';
import GastosScreen     from '../screens/GastosScreen';
import CreditosScreen   from '../screens/CreditosScreen';
import GraficosScreen   from '../screens/GraficosScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ label, focused }) => {
  const icons = {
    Dashboard:  '◈',
    Ingresos:   '↑',
    Gastos:     '↓',
    Créditos:   '◎',
    Gráficos:   '▦',
  };

  return (
    <View style={styles.iconContainer}>
      <Text style={[styles.iconSymbol, focused && styles.iconFocused]}>
        {icons[label]}
      </Text>
      <Text style={[styles.iconLabel, focused && styles.labelFocused]}>
        {label}
      </Text>
      {focused && <View style={styles.activeDot} />}
    </View>
  );
};

export default function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Dashboard" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Ingresos"
        component={IngresosScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Ingresos" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Gastos"
        component={GastosScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Gastos" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Créditos"
        component={CreditosScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Créditos" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Gráficos"
        component={GraficosScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Gráficos" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor:  colors.surface,
        borderTopWidth:   1,
        borderTopColor:   colors.border,
        height:           90,
        paddingBottom:    28,
        paddingTop:       8,
      },
  iconContainer: {
    alignItems:     'center',
    justifyContent: 'center',
    width:          60,
    gap:            2,
  },
  iconSymbol: {
    fontSize:   20,
    color:      colors.textMuted,
  },
  iconFocused: {
    color:      colors.accent,
  },
  iconLabel: {
    fontSize:   9,
    color:      colors.textMuted,
    fontWeight: typography.medium,
  },
  labelFocused: {
    color:      colors.accent,
    fontWeight: typography.bold,
  },
  activeDot: {
    width:           4,
    height:          4,
    borderRadius:    2,
    backgroundColor: colors.accent,
    marginTop:       2,
  },
});