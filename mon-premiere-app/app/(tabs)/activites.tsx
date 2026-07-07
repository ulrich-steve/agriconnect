// app/activites.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Activites() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activites, setActivites] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newActivite, setNewActivite] = useState({
    title: '',
    type: '',
    date: '',
    status: 'Planifié',
    description: '',
  });

  const API_URL = 'http://172.20.10.5:3000';

  const activityTypes = [
    { label: 'Arrosage', value: 'arrosage' },
    { label: 'Fertilisation', value: 'fertilisation' },
    { label: 'Récolte', value: 'recolte' },
    { label: 'Traitement', value: 'traitement' },
    { label: 'Plantation', value: 'plantation' },
    { label: 'Autre', value: 'autre' },
  ];

  const statusOptions = [
    { label: 'Planifié', value: 'Planifié' },
    { label: 'En cours', value: 'En cours' },
    { label: 'Terminé', value: 'Terminé' },
    { label: 'Annulé', value: 'Annulé' },
  ];

  useEffect(() => {
    loadActivites();
  }, []);

  // ============================================
  // CHARGER LES ACTIVITÉS
  // ============================================
  const loadActivites = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        console.log('⚠️ Pas de token, redirection vers login');
        router.replace('/login');
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/api/users/activites`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        
        if (response.data.success) {
          setActivites(response.data.data || []);
          console.log('✅ Activités chargées:', response.data.data?.length || 0);
        }
      } catch (error) {
        console.warn('⚠️ Impossible de charger les activités du serveur');
        // Données par défaut
        setActivites([
          { id: '1', title: 'Arrosage', type: 'arrosage', date: '15/04/2026', status: 'Terminé', description: 'Arrosage des plantes' },
          { id: '2', title: 'Fertilisation', type: 'fertilisation', date: '15/04/2026', status: 'En cours', description: 'Fertilisation des cultures' },
          { id: '3', title: 'Récolte', type: 'recolte', date: '14/04/2026', status: 'Terminé', description: 'Récolte du maïs' },
          { id: '4', title: 'Traitement', type: 'traitement', date: '14/04/2026', status: 'Planifié', description: 'Traitement antiparasitaire' },
        ]);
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
    await loadActivites();
    setRefreshing(false);
  };

  // ============================================
  // AJOUTER UNE ACTIVITÉ
  // ============================================
  const handleAddActivite = async () => {
    if (!newActivite.title || !newActivite.date) {
      Alert.alert(t('common.error'), t('activites.fieldRequired') || 'Le titre et la date sont requis');
      return;
    }

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      const response = await axios.post(
        `${API_URL}/api/users/activites`,
        {
          title: newActivite.title,
          type: newActivite.type || 'autre',
          date: newActivite.date,
          status: newActivite.status || 'Planifié',
          description: newActivite.description || '',
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (response.data.success) {
        setActivites([response.data.data, ...activites]);
        setModalVisible(false);
        setNewActivite({ title: '', type: '', date: '', status: 'Planifié', description: '' });
        Alert.alert('✅', t('activites.addSuccess') || 'Activité ajoutée avec succès');
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('activites.addError') || 'Erreur lors de l\'ajout');
    }
  };

  // ============================================
  // SUPPRIMER UNE ACTIVITÉ
  // ============================================
  const handleDeleteActivite = (id) => {
    Alert.alert(
      t('common.delete') || 'Supprimer',
      t('activites.deleteConfirm') || 'Êtes-vous sûr de vouloir supprimer cette activité ?',
      [
        { text: t('common.cancel') || 'Annuler', style: 'cancel' },
        {
          text: t('common.delete') || 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const idToken = await AsyncStorage.getItem('idToken');
              await axios.delete(`${API_URL}/api/users/activites/${id}`, {
                headers: { Authorization: `Bearer ${idToken}` },
              });
              
              setActivites(activites.filter(a => a.id !== id));
              Alert.alert('✅', t('activites.deleteSuccess') || 'Activité supprimée avec succès');
            } catch (error) {
              console.error('❌ Erreur:', error);
              Alert.alert(t('common.error'), t('activites.deleteError') || 'Erreur lors de la suppression');
            }
          },
        },
      ]
    );
  };

  // ============================================
  // AFFICHER LES STATUTS
  // ============================================
  const getStatusStyle = (status) => {
    switch (status) {
      case 'Terminé':
        return { badge: styles.statusCompleted, text: styles.statusTextCompleted };
      case 'En cours':
        return { badge: styles.statusInProgress, text: styles.statusTextInProgress };
      case 'Planifié':
        return { badge: styles.statusPlanned, text: styles.statusTextPlanned };
      case 'Annulé':
        return { badge: styles.statusCancelled, text: styles.statusTextCancelled };
      default:
        return { badge: styles.statusPlanned, text: styles.statusTextPlanned };
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Terminé': return 'checkmark-circle';
      case 'En cours': return 'time';
      case 'Planifié': return 'calendar';
      case 'Annulé': return 'close-circle';
      default: return 'calendar';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {t('common.loading')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      {/* HEADER */}
      <View style={[styles.header, { 
        backgroundColor: colors.card, 
        borderBottomColor: colors.border 
      }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('activites.title')}
        </Text>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle" size={32} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* LISTE DES ACTIVITÉS */}
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {activites.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={60} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('activites.noActivites')}
            </Text>
            <TouchableOpacity 
              style={[styles.emptyButton, { backgroundColor: colors.primary }]}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.emptyButtonText}>+ {t('activites.add')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          activites.map((activite) => {
            const statusStyle = getStatusStyle(activite.status);
            const statusIcon = getStatusIcon(activite.status);
            return (
              <View key={activite.id} style={[styles.activityCard, { backgroundColor: colors.card }]}>
                <View style={styles.activityHeader}>
                  <View style={styles.activityLeft}>
                    <View style={[styles.activityIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                      <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={[styles.activityTitle, { color: colors.text }]}>
                        {activite.title}
                      </Text>
                      <Text style={[styles.activityType, { color: colors.textSecondary }]}>
                        {activite.type || t('activites.type')}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, statusStyle.badge]}>
                    <Ionicons name={statusIcon as any} size={12} color={statusStyle.text?.color || '#065F46'} />
                    <Text style={[styles.statusText, statusStyle.text]}>
                      {activite.status}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.activityDate, { color: colors.textSecondary }]}>
                  📅 {activite.date}
                </Text>
                {activite.description && (
                  <Text style={[styles.activityDescription, { color: colors.textSecondary }]}>
                    {activite.description}
                  </Text>
                )}

                <View style={styles.activityActions}>
                  <TouchableOpacity 
                    style={[styles.detailButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
                    onPress={() => Alert.alert(activite.title, `${t('activites.details')}: ${activite.title}\n📅 ${activite.date}\n📌 ${activite.status}\n📝 ${activite.description || 'Aucune description'}`)}
                  >
                    <Text style={[styles.detailButtonText, { color: colors.primary }]}>
                      {t('activites.details')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteActivite(activite.id)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Version */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: colors.textTertiary }]}>
            {t('home.version')} 2.0.1
          </Text>
        </View>
      </ScrollView>

      {/* MODAL D'AJOUT */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('activites.add')}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Titre */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('activites.title')} *
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder={t('activites.titlePlaceholder') || "Ex: Arrosage"}
                  placeholderTextColor={colors.textTertiary}
                  value={newActivite.title}
                  onChangeText={(text) => setNewActivite({ ...newActivite, title: text })}
                />
              </View>

              {/* Type */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('activites.type')}
                </Text>
                <View style={styles.typeContainer}>
                  {activityTypes.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.typeButton,
                        { 
                          backgroundColor: newActivite.type === type.value ? colors.primary : colors.inputBackground,
                          borderColor: newActivite.type === type.value ? colors.primary : colors.border,
                        }
                      ]}
                      onPress={() => setNewActivite({ ...newActivite, type: type.value })}
                    >
                      <Text style={[
                        styles.typeButtonText,
                        { color: newActivite.type === type.value ? '#FFFFFF' : colors.text }
                      ]}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Date */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('activites.date')} *
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={colors.textTertiary}
                  value={newActivite.date}
                  onChangeText={(text) => setNewActivite({ ...newActivite, date: text })}
                />
              </View>

              {/* Statut */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('activites.status')}
                </Text>
                <View style={styles.statusContainer}>
                  {statusOptions.map((status) => (
                    <TouchableOpacity
                      key={status.value}
                      style={[
                        styles.statusButton,
                        { 
                          backgroundColor: newActivite.status === status.value ? colors.primary : colors.inputBackground,
                          borderColor: newActivite.status === status.value ? colors.primary : colors.border,
                        }
                      ]}
                      onPress={() => setNewActivite({ ...newActivite, status: status.value })}
                    >
                      <Text style={[
                        styles.statusButtonText,
                        { color: newActivite.status === status.value ? '#FFFFFF' : colors.text }
                      ]}>
                        {status.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('activites.description')}
                </Text>
                <TextInput
                  style={[styles.inputDescription, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder={t('activites.descriptionPlaceholder') || "Description de l'activité"}
                  placeholderTextColor={colors.textTertiary}
                  value={newActivite.description}
                  onChangeText={(text) => setNewActivite({ ...newActivite, description: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <TouchableOpacity 
                style={[styles.addButton, { backgroundColor: colors.primary }]}
                onPress={handleAddActivite}
              >
                <Text style={styles.addButtonText}>
                  + {t('activites.add')}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
  safeArea: {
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  emptyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  activityCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  activityIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  activityType: {
    fontSize: 12,
    marginTop: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusCompleted: {
    backgroundColor: '#D1FAE5',
  },
  statusInProgress: {
    backgroundColor: '#FEF3C7',
  },
  statusPlanned: {
    backgroundColor: '#DBEAFE',
  },
  statusCancelled: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusTextCompleted: {
    color: '#065F46',
  },
  statusTextInProgress: {
    color: '#92400E',
  },
  statusTextPlanned: {
    color: '#1E40AF',
  },
  statusTextCancelled: {
    color: '#991B1B',
  },
  activityDate: {
    fontSize: 14,
    marginLeft: 48,
  },
  activityDescription: {
    fontSize: 14,
    marginLeft: 48,
    marginTop: 4,
  },
  activityActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginLeft: 48,
    gap: 12,
  },
  detailButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  versionText: {
    fontSize: 12,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '92%',
    maxHeight: '85%',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    gap: 12,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  inputDescription: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  addButton: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});