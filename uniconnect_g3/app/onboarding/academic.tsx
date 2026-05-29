import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useProfile } from '@/src/presentation/hooks/useProfile';
import { AcademicHierarchySelector } from '@/src/presentation/components/profile/AcademicHierarchySelector';
import { UCaldasTheme } from '../constants/Colors';

export default function AcademicStepScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    phone: string;
    biography: string;
    studyPreference: string;
    showEmail: string;
    age: string;
  }>();

  const {
    profileData,
    setProfileData,
    careers,
    sections,
    loading,
    fetchingStructure,
    updateCareer,
  } = useProfile();

  const handleContinue = () => {
    router.push({
      pathname: '/(onboarding)/complete',
      params: {
        phone: params.phone || '',
        biography: params.biography || '',
        studyPreference: params.studyPreference || '',
        showEmail: params.showEmail || 'true',
        age: params.age || '',
        facultyId: profileData.facultyId || '',
        careerId: profileData.careerId || '',
        subjects: JSON.stringify(profileData.subjects || []),
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={UCaldasTheme.azulOscuro} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Información académica</Text>
      <Text style={styles.subtitle}>
        Selecciona tu facultad, carrera y materias para conectar con compañeros de tu área.
      </Text>

      <AcademicHierarchySelector
        profileData={profileData}
        setProfileData={setProfileData}
        careers={careers}
        sections={sections}
        fetchingStructure={fetchingStructure}
        updateCareer={updateCareer}
      />

      <TouchableOpacity
        style={[styles.button, !profileData.careerId && styles.buttonDisabled]}
        onPress={handleContinue}
        disabled={!profileData.careerId}
      >
        <Text style={styles.buttonText}>
          {profileData.careerId ? 'Continuar' : 'Selecciona una carrera primero'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: UCaldasTheme.azulOscuro, marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20, lineHeight: 20 },
  button: { backgroundColor: UCaldasTheme.azulOscuro, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
