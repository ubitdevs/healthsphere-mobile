import React, { useState } from 'react';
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

function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 8);

  const iconFor = (name: string, focused: boolean): keyof typeof Ionicons.glyphMap => {
    const map: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
      Home: ['home', 'home-outline'],
      FindDoctor: ['search', 'search-outline'],
      Health: ['pulse', 'pulse-outline'],
      AIChat: ['sparkles', 'sparkles-outline'],
      AIAssist: ['sparkles', 'sparkles-outline'],
      Profile: ['person', 'person-outline'],
      Practice: ['medkit', 'medkit-outline'],
      Patients: ['people', 'people-outline'],
      AdminOps: ['shield-checkmark', 'shield-checkmark-outline'],
      Explorer: ['grid', 'grid-outline'],
    };
    const pair = map[name] || ['ellipse', 'ellipse-outline'];
    return focused ? pair[0] : pair[1];
  };

  return (
    <View style={[styles.dockOuter, { paddingBottom: bottomOffset }]}>
      <View style={[styles.dock, SHADOW.dock]}>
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
              activeOpacity={0.8}
              style={[styles.tabItem, focused && styles.tabItemActive]}
            >
              <Ionicons
                name={iconFor(route.name, focused)}
                size={20}
                color={focused ? '#FFFFFF' : COLORS.muted}
              />
              <Text
                style={[styles.tabLabel, focused && styles.tabLabelActive]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function RoleTabs() {
  const { user } = useAuth();

  if (user?.role === 'clinician') {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <FloatingTabBar {...p} />}>
        <Tab.Screen name="Practice" component={ClinicianHomeScreen} options={{ title: 'Practice' }} />
        <Tab.Screen name="Patients" component={ClinicianPatientsScreen} options={{ title: 'Patients' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Assist' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
      </Tab.Navigator>
    );
  }

  if (user?.role === 'admin') {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <FloatingTabBar {...p} />}>
        <Tab.Screen name="AdminOps" component={AdminHomeScreen} options={{ title: 'Ledger' }} />
        <Tab.Screen name="Explorer" component={AdminExplorerScreen} options={{ title: 'Explorer' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Chat' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Account' }} />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <FloatingTabBar {...p} />}>
      <Tab.Screen name="Home" component={PatientHomeScreen} options={{ title: 'Home' }} />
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
      <View style={{ flex: 1, backgroundColor: COLORS.obsidian, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }
  return user ? <RoleTabs /> : <LoginScreen />;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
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
  dockOuter: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  dock: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 18,
    gap: 2,
  },
  tabItemActive: {
    backgroundColor: COLORS.primary,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
});
