// App.js
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useFonts, Rajdhani_400Regular, Rajdhani_500Medium, Rajdhani_600SemiBold, Rajdhani_700Bold } from '@expo-google-fonts/rajdhani';
import * as SplashScreen from 'expo-splash-screen';
import { initDatabase } from './src/db/database';
import MainNavigator from './src/navigation/MainNavigator';
import { colors } from './src/theme/phantomUI';
// Agrega el import arriba
import ScanlineBackground from './src/components/ScanlineBackground';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [error, setError]     = useState(null);

  const [fontsLoaded] = useFonts({
    Rajdhani_400Regular,
    Rajdhani_500Medium,
    Rajdhani_600SemiBold,
    Rajdhani_700Bold,
  });

  useEffect(() => {
    try {
      initDatabase();
      setDbReady(true);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, dbReady]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  if (!fontsLoaded || !dbReady) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>◈ VELVET WALLET</Text>
        <Text style={styles.loadingSubtext}>// INICIANDO SISTEMA //</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScanlineBackground>
        <MainNavigator />
      </ScanlineBackground>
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
    color:         colors.accent,
    fontSize:      28,
    fontFamily:    'Rajdhani_700Bold',
    letterSpacing: 6,
  },
  loadingSubtext: {
    color:         colors.textSecondary,
    fontFamily:    'Rajdhani_500Medium',
    fontSize:      13,
    letterSpacing: 3,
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