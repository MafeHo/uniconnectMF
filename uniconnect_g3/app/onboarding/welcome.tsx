import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { authStore } from '@uniconnect/shared';
import { UCaldasTheme } from '../constants/Colors';

export default function WelcomeScreen() {
  const user = authStore((state) => state.user);
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Image
        source={{ uri: 'https://vectorseek.com/wp-content/uploads/2023/09/Universidad-de-Caldas-Logo-Vector.svg-.png' }}
        style={{ width: 120, height: 120, marginBottom: 20 }}
        resizeMode="contain"
      />
      <Text style={styles.title}>¡Bienvenido a UniConnect!</Text>
      <Text style={styles.subtitle}>
        Completa tu perfil para conectar con otros estudiantes de la Universidad de Caldas.
      </Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Nombre</Text>
        <Text style={styles.infoValue}>{user?.name || user?.full_name || ''}</Text>
        <Text style={styles.infoLabel}>Correo</Text>
        <Text style={styles.infoValue}>{user?.email || ''}</Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/(onboarding)/profile')}
      >
        <Text style={styles.buttonText}>Continuar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: UCaldasTheme.azulOscuro,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  infoCard: {
    width: '100%',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  button: {
    backgroundColor: UCaldasTheme.azulOscuro,
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
