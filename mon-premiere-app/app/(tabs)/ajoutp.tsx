// app/ajoutp.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function AjouterParcelle() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [nom, setNom] = useState('');
  const [superficie, setSuperficie] = useState('');
  const [typeSol, setTypeSol] = useState('');
  const [localisation, setLocalisation] = useState('');

  const API_URL = 'http://172.20.10.5:3000';

  const typesSol = [
    'Argileux',
    'Sableux',
    'Limoneux',
    'Calcaire',
    'Humifère',
    'Tourbeux',
  ];

  const handleEnregistrer = async () => {
    if (!nom || !superficie || !typeSol) {
      Alert.alert(t('common.error'), t('parcelles.fieldRequired'));
      return;
    }

    setLoading(true);

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        Alert.alert(t('common.error'), 'Vous devez être connecté');
        router.replace('/login');
        return;
      }

      const response = await axios.post(
        `${API_URL}/api/users/parcelles`,
        {
          name: nom,
          surface: superficie,
          culture: typeSol,
          location: localisation || 'Non spécifié',
          status: 'actif',
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (response.data.success) {
        Alert.alert(
          '✅',
          t('parcelles.addSuccess'),
          [
            {
              text: 'OK',
              onPress: () => {
                // Forcer le rafraîchissement de la page home
                router.setParams({ refresh: Date.now().toString() });
                router.back();
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('parcelles.addError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('parcelles.add')}</Text>
            <View style={{ width: 24 }} />
          </View>
        </LinearGradient>

        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {/* Nom */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('parcelles.name')} *
              </Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder={t('parcelles.namePlaceholder') || "Ex: Parcelle Rivière"}
                placeholderTextColor={colors.textTertiary}
                value={nom}
                onChangeText={setNom}
              />
            </View>

            {/* Superficie */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('parcelles.surface')} *
              </Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder="500"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                value={superficie}
                onChangeText={setSuperficie}
              />
            </View>

            {/* Type de sol */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Type de sol *
              </Text>
              <View style={styles.typeSolContainer}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.typeSolScroll}
                >
                  {typesSol.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeSolButton,
                        { 
                          backgroundColor: typeSol === type ? colors.primary : colors.inputBackground,
                          borderColor: typeSol === type ? colors.primary : colors.border,
                        }
                      ]}
                      onPress={() => setTypeSol(type)}
                    >
                      <Text
                        style={[
                          styles.typeSolButtonText,
                          { color: typeSol === type ? '#FFFFFF' : colors.text }
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              {typeSol === '' && (
                <Text style={[styles.helperText, { color: colors.textTertiary }]}>
                  Sélectionnez le type de sol pour votre parcelle
                </Text>
              )}
            </View>

            {/* Localisation */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('parcelles.location')}
              </Text>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder={t('parcelles.locationPlaceholder') || "Ex: Yaoundé, Cameroun"}
                placeholderTextColor={colors.textTertiary}
                value={localisation}
                onChangeText={setLocalisation}
              />
            </View>
          </View>

          {/* Conseil */}
          <View style={[styles.infoCard, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
            <Text style={styles.infoIcon}>💡</Text>
            <View style={styles.infoContent}>
              <Text style={[styles.infoTitle, { color: isDarkMode ? '#34D399' : '#166534' }]}>
                {t('conseil.title')}
              </Text>
              <Text style={[styles.infoText, { color: isDarkMode ? '#D1D5DB' : '#4B5563' }]}>
                Une analyse du sol sera effectuée automatiquement pour vous donner des recommandations personnalisées.
              </Text>
            </View>
          </View>

          {/* Bouton Enregistrer */}
          <TouchableOpacity 
            style={[styles.saveButton, loading && styles.disabledButton]} 
            onPress={handleEnregistrer}
            disabled={loading}
          >
            <LinearGradient
              colors={['#166534', '#15803D']}
              style={styles.saveGradient}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.saveButtonText}>{t('common.save')}</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  formContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  typeSolContainer: {
    marginTop: 4,
  },
  typeSolScroll: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  typeSolButton: {
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },
  typeSolButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
    marginTop: 8,
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 24,
  },
  infoIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
  },
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  saveGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
});