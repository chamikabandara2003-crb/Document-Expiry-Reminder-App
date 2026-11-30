import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import DocumentFormScreen from './src/screens/DocumentFormScreen';
import { getDb } from './src/db';

const Stack = createNativeStackNavigator();

function ComingSoon() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Coming soon</Text>
    </View>
  );
}

export default function App() {
  useEffect(() => {
    getDb();
  }, []);

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator>
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Document Expiry Reminder' }}
        />
        <Stack.Screen name="Form" component={DocumentFormScreen} />
        <Stack.Screen name="Settings" component={ComingSoon} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}