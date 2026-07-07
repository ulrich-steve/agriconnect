// app/parcelles.tsx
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

export default function Parcelles() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [parcelles, setParcelles] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newParcelle, setNewParcelle] = useState({
    name: '',
    surface: '',
    culture: '',
    location: '',
  });

  const API_URL = 'http://172.20.10.5:3000';

  useEffect(() => {
    loadParcelles();
  }, []);

  // ============================================
  // CHARGER LES PARCELLES
  // ============================================
  const loadParcelles = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        console.log('⚠️ Pas de token, redirection vers login');
        router.replace('/login');
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/api/users/parcelles`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        
        if (response.data.success) {
          setParcelles(response.data.data || []);
          console.log('✅ Parcelles chargées:', response.data.data?.length || 0);
        }
      } catch (error) {
        console.warn('⚠️ Impossible de charger les parcelles du serveur');
        // Données par défaut
        setParcelles([
          { 
            id: '1', 
            name: 'Parcelle A', 
            surface: '2.5', 
            culture: 'Maïs', 
            location: 'Yaoundé, Cameroun', 
            status: 'actif' 
          },
          { 
            id: '2', 
            name: 'Parcelle B', 
            surface: '1.8', 
            culture: 'Soja', 
            location: 'Mbalmayo, Cameroun', 
            status: 'repos' 
          },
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
    await loadParcelles();
    setRefreshing(false);
  };

  // ============================================
  // AJOUTER UNE PARCELLE
  // ============================================
  const handleAddParcelle = async () => {
    if (!newParcelle.name || !newParcelle.surface) {
      Alert.alert(t('common.error'), t('parcelles.fieldRequired'));
      return;
    }

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      const response = await axios.post(
        `${API_URL}/api/users/parcelles`,
        {
          name: newParcelle.name,
          surface: newParcelle.surface,
          culture: newParcelle.culture || 'Non spécifié',
          location: newParcelle.location || 'Non spécifié',
          status: 'actif',
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (response.data.success) {
        setParcelles([response.data.data, ...parcelles]);
        setModalVisible(false);
        setNewParcelle({ name: '', surface: '', culture: '', location: '' });
        Alert.alert('✅', t('parcelles.addSuccess'));
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('parcelles.addError'));
    }
  };

  // ============================================
  // SUPPRIMER UNE PARCELLE
  // ============================================
  const handleDeleteParcelle = (id) => {
    Alert.alert(
      t('common.delete'),
      t('parcelles.deleteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              const idToken = await AsyncStorage.getItem('idToken');
              await axios.delete(`${API_URL}/api/users/parcelles/${id}`, {
                headers: { Authorization: `Bearer ${idToken}` },
              });
              
              setParcelles(parcelles.filter(p => p.id !== id));
              Alert.alert('✅', t('parcelles.deleteSuccess'));
            } catch (error) {
              console.error('❌ Erreur:', error);
              Alert.alert(t('common.error'), t('parcelles.deleteError'));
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
    if (status === 'actif' || status === 'active') {
      return { badge: styles.statusBadgeActive, text: styles.statusTextActive };
    } else if (status === 'repos' || status === 'rest') {
      return { badge: styles.statusBadgeInactive, text: styles.statusTextInactive };
    } else {
      return { badge: styles.statusBadgeWarning, text: styles.statusTextWarning };
    }
  };

  const getStatusLabel = (status) => {
    if (status === 'actif' || status === 'active') return t('parcelles.statusActive');
    if (status === 'repos' || status === 'rest') return t('parcelles.statusRest');
    return t('parcelles.statusOther');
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
          {t('parcelles.title')}
        </Text>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle" size={32} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* LISTE DES PARCELLES */}
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {parcelles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="map-outline" size={60} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('parcelles.noParcelles')}
            </Text>
            <TouchableOpacity 
              style={[styles.emptyButton, { backgroundColor: colors.primary }]}
              onPress={() => setModalVisible(true)}
            >
              <Text style={styles.emptyButtonText}>+ {t('parcelles.add')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          parcelles.map((parcelle) => {
            const statusStyle = getStatusStyle(parcelle.status);
            return (
              <View key={parcelle.id} style={[styles.card, { backgroundColor: colors.card }]}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      {parcelle.name}
                    </Text>
                    <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                      {parcelle.surface} {t('parcelles.hectares')}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, statusStyle.badge]}>
                    <Text style={[styles.statusText, statusStyle.text]}>
                      {getStatusLabel(parcelle.status)}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.cardInfo, { color: colors.textSecondary }]}>
                  📍 {parcelle.location || 'Non spécifié'}
                </Text>
                <Text style={[styles.cardInfo, { color: colors.textSecondary }]}>
                  🌾 {t('parcelles.culture')}: {parcelle.culture || 'Non spécifié'}
                </Text>

                <View style={styles.cardActions}>
                  <TouchableOpacity 
                    style={[styles.detailButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
                    onPress={() => Alert.alert(parcelle.name, `${t('parcelles.details')}: ${parcelle.name}`)}
                  >
                    <Text style={[styles.detailButtonText, { color: colors.primary }]}>
                      {t('parcelles.details')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteParcelle(parcelle.id)}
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
                {t('parcelles.add')}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('parcelles.name')} *
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder="Parcelle A"
                  placeholderTextColor={colors.textTertiary}
                  value={newParcelle.name}
                  onChangeText={(text) => setNewParcelle({ ...newParcelle, name: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('parcelles.surface')} *
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder="2.5"
                  placeholderTextColor={colors.textTertiary}
                  value={newParcelle.surface}
                  onChangeText={(text) => setNewParcelle({ ...newParcelle, surface: text })}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('parcelles.culture')}
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder="Maïs"
                  placeholderTextColor={colors.textTertiary}
                  value={newParcelle.culture}
                  onChangeText={(text) => setNewParcelle({ ...newParcelle, culture: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  {t('parcelles.location')}
                </Text>
                <TextInput
                  style={[styles.input, { 
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                    color: colors.text,
                  }]}
                  placeholder="Yaoundé, Cameroun"
                  placeholderTextColor={colors.textTertiary}
                  value={newParcelle.location}
                  onChangeText={(text) => setNewParcelle({ ...newParcelle, location: text })}
                />
              </View>

              <TouchableOpacity 
                style={[styles.addButton, { backgroundColor: colors.primary }]}
                onPress={handleAddParcelle}
              >
                <Text style={styles.addButtonText}>
                  + {t('parcelles.add')}
                </Text>
              </TouchableOpacity>
            </View>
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  cardSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeActive: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeInactive: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeWarning: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusTextActive: {
    color: '#065F46',
  },
  statusTextInactive: {
    color: '#991B1B',
  },
  statusTextWarning: {
    color: '#92400E',
  },
  cardInfo: {
    fontSize: 14,
    marginBottom: 6,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 12,
  },
  detailButton: {
    flex: 1,
    paddingVertical: 10,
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
    width: '90%',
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
    marginBottom: 4,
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