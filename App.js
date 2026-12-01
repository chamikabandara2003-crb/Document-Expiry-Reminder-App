import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import DocumentFormScreen from './src/screens/DocumentFormScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { requestPermissions } from './src/notifications';
import { getDb } from './src/db';

const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    getDb();
    requestPermissions();
  }, []);

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#2f5fd0' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#f3f5fb' },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Document Expiry Reminder' }}
        />
        <Stack.Screen name="Form" component={DocumentFormScreen} />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Reminder Settings' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}