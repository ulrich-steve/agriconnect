// app/nouvelleact.tsx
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
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function NouvelleActivite() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  
  const [typeActivite, setTypeActivite] = useState('');
  const [duree, setDuree] = useState('');
  const [quantite, setQuantite] = useState('');
  const [unite, setUnite] = useState('L');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState('');

  const API_URL = 'http://172.20.10.5:3000';

  const typesActivite = [
    { id: 'fertilisation', label: 'Fertilisation', icon: '🌾', unite: 'kg/ha' },
    { id: 'arrosage', label: 'Arrosage', icon: '💧', unite: 'L' },
    { id: 'traitement', label: 'Traitement', icon: '🛡️', unite: 'L/ha' },
    { id: 'desherbage', label: 'Désherbage', icon: '🌿', unite: 'L/ha' },
    { id: 'analyse_sol', label: 'Analyse sol', icon: '🔬', unite: '' },
    { id: 'recolte', label: 'Récolte', icon: '🌽', unite: 'kg' },
    { id: 'semis', label: 'Semis', icon: '🌱', unite: 'kg/ha' },
  ];

  const durees = [
    { valeur: '30', label: '30 min' },
    { valeur: '60', label: '1 heure' },
    { valeur: '90', label: '1h30' },
    { valeur: '120', label: '2 heures' },
    { valeur: '180', label: '3 heures' },
    { valeur: '240', label: '4 heures' },
  ];

  const unites = ['L', 'kg', 'L/ha', 'kg/ha', 'g', 'mg'];

  const handleSubmit = async () => {
    if (!typeActivite) {
      Alert.alert(t('common.error'), t('activites.typeRequired') || 'Veuillez sélectionner le type d\'activité');
      return;
    }
    if (!duree) {
      Alert.alert(t('common.error'), t('activites.durationRequired') || 'Veuillez sélectionner la durée');
      return;
    }
    if (!quantite && (typeActivite !== 'analyse_sol')) {
      Alert.alert(t('common.error'), t('activites.quantityRequired') || 'Veuillez entrer la quantité / dose');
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
        `${API_URL}/api/users/activites`,
        {
          title: typesActivite.find(t => t.id === typeActivite)?.label || typeActivite,
          type: typeActivite,
          date: date.toLocaleDateString('fr-FR'),
          status: 'Planifié',
          description: description || '',
          duration: duree,
          quantity: quantite,
          unit: unite,
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (response.data.success) {
        Alert.alert(
          '✅',
          t('activites.addSuccess'),
          [
            {
              text: 'OK',
              onPress: () => {
                router.setParams({ refresh: Date.now().toString() });
                router.back();
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('activites.addError'));
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const selectedType = typesActivite.find(t => t.id === typeActivite);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('activites.add')}</Text>
            <View style={{ width: 24 }} />
          </View>
        </LinearGradient>

        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            {/* Type d'activité */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('activites.type')} *
              </Text>
              <View style={styles.typeContainer}>
                {typesActivite.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.typeButton,
                      { 
                        backgroundColor: typeActivite === type.id ? colors.primary : colors.inputBackground,
                        borderColor: typeActivite === type.id ? colors.primary : colors.border,
                      }
                    ]}
                    onPress={() => {
                      setTypeActivite(type.id);
                      setUnite(type.unite);
                    }}
                  >
                    <Text style={styles.typeIcon}>{type.icon}</Text>
                    <Text
                      style={[
                        styles.typeText,
                        { color: typeActivite === type.id ? '#FFFFFF' : colors.text }
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Durée */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('activites.duration')} *
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.dureeScroll}
              >
                {durees.map((d) => (
                  <TouchableOpacity
                    key={d.valeur}
                    style={[
                      styles.dureeButton,
                      { 
                        backgroundColor: duree === d.valeur ? colors.primary : colors.inputBackground,
                        borderColor: duree === d.valeur ? colors.primary : colors.border,
                      }
                    ]}
                    onPress={() => setDuree(d.valeur)}
                  >
                    <Text
                      style={[
                        styles.dureeText,
                        { color: duree === d.valeur ? '#FFFFFF' : colors.text }
                      ]}
                    >
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Quantité */}
            {(typeActivite !== 'analyse_sol') && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Quantité / Dose *
                </Text>
                <View style={styles.quantiteContainer}>
                  <TextInput
                    style={[styles.quantiteInput, { 
                      backgroundColor: colors.inputBackground,
                      borderColor: colors.border,
                      color: colors.text,
                    }]}
                    placeholder="Ex: 15"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="numeric"
                    value={quantite}
                    onChangeText={setQuantite}
                  />
                  <View style={styles.uniteContainer}>
                    <Text style={[styles.uniteLabel, { color: colors.textSecondary }]}>
                      Unité
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {unites.map((u) => (
                        <TouchableOpacity
                          key={u}
                          style={[
                            styles.uniteButton,
                            { 
                              backgroundColor: unite === u ? colors.primary : colors.inputBackground,
                              borderColor: unite === u ? colors.primary : colors.border,
                            }
                          ]}
                          onPress={() => setUnite(u)}
                        >
                          <Text
                            style={[
                              styles.uniteText,
                              { color: unite === u ? '#FFFFFF' : colors.text }
                            ]}
                          >
                            {u}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </View>
                {selectedType && (
                  <Text style={[styles.helperText, { color: colors.textTertiary }]}>
                    Exemple: {selectedType.label === 'Fertilisation' ? '150 kg/ha' : 
                             selectedType.label === 'Arrosage' ? '500 L' :
                             selectedType.label === 'Traitement' ? '2 L/ha' : '15 kg'}
                  </Text>
                )}
              </View>
            )}

            {/* Date */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('activites.date')}
              </Text>
              <TouchableOpacity
                style={[styles.dateButton, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateIcon}>📅</Text>
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDate(date)}
                </Text>
                <Text style={[styles.dateChevron, { color: colors.textTertiary }]}>▼</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display="default"
                  onChange={onDateChange}
                />
              )}
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('activites.description')}
              </Text>
              <TextInput
                style={[styles.textArea, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder={t('activites.descriptionPlaceholder') || "Description détaillée de l'activité..."}
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>
          </View>

          {/* Recommandations */}
          {typeActivite === 'fertilisation' && (
            <View style={[styles.recommandationCard, { backgroundColor: isDarkMode ? '#1F2937' : '#FEF3C7' }]}>
              <Text style={styles.recommandationIcon}>💡</Text>
              <View style={styles.recommandationContent}>
                <Text style={[styles.recommandationTitle, { color: isDarkMode ? '#F59E0B' : '#D97706' }]}>
                  {t('conseil.recommendation')}
                </Text>
                <Text style={[styles.recommandationText, { color: isDarkMode ? '#FCD34D' : '#92400E' }]}>
                  Pour le maïs au stade actuel, utilisez un engrais riche en azote (N-P-K: 20-10-10) à raison de 150 kg/ha.
                </Text>
              </View>
            </View>
          )}

          {typeActivite === 'arrosage' && (
            <View style={[styles.recommandationCard, { backgroundColor: isDarkMode ? '#1F2937' : '#E0F2FE' }]}>
              <Text style={styles.recommandationIcon}>💧</Text>
              <View style={styles.recommandationContent}>
                <Text style={[styles.recommandationTitle, { color: isDarkMode ? '#60A5FA' : '#2563EB' }]}>
                  {t('conseil.recommendation')}
                </Text>
                <Text style={[styles.recommandationText, { color: isDarkMode ? '#93C5FD' : '#1E40AF' }]}>
                  Le maïs a besoin d'environ 500-800 mm d'eau par cycle. Arrosez tôt le matin ou tard le soir.
                </Text>
              </View>
            </View>
          )}

          {typeActivite === 'traitement' && (
            <View style={[styles.recommandationCard, { backgroundColor: isDarkMode ? '#1F2937' : '#FCE4EC' }]}>
              <Text style={styles.recommandationIcon}>🛡️</Text>
              <View style={styles.recommandationContent}>
                <Text style={[styles.recommandationTitle, { color: isDarkMode ? '#F87171' : '#DC2626' }]}>
                  {t('conseil.recommendation')}
                </Text>
                <Text style={[styles.recommandationText, { color: isDarkMode ? '#FCA5A5' : '#991B1B' }]}>
                  Traitez tôt le matin pour une meilleure efficacité. Portez un équipement de protection.
                </Text>
              </View>
            </View>
          )}

          {/* Bouton Ajouter */}
          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.disabledButton]} 
            onPress={handleSubmit}
            disabled={loading}
          >
            <LinearGradient
              colors={['#166534', '#15803D']}
              style={styles.submitGradient}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>{t('activites.add')}</Text>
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
    marginBottom: 12,
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  typeIcon: {
    fontSize: 18,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '500',
  },
  dureeScroll: {
    flexDirection: 'row',
  },
  dureeButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
  dureeText: {
    fontSize: 14,
    fontWeight: '500',
  },
  quantiteContainer: {
    gap: 12,
  },
  quantiteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  uniteContainer: {
    gap: 8,
  },
  uniteLabel: {
    fontSize: 12,
  },
  uniteButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 6,
    borderWidth: 1,
  },
  uniteText: {
    fontSize: 12,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
    marginTop: 8,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  dateIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
  },
  dateChevron: {
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 100,
  },
  recommandationCard: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 20,
  },
  recommandationIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  recommandationContent: {
    flex: 1,
  },
  recommandationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  recommandationText: {
    fontSize: 13,
    lineHeight: 18,
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 10,
  },
  submitGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
});