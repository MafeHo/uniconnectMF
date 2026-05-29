import React, { useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { authStore } from '@uniconnect/shared';
import { AuthApi } from '@uniconnect/shared/api';
import { useAppNavigation } from '@/src/presentation/hooks/useAppNavigation.native';
import { UCaldasTheme } from './constants/Colors';
import apiClient from '@/src/data/sources/ApiClient';

const authApi = new AuthApi(apiClient);

GoogleSignin.configure({
  webClientId: '895388640215-ofua6j43igjdo6aj6d5dnennh4bgij19.apps.googleusercontent.com',
});

export default function LoginScreen() {
  const { setUser, setToken } = authStore((state) => state);
  const [authError, setAuthError] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigation = useAppNavigation();

  const handleGoogleLogin = async () => {
    if (Platform.OS === 'web') {
      window.location.href = `${process.env.EXPO_PUBLIC_BACKEND_URL}/auth/google?redirect=web`;
      return;
    }

    try {
      setLoading(true);

      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken || userInfo.idToken;

      if (!idToken) {
        Alert.alert('Error', 'No se pudo obtener el token de Google');
        return;
      }

      const response = await authApi.googleAuth(idToken);

      if (response.error) {
        if (response.error.message?.includes('Dominio no permitido')) {
          setAuthError(true);
        } else {
          Alert.alert('Error', response.error.message || 'Error de autenticación');
        }
        return;
      }

      const { token, user, onboarding_required } = response.data!;
      setUser(user as any);
      setToken(token);

      if (onboarding_required) {
        navigation.replace('/(onboarding)/welcome');
      } else {
        navigation.replace('/(tabs)/home');
      }
    } catch (error: any) {
      console.error('GoogleSignin error:', error);

      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }

      if (error.code === statusCodes.IN_PROGRESS) {
        return;
      }

      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert(
          'Google Play Services',
          'Los servicios de Google Play no están disponibles en este dispositivo.'
        );
        return;
      }

      Alert.alert('Error', 'Ocurrió un problema al iniciar sesión con Google.');
    } finally {
      setLoading(false);
    }
  };

  if (authError) {
    return (
      <View style={styles.container}>
        <Text style={[styles.title, { color: '#d32f2f' }]}>Acceso Denegado</Text>
        <Text style={styles.subtitle}>
          Debes usar obligatoriamente tu correo institucional de @ucaldas.edu.co para ingresar.
        </Text>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: UCaldasTheme.azulOscuro }]}
          onPress={() => setAuthError(false)}
        >
          <Text style={styles.buttonText}>Volver a intentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Image
        source={{ uri: 'https://vectorseek.com/wp-content/uploads/2023/09/Universidad-de-Caldas-Logo-Vector.svg-.png' }}
        style={{ width: 250, height: 250, marginBottom: 10 }}
        resizeMode="contain"
      />
      <Text style={{ color: UCaldasTheme.azulOscuro, fontSize: 24, fontWeight: 'bold', marginBottom: 10 }}>
        UniConnect G3
      </Text>
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleGoogleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Iniciando sesión...' : 'Iniciar sesión con Google'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1a73e8'
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
    marginTop: 10
  },
  button: {
    backgroundColor: '#4285F4',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    elevation: 3
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold'
  },
});
