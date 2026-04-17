// App.jsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { initDatabase } from './src/db/database';
import MainNavigator from './src/navigation/MainNavigator';
import { colors } from './src/theme/phantomUI';

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [error, setError]     = useState(null);

  useEffect(() => {
    try {
      initDatabase();
      setDbReady(true);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  if (!dbReady) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>◈ VELVET WALLET</Text>
        <Text style={styles.loadingSubtext}>Iniciando sistema...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.background}
      />
      <MainNavigator />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex:            1,
    backgroundColor: colors.background,
    alignItems:      'center',
    justifyContent:  'center',
    gap:             12,
  },
  loadingText: {
    color:      colors.accent,
    fontSize:   28,
    fontWeight: '900',
    letterSpacing: 4,
  },
  loadingSubtext: {
    color:    colors.textSecondary,
    fontSize: 14,
  },
  errorContainer: {
    flex:            1,
    backgroundColor: colors.background,
    alignItems:      'center',
    justifyContent:  'center',
    padding:         24,
  },
  errorText: {
    color:    colors.expense,
    fontSize: 14,
    textAlign: 'center',
  },
});