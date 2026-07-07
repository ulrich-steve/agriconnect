// app/(tabs)/culture.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const { width } = Dimensions.get('window');

export default function Culture() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('actuelle');
  const [cultureData, setCultureData] = useState(null);
  const [historique, setHistorique] = useState([]);
  const [hasData, setHasData] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const API_URL = 'http://172.20.10.5:3000';

  const tabs = [
    { id: 'actuelle', label: t('culture.tabCurrent') || 'Culture actuelle' },
    { id: 'historique', label: t('culture.tabHistory') || 'Historique' },
  ];

  useEffect(() => {
    loadCultureData();
  }, []);

  // ============================================
  // CHARGER LES DONNÉES CULTURE
  // ============================================
  const loadCultureData = async () => {
    try {
      setLoading(true);
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/culture`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (response.data.success) {
            const data = response.data.data;
            const history = response.data.historique || [];
            
            if (data && Object.keys(data).length > 0) {
              setCultureData(data);
              setHasData(true);
            } else {
              setCultureData(null);
              setHasData(false);
            }
            
            setHistorique(history);
            console.log('✅ Données culture chargées');
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les données culture');
          setCultureData(null);
          setHasData(false);
          setHistorique([]);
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
    await loadCultureData();
    setRefreshing(false);
  };

  // ============================================
  // SUPPRIMER LA CULTURE ACTUELLE
  // ============================================
  const handleDeleteCurrentCulture = () => {
    if (!cultureData) return;
    
    Alert.alert(
      t('common.delete') || 'Supprimer',
      `Êtes-vous sûr de vouloir supprimer la culture actuelle "${cultureData.variete}" ?`,
      [
        { text: t('common.cancel') || 'Annuler', style: 'cancel' },
        {
          text: t('common.delete') || 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              const idToken = await AsyncStorage.getItem('idToken');
              
              // Supprimer la culture actuelle dans Firestore
              await axios.put(
                `${API_URL}/api/users/culture`,
                { 
                  variete: '',
                  parcelle: '',
                  datePlantation: '',
                  age: 0,
                  stade: '',
                  sante: '',
                  prochaineRecolte: '',
                  conseils: []
                },
                {
                  headers: { Authorization: `Bearer ${idToken}` },
                }
              );
              
              setCultureData(null);
              setHasData(false);
              Alert.alert('✅', t('culture.deleteSuccess') || 'Culture supprimée avec succès');
              router.setParams({ refresh: Date.now().toString() });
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
  // SUPPRIMER UNE CULTURE DE L'HISTORIQUE
  // ============================================
  const handleDeleteHistoryCulture = (id, name) => {
    Alert.alert(
      t('common.delete') || 'Supprimer',
      `Êtes-vous sûr de vouloir supprimer "${name}" de l'historique ?`,
      [
        { text: t('common.cancel') || 'Annuler', style: 'cancel' },
        {
          text: t('common.delete') || 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              const idToken = await AsyncStorage.getItem('idToken');
              
              await axios.delete(
                `${API_URL}/api/users/culture/historique/${id}`,
                {
                  headers: { Authorization: `Bearer ${idToken}` },
                }
              );
              
              setHistorique(historique.filter(item => item.id !== id));
              Alert.alert('✅', t('culture.deleteSuccess') || 'Culture supprimée avec succès');
              router.setParams({ refresh: Date.now().toString() });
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
  // AFFICHER LES DÉTAILS
  // ============================================
  const showDetails = (item, isCurrent = false) => {
    const title = isCurrent ? '🌽 ' + (item.variete || 'Culture actuelle') : item.variete || 'Détails';
    const message = 
      `${t('culture.parcelle')}: ${item.parcelle || 'Non spécifié'}\n` +
      `${t('culture.plantingDate')}: ${item.dateDebut || item.datePlantation || 'Non spécifié'}\n` +
      `${t('culture.yield')}: ${item.rendement || '0 tonnes/ha'}\n` +
      `${t('culture.status')}: ${item.statut || 'Non spécifié'}\n` +
      `${t('culture.stage')}: ${item.stade || 'Non spécifié'}\n` +
      `${t('culture.health')}: ${item.sante || 'Non spécifié'}\n` +
      `📝 ${item.notes || 'Aucune note'}`;

    if (isCurrent) {
      Alert.alert(
        title,
        message,
        [
          { text: t('common.close') },
          {
            text: t('common.delete') || 'Supprimer',
            style: 'destructive',
            onPress: handleDeleteCurrentCulture
          }
        ]
      );
    } else {
      Alert.alert(
        title,
        message,
        [
          { text: t('common.close') },
          {
            text: t('common.delete') || 'Supprimer',
            style: 'destructive',
            onPress: () => handleDeleteHistoryCulture(item.id, item.variete)
          }
        ]
      );
    }
  };

  // ============================================
  // AFFICHER LE MESSAGE "AUCUNE CULTURE"
  // ============================================
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="leaf-outline" size={80} color={colors.textTertiary} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        {t('culture.emptyTitle') || 'Aucune culture'}
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        {t('culture.emptySubtitle') || 'Vous n\'avez pas encore de culture enregistrée.'}
      </Text>
      <TouchableOpacity 
        style={[styles.emptyButton, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/ajouterculture')}
      >
        <Ionicons name="add" size={24} color="#FFFFFF" />
        <Text style={styles.emptyButtonText}>
          {t('culture.add') || 'Ajouter une culture'}
        </Text>
      </TouchableOpacity>
    </View>
  );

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
      <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('culture.title') || 'Ma Culture'}</Text>
          <TouchableOpacity onPress={() => router.push('/ajouterculture')}>
            <Ionicons name="add-circle" size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* TABS - masquer si pas de données */}
      {hasData && (
        <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.tabActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === tab.id ? colors.primary : colors.textSecondary },
                  activeTab === tab.id && styles.tabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* CONTENU */}
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {!hasData ? (
          renderEmptyState()
        ) : activeTab === 'actuelle' && cultureData ? (
          <View style={styles.content}>
            {/* Carte Culture Actuelle */}
            <LinearGradient
              colors={isDarkMode ? ['#1F2937', '#111827'] : ['#FFFFFF', '#F0FDF4']}
              style={styles.cultureCard}
            >
              <View style={styles.cultureHeader}>
                <Text style={styles.cultureIcon}>🌽</Text>
                <View style={styles.cultureHeaderInfo}>
                  <Text style={[styles.cultureVariete, { color: colors.text }]}>
                    {cultureData.variete}
                  </Text>
                  <Text style={[styles.cultureParcelle, { color: colors.textSecondary }]}>
                    {cultureData.parcelle}
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={handleDeleteCurrentCulture}
                  style={styles.deleteIconButton}
                >
                  <Ionicons name="trash-outline" size={22} color="#EF4444" />
                </TouchableOpacity>
              </View>

              <View style={styles.infoGrid}>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>
                    {t('culture.plantingDate') || 'Date de plantation'}
                  </Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {cultureData.datePlantation}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>
                    {t('culture.age') || 'Âge'}
                  </Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {cultureData.age} {t('culture.days') || 'jours'}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>
                    {t('culture.stage') || 'Stade'}
                  </Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {cultureData.stade}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>
                    {t('culture.health') || 'Santé'}
                  </Text>
                  <View style={styles.santeContainer}>
                    <View style={styles.santeBar}>
                      <View style={[styles.santeFill, { width: cultureData.sante }]} />
                    </View>
                    <Text style={styles.santeText}>{cultureData.sante}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.recolteCard}>
                <Text style={styles.recolteIcon}>📅</Text>
                <View>
                  <Text style={[styles.recolteLabel, { color: colors.textTertiary }]}>
                    {t('culture.nextHarvest') || 'Prochaine récolte prévue'}
                  </Text>
                  <Text style={[styles.recolteDate, { color: colors.primary }]}>
                    {cultureData.prochaineRecolte}
                  </Text>
                </View>
              </View>

              {/* Conseils */}
              {cultureData.conseils && cultureData.conseils.length > 0 && (
                <View style={styles.conseilsContainer}>
                  <Text style={[styles.conseilsTitle, { color: colors.text }]}>
                    💡 {t('conseil.title') || 'Conseils'}
                  </Text>
                  {cultureData.conseils.map((conseil, index) => (
                    <View key={index} style={[styles.conseilItem, { backgroundColor: isDarkMode ? '#1F2937' : '#FEF3C7' }]}>
                      <Text style={[styles.conseilText, { color: isDarkMode ? '#FCD34D' : '#92400E' }]}>
                        {conseil}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity 
                style={[styles.detailsButton, { borderTopColor: colors.border }]} 
                onPress={() => showDetails(cultureData, true)}
              >
                <Text style={[styles.detailsButtonText, { color: colors.primary }]}>
                  {t('culture.details') || 'Voir les détails complets'} →
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        ) : (
          <View style={styles.content}>
            {historique.length > 0 ? (
              historique.map((item) => (
                <View key={item.id} style={[styles.historiqueCard, { backgroundColor: colors.card }]}>
                  <View style={styles.historiqueHeader}>
                    <Text style={styles.historiqueIcon}>🌽</Text>
                    <View style={styles.historiqueInfo}>
                      <Text style={[styles.historiqueVariete, { color: colors.text }]}>
                        {item.variete}
                      </Text>
                      <Text style={[styles.historiqueParcelle, { color: colors.textSecondary }]}>
                        {item.parcelle}
                      </Text>
                    </View>
                    <View style={styles.historiqueActions}>
                      <View style={[
                        styles.statutBadge,
                        item.statut === 'Récoltée' ? styles.statutSuccess :
                        item.statut === 'Planifiée' ? styles.statutWarning :
                        styles.statutInfo
                      ]}>
                        <Text style={styles.statutText}>{item.statut}</Text>
                      </View>
                      <TouchableOpacity 
                        onPress={() => handleDeleteHistoryCulture(item.id, item.variete)}
                        style={styles.deleteSmallButton}
                      >
                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.historiqueDates}>
                    <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                      📅 {item.dateDebut} - {item.dateFin}
                    </Text>
                  </View>

                  <View style={styles.historiqueRendement}>
                    <Text style={[styles.rendementLabel, { color: colors.textSecondary }]}>
                      {t('culture.yield') || 'Rendement'}
                    </Text>
                    <Text style={[styles.rendementValue, { color: colors.primary }]}>
                      {item.rendement}
                    </Text>
                  </View>

                  {item.notes && (
                    <Text style={[styles.historiqueNotes, { color: colors.textSecondary }]}>
                      📝 {item.notes}
                    </Text>
                  )}

                  <TouchableOpacity 
                    style={[styles.revoirButton, { borderTopColor: colors.border }]} 
                    onPress={() => showDetails(item, false)}
                  >
                    <Text style={[styles.revoirButtonText, { color: colors.primary }]}>
                      {t('culture.viewReport') || 'Voir le rapport'} →
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            ) : (
              <View style={styles.emptyHistoryContainer}>
                <Ionicons name="time-outline" size={50} color={colors.textTertiary} />
                <Text style={[styles.emptyHistoryText, { color: colors.textSecondary }]}>
                  {t('culture.noHistory') || 'Aucun historique de culture'}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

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
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#166534',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
  },
  tabTextActive: {
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 30,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyHistoryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyHistoryText: {
    fontSize: 16,
    marginTop: 12,
  },
  cultureCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cultureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cultureHeaderInfo: {
    flex: 1,
  },
  cultureIcon: {
    fontSize: 40,
    marginRight: 16,
  },
  cultureVariete: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  cultureParcelle: {
    fontSize: 14,
    marginTop: 4,
  },
  deleteIconButton: {
    padding: 4,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  infoItem: {
    width: '50%',
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  santeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  santeBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginRight: 8,
    overflow: 'hidden',
  },
  santeFill: {
    height: 6,
    backgroundColor: '#4CAF50',
    borderRadius: 3,
  },
  santeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  recolteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  recolteIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  recolteLabel: {
    fontSize: 12,
  },
  recolteDate: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  conseilsContainer: {
    marginBottom: 16,
  },
  conseilsTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  conseilItem: {
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  conseilText: {
    fontSize: 13,
    lineHeight: 18,
  },
  detailsButton: {
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  historiqueCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  historiqueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  historiqueIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  historiqueInfo: {
    flex: 1,
  },
  historiqueVariete: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  historiqueParcelle: {
    fontSize: 13,
    marginTop: 2,
  },
  historiqueActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statutBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statutSuccess: {
    backgroundColor: '#D1FAE5',
  },
  statutWarning: {
    backgroundColor: '#FEF3C7',
  },
  statutInfo: {
    backgroundColor: '#DBEAFE',
  },
  statutText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065F46',
  },
  deleteSmallButton: {
    padding: 4,
  },
  historiqueDates: {
    marginBottom: 8,
  },
  dateText: {
    fontSize: 13,
  },
  historiqueRendement: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 8,
  },
  rendementLabel: {
    fontSize: 13,
  },
  rendementValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  historiqueNotes: {
    fontSize: 13,
    marginBottom: 8,
  },
  revoirButton: {
    alignItems: 'flex-end',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  revoirButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
});