// app/ajouterculture.tsx
import React, { useState, useEffect } from 'react';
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
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from './context/ThemeContext';
import { useLanguage } from './context/LanguageContext';

export default function AjouterCulture() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerType, setDatePickerType] = useState('plantation');
  const [cultures, setCultures] = useState([]);
  const [selectedCultureId, setSelectedCultureId] = useState(null);
  const [formData, setFormData] = useState({
    variete: '',
    parcelle: '',
    datePlantation: new Date(),
    stade: 'Semis',
    sante: '100%',
    prochaineRecolte: new Date(),
  });

  const API_URL = 'http://172.20.10.5:3000';

  const stades = [
    'Semis',
    'Germination',
    'Croissance végétative',
    'Montaison',
    'Floraison',
    'Maturation',
    'Récolte',
  ];

  const santeOptions = ['100%', '95%', '90%', '85%', '80%', '75%', '70%'];

  useEffect(() => {
    loadCultures();
  }, []);

  // ============================================
  // CHARGER LES CULTURES
  // ============================================
  const loadCultures = async () => {
    try {
      setLoading(true);
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/culture`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (response.data.success) {
            setCultures(response.data.historique || []);
            console.log('✅ Cultures chargées:', response.data.historique?.length || 0);
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les cultures');
          setCultures([]);
        }
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // RAFRAÎCHIR
  // ============================================
  const onRefresh = async () => {
    setRefreshing(true);
    await loadCultures();
    setRefreshing(false);
  };

  // ============================================
  // FORMATER LA DATE
  // ============================================
  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  // ============================================
  // GÉRER LE CHANGEMENT DE DATE
  // ============================================
  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      if (datePickerType === 'plantation') {
        setFormData({ ...formData, datePlantation: selectedDate });
      } else {
        setFormData({ ...formData, prochaineRecolte: selectedDate });
      }
    }
  };

  // ============================================
  // GÉNÉRER DES CONSEILS AUTOMATIQUEMENT
  // ============================================
  const genererConseils = (variete, stade) => {
    const conseils = [];

    if (variete.toLowerCase().includes('maïs') || variete.toLowerCase().includes('mais')) {
      conseils.push('🌽 Arrosez régulièrement, surtout pendant la floraison.');
      conseils.push('🌽 Appliquez un engrais riche en azote au stade de montaison.');
      conseils.push('🌽 Surveillez l\'apparition de la chenille légionnaire.');
      
      if (stade === 'Semis' || stade === 'Germination') {
        conseils.push('🌱 Assurez une bonne humidité du sol pour la germination.');
        conseils.push('🌱 Espacez les plants de 80 cm pour une bonne croissance.');
      } else if (stade === 'Montaison') {
        conseils.push('📈 Apportez de l\'engrais azoté pour soutenir la croissance.');
        conseils.push('📈 Vérifiez l\'humidité du sol, le maïs a besoin d\'eau à ce stade.');
      } else if (stade === 'Floraison') {
        conseils.push('🌸 L\'eau est cruciale pendant la floraison pour le remplissage des grains.');
        conseils.push('🌸 Évitez le stress hydrique pour maximiser le rendement.');
      } else if (stade === 'Maturation') {
        conseils.push('🌾 Réduisez l\'arrosage pour favoriser le séchage des grains.');
        conseils.push('🌾 Surveillez les oiseaux qui peuvent endommager les épis.');
      }
    }

    if (variete.toLowerCase().includes('soja')) {
      conseils.push('🌱 Le soja fixe l\'azote, réduisez les apports d\'engrais azoté.');
      conseils.push('🌱 Assurez un bon drainage du sol.');
      conseils.push('🌱 Surveillez les maladies comme la rouille asiatique.');
    }

    if (variete.toLowerCase().includes('riz')) {
      conseils.push('🌾 Maintenez une lame d\'eau constante de 5-10 cm.');
      conseils.push('🌾 Appliquez un engrais riche en silice.');
      conseils.push('🌾 Surveillez les pyrale du riz.');
    }

    if (conseils.length === 0) {
      conseils.push('🌱 Assurez un arrosage régulier selon les besoins de la culture.');
      conseils.push('🌱 Surveillez l\'apparition de maladies et de ravageurs.');
      conseils.push('🌱 Appliquez un engrais adapté au stade de développement.');
      conseils.push('🌱 Effectuez un suivi régulier de la croissance des plantes.');
    }

    if (stade === 'Récolte') {
      conseils.push('🔄 Préparez le stockage pour la récolte.');
      conseils.push('🔄 Récoltez par temps sec pour éviter les moisissures.');
    }

    return conseils;
  };

  // ============================================
  // ENREGISTRER LA CULTURE
  // ============================================
  const handleSubmit = async () => {
    if (!formData.variete || !formData.parcelle) {
      Alert.alert(
        t('common.error'),
        t('culture.fieldRequired') || 'La variété et la parcelle sont requises'
      );
      return;
    }

    setSaving(true);

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        Alert.alert(t('common.error'), 'Vous devez être connecté');
        router.replace('/login');
        return;
      }

      const conseilsGeneres = genererConseils(formData.variete, formData.stade);

      const response = await axios.post(
        `${API_URL}/api/users/culture/historique`,
        {
          variete: formData.variete,
          parcelle: formData.parcelle,
          dateDebut: formatDate(formData.datePlantation),
          dateFin: formatDate(formData.prochaineRecolte),
          rendement: '0 tonnes/ha',
          statut: 'Planifiée',
          stade: formData.stade,
          sante: formData.sante,
          conseils: conseilsGeneres,
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (response.data.success) {
        setCultures([response.data.data, ...cultures]);
        setFormData({
          variete: '',
          parcelle: '',
          datePlantation: new Date(),
          stade: 'Semis',
          sante: '100%',
          prochaineRecolte: new Date(),
        });
        Alert.alert(
          '✅',
          t('culture.addSuccess') || 'Culture ajoutée avec succès',
          [
            {
              text: t('common.ok'),
              onPress: () => {
                router.setParams({ refresh: Date.now().toString() });
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('culture.addError') || 'Erreur lors de l\'ajout');
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // SUPPRIMER UNE CULTURE
  // ============================================
  const handleDeleteCulture = (id, name) => {
    Alert.alert(
      t('common.delete') || 'Supprimer',
      `Êtes-vous sûr de vouloir supprimer la culture "${name}" ?`,
      [
        { text: t('common.cancel') || 'Annuler', style: 'cancel' },
        {
          text: t('common.delete') || 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              const idToken = await AsyncStorage.getItem('idToken');
              
              const response = await axios.delete(
                `${API_URL}/api/users/culture/historique/${id}`,
                {
                  headers: { Authorization: `Bearer ${idToken}` },
                }
              );

              if (response.data.success) {
                setCultures(cultures.filter(c => c.id !== id));
                Alert.alert('✅', t('culture.deleteSuccess') || 'Culture supprimée avec succès');
                router.setParams({ refresh: Date.now().toString() });
              }
            } catch (error) {
              console.error('❌ Erreur:', error);
              Alert.alert(t('common.error'), t('culture.deleteError') || 'Erreur lors de la suppression');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  // ============================================
  // AFFICHER LES DÉTAILS D'UNE CULTURE
  // ============================================
  const showCultureDetails = (culture) => {
    Alert.alert(
      culture.variete || 'Détails',
      `${t('culture.parcelle')}: ${culture.parcelle || 'Non spécifié'}\n` +
      `${t('culture.plantingDate')}: ${culture.dateDebut || 'Non spécifié'}\n` +
      `${t('culture.yield')}: ${culture.rendement || '0 tonnes/ha'}\n` +
      `${t('culture.status')}: ${culture.statut || 'Planifiée'}\n` +
      `${t('culture.stage')}: ${culture.stade || 'Semis'}\n` +
      `${t('culture.health')}: ${culture.sante || '100%'}\n` +
      `📝 ${culture.notes || 'Aucune note'}`,
      [
        { text: t('common.close') },
        {
          text: t('common.delete') || 'Supprimer',
          style: 'destructive',
          onPress: () => handleDeleteCulture(culture.id, culture.variete)
        }
      ]
    );
  };

  if (loading) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {t('common.loading')}
          </Text>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* HEADER */}
        <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('culture.addTitle') || 'Ajouter une culture'}</Text>
            <View style={{ width: 24 }} />
          </View>
        </LinearGradient>

        {/* FORMULAIRE D'AJOUT */}
        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              📝 {t('culture.add') || 'Ajouter une culture'}
            </Text>

            {/* Variété */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.variete') || 'Variété'} *
              </Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder={t('culture.varietePlaceholder') || "Ex: Maïs hybride DK 777"}
                placeholderTextColor={colors.textTertiary}
                value={formData.variete}
                onChangeText={(text) => setFormData({ ...formData, variete: text })}
              />
            </View>

            {/* Parcelle */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.parcelle') || 'Parcelle'} *
              </Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }]}
                placeholder={t('culture.parcellePlaceholder') || "Ex: Parcelle Nord"}
                placeholderTextColor={colors.textTertiary}
                value={formData.parcelle}
                onChangeText={(text) => setFormData({ ...formData, parcelle: text })}
              />
            </View>

            {/* Date de plantation */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.plantingDate') || 'Date de plantation'}
              </Text>
              <TouchableOpacity
                style={[styles.dateButton, {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                }]}
                onPress={() => {
                  setDatePickerType('plantation');
                  setShowDatePicker(true);
                }}
              >
                <Text style={styles.dateIcon}>📅</Text>
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDate(formData.datePlantation)}
                </Text>
                <Text style={[styles.dateChevron, { color: colors.textTertiary }]}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* Stade */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.stage') || 'Stade'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {stades.map((stade) => (
                  <TouchableOpacity
                    key={stade}
                    style={[
                      styles.stadeButton,
                      {
                        backgroundColor: formData.stade === stade ? colors.primary : colors.inputBackground,
                        borderColor: formData.stade === stade ? colors.primary : colors.border,
                      }
                    ]}
                    onPress={() => setFormData({ ...formData, stade: stade })}
                  >
                    <Text
                      style={[
                        styles.stadeText,
                        { color: formData.stade === stade ? '#FFFFFF' : colors.text }
                      ]}
                    >
                      {stade}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Santé */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.health') || 'Santé'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {santeOptions.map((sante) => (
                  <TouchableOpacity
                    key={sante}
                    style={[
                      styles.santeButton,
                      {
                        backgroundColor: formData.sante === sante ? colors.primary : colors.inputBackground,
                        borderColor: formData.sante === sante ? colors.primary : colors.border,
                      }
                    ]}
                    onPress={() => setFormData({ ...formData, sante: sante })}
                  >
                    <Text
                      style={[
                        styles.santeText,
                        { color: formData.sante === sante ? '#FFFFFF' : colors.text }
                      ]}
                    >
                      {sante}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Date de récolte prévue */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('culture.nextHarvest') || 'Prochaine récolte prévue'}
              </Text>
              <TouchableOpacity
                style={[styles.dateButton, {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                }]}
                onPress={() => {
                  setDatePickerType('recolte');
                  setShowDatePicker(true);
                }}
              >
                <Text style={styles.dateIcon}>📅</Text>
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDate(formData.prochaineRecolte)}
                </Text>
                <Text style={[styles.dateChevron, { color: colors.textTertiary }]}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* Bouton Ajouter */}
            <TouchableOpacity
              style={[styles.submitButton, saving && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={saving}
            >
              <LinearGradient
                colors={['#166534', '#15803D']}
                style={styles.submitGradient}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    + {t('culture.add') || 'Ajouter la culture'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* LISTE DES CULTURES ENREGISTRÉES */}
          <View style={[styles.card, { backgroundColor: colors.card, marginTop: 10 }]}>
            <View style={styles.listHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                📋 {t('culture.savedCultures') || 'Mes cultures'}
              </Text>
              <Text style={[styles.listCount, { color: colors.textSecondary }]}>
                {cultures.length} culture{cultures.length > 1 ? 's' : ''}
              </Text>
            </View>

            {cultures.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="leaf-outline" size={40} color={colors.textTertiary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  {t('culture.noSavedCultures') || 'Aucune culture enregistrée'}
                </Text>
              </View>
            ) : (
              cultures.map((culture) => (
                <TouchableOpacity
                  key={culture.id}
                  style={[styles.cultureItem, { borderBottomColor: colors.border }]}
                  onPress={() => showCultureDetails(culture)}
                  onLongPress={() => handleDeleteCulture(culture.id, culture.variete)}
                >
                  <View style={styles.cultureItemLeft}>
                    <View style={[styles.cultureItemIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                      <Ionicons name="leaf" size={20} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={[styles.cultureItemName, { color: colors.text }]}>
                        {culture.variete}
                      </Text>
                      <Text style={[styles.cultureItemSub, { color: colors.textSecondary }]}>
                        📍 {culture.parcelle} • {culture.dateDebut}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.cultureItemRight}>
                    <View style={[styles.cultureStatusBadge, { 
                      backgroundColor: culture.statut === 'Planifiée' ? '#FEF3C7' : '#D1FAE5' 
                    }]}>
                      <Text style={[styles.cultureStatusText, { 
                        color: culture.statut === 'Planifiée' ? '#92400E' : '#065F46' 
                      }]}>
                        {culture.statut || 'Planifiée'}
                      </Text>
                    </View>
                    <TouchableOpacity 
                      onPress={() => handleDeleteCulture(culture.id, culture.variete)}
                      style={styles.deleteSmallButton}
                    >
                      <Ionicons name="close-circle" size={22} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* Information sur les conseils */}
          <View style={[styles.infoCard, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
            <Text style={styles.infoIcon}>💡</Text>
            <View style={styles.infoContent}>
              <Text style={[styles.infoTitle, { color: colors.primary }]}>
                {t('conseil.title') || 'Conseils personnalisés'}
              </Text>
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                {t('culture.conseilInfo') || 'Des conseils sont générés automatiquement en fonction de votre culture et de son stade de développement.'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* DatePicker */}
      {showDatePicker && (
        <DateTimePicker
          value={datePickerType === 'plantation' ? formData.datePlantation : formData.prochaineRecolte}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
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
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  dateIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  dateText: {
    flex: 1,
    fontSize: 15,
  },
  dateChevron: {
    fontSize: 12,
  },
  stadeButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 6,
  },
  stadeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  santeButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 6,
  },
  santeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  submitGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
  // Liste des cultures
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listCount: {
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 8,
  },
  cultureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  cultureItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cultureItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cultureItemName: {
    fontSize: 14,
    fontWeight: '600',
  },
  cultureItemSub: {
    fontSize: 12,
    marginTop: 1,
  },
  cultureItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cultureStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  cultureStatusText: {
    fontSize: 10,
    fontWeight: '500',
  },
  deleteSmallButton: {
    padding: 2,
  },
  infoCard: {
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    marginTop: 4,
  },
  infoIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 17,
  },
});