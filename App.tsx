import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { COLORS, SHADOW } from './src/theme/theme';
import SplashOverlay from './src/components/SplashOverlay';

import LoginScreen from './src/screens/LoginScreen';
import PatientHomeScreen from './src/screens/PatientHomeScreen';
import FindDoctorScreen from './src/screens/FindDoctorScreen';
import HealthHubScreen from './src/screens/HealthHubScreen';
import AIChatScreen from './src/screens/AIChatScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ClinicianHomeScreen from './src/screens/ClinicianHomeScreen';
import ClinicianPatientsScreen from './src/screens/ClinicianPatientsScreen';
import AdminHomeScreen from './src/screens/AdminHomeScreen';
import AdminExplorerScreen from './src/screens/AdminExplorerScreen';

const Tab = createBottomTabNavigator();

function Material3TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 8);

  const iconFor = (name: string, focused: boolean): keyof typeof Ionicons.glyphMap => {
    const map: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
      Home: ['home', 'home-outline'],
      FindDoctor: ['search', 'search-outline'],
      Health: ['heart', 'heart-outline'],
      AIChat: ['sparkles', 'sparkles-outline'],
      AIAssist: ['sparkles', 'sparkles-outline'],
      Profile: ['person', 'person-outline'],
      Practice: ['medkit', 'medkit-outline'],
      Patients: ['people', 'people-outline'],
      AdminOps: ['stats-chart', 'stats-chart-outline'],
      Explorer: ['layers', 'layers-outline'],
    };
    const pair = map[name] || ['ellipse', 'ellipse-outline'];
    return focused ? pair[0] : pair[1];
  };

  return (
    <View style={[styles.bar, SHADOW.card, { paddingBottom: bottomPad }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = (options.title ?? route.name) as string;
        const focused = state.index === index;

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            activeOpacity={0.75}
            style={styles.item}
          >
            <View style={[styles.capsule, focused && styles.capsuleActive]}>
              <Ionicons
                name={iconFor(route.name, focused)}
                size={20}
                color={focused ? COLORS.primary : COLORS.muted}
              />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function RoleTabs() {
  const { user } = useAuth();

  if (user?.role === 'clinician') {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <Material3TabBar {...p} />}>
        <Tab.Screen name="Practice" component={ClinicianHomeScreen} options={{ title: 'Practice' }} />
        <Tab.Screen name="Patients" component={ClinicianPatientsScreen} options={{ title: 'Patients' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Copilot' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
      </Tab.Navigator>
    );
  }

  if (user?.role === 'admin') {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <Material3TabBar {...p} />}>
        <Tab.Screen name="AdminOps" component={AdminHomeScreen} options={{ title: 'Overview' }} />
        <Tab.Screen name="Explorer" component={AdminExplorerScreen} options={{ title: 'Directory' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Assist' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <Material3TabBar {...p} />}>
      <Tab.Screen name="Home" component={PatientHomeScreen} options={{ title: 'Today' }} />
      <Tab.Screen name="FindDoctor" component={FindDoctorScreen} options={{ title: 'Doctors' }} />
      <Tab.Screen name="Health" component={HealthHubScreen} options={{ title: 'Health' }} />
      <Tab.Screen name="AIChat" component={AIChatScreen} options={{ title: 'AI' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }
  return user ? <RoleTabs /> : <LoginScreen />;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'HealthSphere — Unified AI Health Intelligence';
    }
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer
          documentTitle={{
            formatter: (options, route) =>
              `${options?.title ?? route?.name ?? 'HealthSphere'} — HealthSphere`,
          }}
        >
          <StatusBar style="dark" />
          <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
            <RootNavigator />
            {showSplash && <SplashOverlay onFinish={() => setShowSplash(false)} />}
          </View>
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  capsule: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsuleActive: {
    backgroundColor: COLORS.primarySoft,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
