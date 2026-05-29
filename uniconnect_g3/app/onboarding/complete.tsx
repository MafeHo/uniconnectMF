import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { authStore } from '@uniconnect/shared';
import { AuthApi } from '@uniconnect/shared/api';
import { UCaldasTheme } from '../constants/Colors';
import apiClient from '@/src/data/sources/ApiClient';
import { saveProfile as saveProfileUC } from '@/src/di/container';

const authApi = new AuthApi(apiClient);

export default function CompleteStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    phone: string;
    biography: string;
    studyPreference: string;
    showEmail: string;
    age: string;
    facultyId: string;
    careerId: string;
    subjects: string;
  }>();

  const user = authStore((state) => state.user);
  const [saving, setSaving] = useState(false);

  const subjects: string[] = params.subjects ? JSON.parse(params.subjects) : [];

  const handleComplete = async () => {
    if (!user?.id_user) return;
    setSaving(true);

    try {
      // 1. Save academic profile data
      if (user.id_user) {
        await saveProfileUC.execute(String(user.id_user), {
          phone: params.phone || '',
          biography: params.biography || '',
          studyPreference: params.studyPreference || '',
          showEmail: params.showEmail !== 'false',
          age: params.age || '',
          facultyId: params.facultyId || '',
          careerId: params.careerId || '',
          subjects,
        } as any);
      }

      // 2. Mark onboarding complete in backend
      await authApi.completeOnboarding();

      // 3. Update local store
      authStore.getState().setOnboardingCompleted();

      // 4. Navigate to home
      router.replace('/(tabs)/home');
    } catch (error: any) {
      console.error('[Onboarding] Error completing:', error);
      Alert.alert('Error', error?.message || 'No se pudo completar el registro');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>¡Casi listo!</Text>
      <Text style={styles.subtitle}>Revisa tu información antes de finalizar.</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Datos personales</Text>
        <Text style={styles.row}><Text style={styles.label}>Celular:</Text> {params.phone || '—'}</Text>
        <Text style={styles.row}><Text style={styles.label}>Edad:</Text> {params.age || '—'}</Text>
        <Text style={styles.row}><Text style={styles.label}>Biografía:</Text> {params.biography || '—'}</Text>
        <Text style={styles.row}><Text style={styles.label}>Preferencia:</Text> {params.studyPreference || '—'}</Text>
        <Text style={styles.row}><Text style={styles.label}>Mostrar email:</Text> {params.showEmail !== 'false' ? 'Sí' : 'No'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Datos académicos</Text>
        <Text style={styles.row}><Text style={styles.label}>Carrera ID:</Text> {params.careerId || '—'}</Text>
        <Text style={styles.row}><Text style={styles.label}>Materias:</Text> {subjects.length}</Text>
      </View>

      {saving ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={UCaldasTheme.azulOscuro} />
          <Text style={styles.loadingText}>Guardando información...</Text>
        </View>
      ) : (
        <TouchableOpacity style={styles.button} onPress={handleComplete}>
          <Text style={styles.buttonText}>Finalizar</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: UCaldasTheme.azulOscuro, marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 24 },
  card: { backgroundColor: '#f5f5f5', borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  row: { fontSize: 14, color: '#555', marginBottom: 6, lineHeight: 20 },
  label: { fontWeight: '600', color: '#333' },
  loadingContainer: { alignItems: 'center', marginTop: 24 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#666' },
  button: { backgroundColor: UCaldasTheme.azulOscuro, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
