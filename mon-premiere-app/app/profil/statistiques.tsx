import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Statistiques() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState([
    { label: 'Parcelles', value: '0', icon: 'map', color: '#15803D' },
    { label: 'Cultures', value: '0', icon: 'leaf', color: '#F59E0B' },
    { label: 'Activités', value: '0', icon: 'calendar', color: '#3B82F6' },
    { label: 'Récoltes', value: '0t', icon: 'stats-chart', color: '#8B5CF6' },
  ]);
  const [performance, setPerformance] = useState({
    successRate: 92,
    productivity: 78,
  });

  const API_URL = 'http://172.20.10.5:3000';

  useEffect(() => {
    loadStats();
  }, []);

  // ============================================
  // CHARGER LES STATISTIQUES
  // ============================================
  const loadStats = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          // Récupérer les statistiques depuis le backend
          const response = await axios.get(`${API_URL}/api/stats`, {
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (response.data.success) {
            const data = response.data.data;
            
            // Mettre à jour les statistiques
            setStats([
              { label: t('home.parcelles'), value: data.parcelles || '0', icon: 'map', color: '#15803D' },
              { label: t('home.cultures'), value: data.cultures || '0', icon: 'leaf', color: '#F59E0B' },
              { label: t('home.mesActivites'), value: data.activites || '0', icon: 'calendar', color: '#3B82F6' },
              { label: t('home.parcelles'), value: data.recoltes || '0t', icon: 'stats-chart', color: '#8B5CF6' },
            ]);
            
            setPerformance({
              successRate: data.successRate || 92,
              productivity: data.productivity || 78,
            });
            
            console.log('✅ Statistiques chargées');
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les statistiques du serveur');
          // Utiliser les données par défaut
        }
      }
      
      // Si pas de données du serveur, charger depuis AsyncStorage
      const statsString = await AsyncStorage.getItem('userStats');
      if (statsString) {
        const savedStats = JSON.parse(statsString);
        setStats(savedStats.stats || stats);
        setPerformance(savedStats.performance || performance);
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
    await loadStats();
    setRefreshing(false);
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
          {t('statistiques.title')}
        </Text>
        <TouchableOpacity onPress={onRefresh}>
          <Ionicons name="refresh-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* STATISTIQUES GRILLE */}
        <View style={styles.statsGrid}>
          {stats.map((stat, index) => (
            <View key={index} style={[styles.statCard, { backgroundColor: colors.card }]}>
              <View style={[styles.statIcon, { backgroundColor: stat.color + '20' }]}>
                <Ionicons name={stat.icon as any} size={28} color={stat.color} />
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {stat.value}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {stat.label}
              </Text>
            </View>
          ))}
        </View>

        {/* GRAPHIQUE ACTIVITÉS RÉCENTES */}
        <View style={[styles.chartContainer, { backgroundColor: colors.card }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            {t('statistiques.chartTitle')}
          </Text>
          <View style={[styles.chartPlaceholder, { backgroundColor: isDarkMode ? '#1F2937' : '#F9FAFB' }]}>
            <Ionicons name="stats-chart" size={60} color={isDarkMode ? '#4B5563' : '#D1D5DB'} />
            <Text style={[styles.chartPlaceholderText, { color: colors.textTertiary }]}>
              {t('statistiques.noData')}
            </Text>
          </View>
        </View>

        {/* PERFORMANCE */}
        <View style={[styles.performanceContainer, { backgroundColor: colors.card }]}>
          <Text style={[styles.performanceTitle, { color: colors.text }]}>
            {t('statistiques.period')}
          </Text>
          
          {/* Taux de réussite */}
          <View style={styles.performanceItem}>
            <View style={styles.performanceHeader}>
              <Text style={[styles.performanceLabel, { color: colors.textSecondary }]}>
                {t('statistiques.totalActivites')}
              </Text>
              <Text style={[styles.performanceValue, { color: colors.text }]}>
                {performance.successRate}%
              </Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: isDarkMode ? '#374151' : '#F3F4F6' }]}>
              <View style={[styles.progressFill, { width: `${performance.successRate}%` }]} />
            </View>
          </View>

          {/* Productivité */}
          <View style={styles.performanceItem}>
            <View style={styles.performanceHeader}>
              <Text style={[styles.performanceLabel, { color: colors.textSecondary }]}>
                {t('statistiques.totalCultures')}
              </Text>
              <Text style={[styles.performanceValue, { color: colors.text }]}>
                {performance.productivity}%
              </Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: isDarkMode ? '#374151' : '#F3F4F6' }]}>
              <View style={[styles.progressFill, { width: `${performance.productivity}%` }]} />
            </View>
          </View>
        </View>

        {/* Version */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: colors.textTertiary }]}>
            {t('home.version')} 2.0.1
          </Text>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
    padding: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '48%',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  chartContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  chartPlaceholder: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  chartPlaceholderText: {
    marginTop: 8,
  },
  performanceContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  performanceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  performanceItem: {
    marginBottom: 16,
  },
  performanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  performanceLabel: {
    fontSize: 14,
  },
  performanceValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#15803D',
    borderRadius: 4,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  versionText: {
    fontSize: 12,
  },
});