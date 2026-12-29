import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { COLORS } from './src/theme/theme';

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

function RoleTabs() {
  const { user } = useAuth();

  if (user?.role === 'clinician') {
    return (
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
          tabBarIcon: ({ color, size }) => {
            const icon =
              route.name === 'Practice'
                ? 'medkit-outline'
                : route.name === 'Patients'
                  ? 'people-outline'
                  : route.name === 'AIAssist'
                    ? 'chatbubble-ellipses-outline'
                    : 'person-circle-outline';
            return <Ionicons name={icon} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Practice" component={ClinicianHomeScreen} options={{ title: 'Practice' }} />
        <Tab.Screen name="Patients" component={ClinicianPatientsScreen} options={{ title: 'Patients' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Assist' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
      </Tab.Navigator>
    );
  }

  if (user?.role === 'admin') {
    return (
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
          tabBarIcon: ({ color, size }) => {
            const icon =
              route.name === 'AdminOps'
                ? 'shield-checkmark-outline'
                : route.name === 'Explorer'
                  ? 'grid-outline'
                  : route.name === 'AIAssist'
                    ? 'chatbubble-ellipses-outline'
                    : 'person-circle-outline';
            return <Ionicons name={icon} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="AdminOps" component={AdminHomeScreen} options={{ title: 'Ops & Ledger' }} />
        <Tab.Screen name="Explorer" component={AdminExplorerScreen} options={{ title: 'Explorer' }} />
        <Tab.Screen name="AIAssist" component={AIChatScreen} options={{ title: 'AI Chat' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Account' }} />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6, backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
        tabBarIcon: ({ color, size }) => {
          const map: Record<string, keyof typeof Ionicons.glyphMap> = {
            Home: 'home-outline',
            FindDoctor: 'search-outline',
            Health: 'pulse-outline',
            AIChat: 'chatbubble-ellipses-outline',
            Profile: 'person-circle-outline',
          };
          return <Ionicons name={map[route.name] || 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={PatientHomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="FindDoctor" component={FindDoctorScreen} options={{ title: 'Doctors' }} />
      <Tab.Screen name="Health" component={HealthHubScreen} options={{ title: 'Health' }} />
      <Tab.Screen name="AIChat" component={AIChatScreen} options={{ title: 'AI Chat' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.primaryDark, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }
  return user ? <RoleTabs /> : <LoginScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="auto" />
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
