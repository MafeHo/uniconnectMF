import { Stack } from 'expo-router';
import { UCaldasTheme } from '../constants/Colors';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: UCaldasTheme.azulOscuro },
        headerTintColor: '#fff',
        headerTitleAlign: 'center',
        headerBackVisible: false,
        gestureEnabled: false,
      }}
    >
      <Stack.Screen name="welcome" options={{ title: 'Paso 1 de 4', headerBackVisible: false }} />
      <Stack.Screen name="profile" options={{ title: 'Paso 2 de 4', headerBackVisible: true }} />
      <Stack.Screen name="academic" options={{ title: 'Paso 3 de 4', headerBackVisible: true }} />
      <Stack.Screen name="complete" options={{ title: 'Paso 4 de 4', headerBackVisible: false }} />
    </Stack>
  );
}
