import React, { useState } from 'react';
import { View, Text, TextInput, Switch, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { authStore } from '@uniconnect/shared';
import { UCaldasTheme } from '../constants/Colors';

export default function ProfileStepScreen() {
  const user = authStore((state) => state.user);
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [biography, setBiography] = useState('');
  const [studyPreference, setStudyPreference] = useState('');
  const [showEmail, setShowEmail] = useState(true);
  const [age, setAge] = useState('');

  const handleContinue = () => {
    router.push({
      pathname: '/(onboarding)/academic',
      params: { phone, biography, studyPreference, showEmail: showEmail ? 'true' : 'false', age },
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Información personal</Text>
      <Text style={styles.subtitle}>Estos datos serán visibles para otros estudiantes.</Text>

      <Text style={styles.label}>Celular (Opcional)</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ''))}
        placeholder="3000000000"
        keyboardType="numeric"
        placeholderTextColor="#999"
      />

      <Text style={styles.label}>Edad (Opcional)</Text>
      <TextInput
        style={styles.input}
        value={age}
        onChangeText={setAge}
        placeholder="18"
        keyboardType="numeric"
        placeholderTextColor="#999"
      />

      <Text style={styles.label}>Biografía (Opcional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={biography}
        onChangeText={setBiography}
        placeholder="Cuéntanos sobre ti..."
        multiline
        numberOfLines={3}
        placeholderTextColor="#999"
      />

      <Text style={styles.label}>Preferencia de estudio (Opcional)</Text>
      <TextInput
        style={styles.input}
        value={studyPreference}
        onChangeText={setStudyPreference}
        placeholder="Ej: Presencial, Virtual, Mixto"
        placeholderTextColor="#999"
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>¿Mostrar correo institucional?</Text>
        <Switch
          value={showEmail}
          onValueChange={setShowEmail}
          trackColor={{ false: '#767577', true: UCaldasTheme.dorado }}
          thumbColor={showEmail ? UCaldasTheme.azulOscuro : '#f4f3f4'}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleContinue}>
        <Text style={styles.buttonText}>Continuar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: UCaldasTheme.azulOscuro, marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16, color: '#333' },
  textArea: { height: 80, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingVertical: 12 },
  switchLabel: { fontSize: 14, fontWeight: '600', color: '#333', flex: 1 },
  button: { backgroundColor: UCaldasTheme.azulOscuro, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
