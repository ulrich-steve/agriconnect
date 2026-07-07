// app/conseil.tsx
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
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Conseil() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [conseils, setConseils] = useState([]);
  const [selectedConseil, setSelectedConseil] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const API_URL = 'http://172.20.10.5:3000';

  const conseilIcons = {
    water: 'water-outline',
    repeat: 'repeat-outline',
    flask: 'flask-outline',
    leaf: 'leaf-outline',
    sunny: 'sunny-outline',
    cloud: 'cloud-outline',
    alert: 'alert-circle-outline',
    bulb: 'bulb-outline',
  };

  useEffect(() => {
    loadConseils();
  }, []);

  // ============================================
  // CHARGER LES CONSEILS
  // ============================================
  const loadConseils = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        console.log('⚠️ Pas de token, redirection vers login');
        router.replace('/login');
        return;
      }

      try {
        const response = await axios.get(`${API_URL}/api/users/conseils`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        
        if (response.data.success) {
          setConseils(response.data.data || []);
          console.log('✅ Conseils chargés:', response.data.data?.length || 0);
        }
      } catch (error) {
        console.warn('⚠️ Impossible de charger les conseils du serveur');
        // Données par défaut
        setConseils([
          { 
            id: '1', 
            title: t('conseil.conseil1Title'), 
            description: t('conseil.conseil1Desc'),
            icon: 'water',
            category: 'irrigation',
            details: 'L\'irrigation goutte à goutte permet une économie d\'eau de 30 à 50% tout en assurant une distribution précise de l\'eau aux racines des plantes.',
            source: 'FAO'
          },
          { 
            id: '2', 
            title: t('conseil.conseil2Title'), 
            description: t('conseil.conseil2Desc'),
            icon: 'repeat',
            category: 'culture',
            details: 'La rotation des cultures permet de maintenir la fertilité du sol, de réduire les maladies et d\'optimiser les rendements sur le long terme.',
            source: 'INRA'
          },
          { 
            id: '3', 
            title: t('conseil.conseil3Title'), 
            description: t('conseil.conseil3Desc'),
            icon: 'flask',
            category: 'sol',
            details: 'Une analyse de sol annuelle permet d\'adapter précisément les apports en nutriments et d\'optimiser la production agricole.',
            source: 'IRAD'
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
    await loadConseils();
    setRefreshing(false);
  };

  // ============================================
  // VOIR LES DÉTAILS D'UN CONSEIL
  // ============================================
  const handleViewDetails = (conseil) => {
    setSelectedConseil(conseil);
    setModalVisible(true);
  };

  // ============================================
  // RECHERCHER SUR LE WEB
  // ============================================
  const handleSearchWeb = (query) => {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query + ' agriculture conseil')}`;
    Linking.openURL(searchUrl);
  };

  // ============================================
  // OBTENIR LA COULEUR DE L'ICÔNE
  // ============================================
  const getIconColor = (category) => {
    switch (category) {
      case 'irrigation': return '#3B82F6';
      case 'culture': return '#F59E0B';
      case 'sol': return '#8B5CF6';
      case 'protection': return '#EF4444';
      case 'recolte': return '#10B981';
      default: return '#15803D';
    }
  };

  // ============================================
  // OBTENIR L'ICÔNE
  // ============================================
  const getIcon = (iconName) => {
    return conseilIcons[iconName] || 'bulb-outline';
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
          {t('conseil.title')}
        </Text>
        <TouchableOpacity onPress={() => {
          Alert.alert(
            t('conseil.refresh'),
            t('conseil.refreshConfirm') || 'Voulez-vous actualiser les conseils ?',
            [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('common.confirm'), onPress: onRefresh },
            ]
          );
        }}>
          <Ionicons name="sparkles" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* LISTE DES CONSEILS */}
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {conseils.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="bulb-outline" size={60} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('conseil.noRecommendations')}
            </Text>
            <TouchableOpacity 
              style={[styles.emptyButton, { backgroundColor: colors.primary }]}
              onPress={onRefresh}
            >
              <Text style={styles.emptyButtonText}>
                {t('conseil.refresh')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          conseils.map((conseil) => {
            const iconColor = getIconColor(conseil.category);
            const iconName = getIcon(conseil.icon);
            return (
              <View key={conseil.id} style={[styles.conseilCard, { backgroundColor: colors.card }]}>
                <View style={styles.conseilHeader}>
                  <View style={[styles.conseilIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                    <Ionicons name={iconName as any} size={24} color={iconColor} />
                  </View>
                  <View style={styles.conseilHeaderText}>
                    <Text style={[styles.conseilTitle, { color: colors.text }]}>
                      {conseil.title}
                    </Text>
                    {conseil.category && (
                      <Text style={[styles.conseilCategory, { color: colors.textSecondary }]}>
                        {t('conseil.category')}: {conseil.category}
                      </Text>
                    )}
                  </View>
                </View>

                <Text style={[styles.conseilDescription, { color: colors.textSecondary }]}>
                  {conseil.description}
                </Text>

                <View style={styles.conseilFooter}>
                  <TouchableOpacity 
                    style={[styles.detailButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
                    onPress={() => handleViewDetails(conseil)}
                  >
                    <Text style={[styles.detailButtonText, { color: colors.primary }]}>
                      {t('conseil.details')}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color={colors.primary} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[styles.searchButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
                    onPress={() => handleSearchWeb(conseil.title)}
                  >
                    <Ionicons name="search-outline" size={20} color={colors.primary} />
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

      {/* MODAL DÉTAILS */}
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
                {t('conseil.details')}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedConseil && (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={[styles.modalIconContainer, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                  <Ionicons 
                    name={getIcon(selectedConseil.icon) as any} 
                    size={40} 
                    color={getIconColor(selectedConseil.category)} 
                  />
                </View>

                <Text style={[styles.modalTitleText, { color: colors.text }]}>
                  {selectedConseil.title}
                </Text>

                <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
                  {selectedConseil.details || selectedConseil.description}
                </Text>

                {selectedConseil.source && (
                  <View style={styles.modalSource}>
                    <Text style={[styles.modalSourceLabel, { color: colors.textSecondary }]}>
                      {t('conseil.source')}:
                    </Text>
                    <Text style={[styles.modalSourceValue, { color: colors.text }]}>
                      {selectedConseil.source}
                    </Text>
                  </View>
                )}

                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={[styles.modalSearchButton, { backgroundColor: colors.primary }]}
                    onPress={() => handleSearchWeb(selectedConseil.title)}
                  >
                    <Ionicons name="search-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.modalSearchButtonText}>
                      {t('conseil.searchWeb')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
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
  conseilCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  conseilHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  conseilIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  conseilHeaderText: {
    flex: 1,
  },
  conseilTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  conseilCategory: {
    fontSize: 12,
    marginTop: 2,
  },
  conseilDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  conseilFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: '500',
    marginRight: 4,
  },
  searchButton: {
    padding: 8,
    borderRadius: 8,
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalBody: {
    gap: 12,
  },
  modalIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalTitleText: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 12,
  },
  modalSource: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalSourceLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalSourceValue: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  modalActions: {
    marginTop: 8,
  },
  modalSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  modalSearchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});