// app/explore.tsx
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

export default function Explore() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [soilData, setSoilData] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [weatherData, setWeatherData] = useState({
    temperature: '--°C',
    humidity: '--%',
    condition: 'Chargement...',
    icon: '🌡️',
    city: 'Cameroun',
    wind: '-- km/h',
    rain: '--%',
  });

  const API_URL = 'http://172.20.10.5:3000';

  // ============================================
  // CONFIGURATION MÉTÉO - VOTRE CLÉ API
  // ============================================
  const WEATHER_API_KEY = 'f72b13ab6986b1aa32d4cb99bb50a6a0';
  const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather';

  const CAMEROON_CITIES = [
    { lat: 3.8480, lon: 11.5021, name: 'Yaoundé' },
    { lat: 4.0511, lon: 9.7679, name: 'Douala' },
    { lat: 9.3017, lon: 13.4058, name: 'Garoua' },
    { lat: 5.9522, lon: 10.1582, name: 'Bamenda' },
    { lat: 5.4808, lon: 10.4171, name: 'Bafoussam' },
    { lat: 10.5902, lon: 14.3177, name: 'Maroua' },
    { lat: 4.9594, lon: 9.9362, name: 'Nkongsamba' },
    { lat: 2.9425, lon: 9.9169, name: 'Kribi' },
  ];

  // ============================================
  // LIENS RÉELS POUR CHAQUE SECTION
  // ============================================
  const LINKS = {
    soil: 'https://patnuc.cm/',
    weather: 'https://meteocameroun.com/',
    training: 'https://padesce.cm/',
    community: 'https://leconomie.info/',
    fao: 'https://www.fao.org/cameroon/fr/',
    cirad: 'https://www.cirad.fr/',
    university: 'https://unv-ebolowa.cm/',
    reseauFar: 'http://reseau-far.com/pays/cameroun/',
  };

  const gridItems = [
    {
      id: 'soil',
      icon: 'flask',
      title: t('explore.soilAnalysis'),
      description: t('explore.soilAnalysisDesc'),
      color: '#D1FAE5',
      iconColor: '#15803D',
      route: '/explore/soil',
      link: LINKS.soil,
      linkLabel: 'PATNUC - Cartographie des sols'
    },
    {
      id: 'weather',
      icon: 'cloud',
      title: t('explore.weather'),
      description: t('explore.weatherDesc'),
      color: '#FEF3C7',
      iconColor: '#D97706',
      route: '/explore/weather',
      link: LINKS.weather,
      linkLabel: 'Météo Cameroun'
    },
    {
      id: 'training',
      icon: 'school',
      title: t('explore.training'),
      description: t('explore.trainingDesc'),
      color: '#DBEAFE',
      iconColor: '#2563EB',
      route: '/explore/training',
      link: LINKS.training,
      linkLabel: 'PADESCE - Formation'
    },
    {
      id: 'community',
      icon: 'people',
      title: t('explore.community'),
      description: t('explore.communityDesc'),
      color: '#FCE7F3',
      iconColor: '#DB2777',
      route: '/explore/community',
      link: LINKS.community,
      linkLabel: 'L\'Économie - Actualités'
    },
  ];

  const communityResources = [
    {
      id: 'fao',
      title: 'FAO Cameroun',
      description: 'Projets et actions pour renforcer la résilience des communautés rurales',
      icon: 'leaf',
      link: LINKS.fao
    },
    {
      id: 'cirad',
      title: 'Cirad - Recherche',
      description: 'Recherche sur l\'impact des systèmes agroforestiers sur la fertilité des sols',
      icon: 'flask',
      link: LINKS.cirad
    },
    {
      id: 'university',
      title: 'Université d\'Ebolowa',
      description: 'Formations en économie rurale et sociologie agricole',
      icon: 'school',
      link: LINKS.university
    },
    {
      id: 'reseauFar',
      title: 'Réseau-FAR',
      description: 'État des lieux de la formation agricole et rurale au Cameroun',
      icon: 'people',
      link: LINKS.reseauFar
    },
  ];

  useEffect(() => {
    loadData();
    fetchWeather();
  }, []);

  // ============================================
  // RÉCUPÉRER LA MÉTÉO
  // ============================================
  const fetchWeather = async (city = CAMEROON_CITIES[0]) => {
    try {
      console.log('🌤️ Récupération de la météo pour:', city.name);
      
      const response = await axios.get(WEATHER_API_URL, {
        params: {
          lat: city.lat,
          lon: city.lon,
          appid: WEATHER_API_KEY,
          units: 'metric',
          lang: 'fr',
        },
        timeout: 15000,
      });

      if (response.data) {
        const data = response.data;
        const temp = Math.round(data.main.temp);
        const humidity = data.main.humidity;
        const condition = data.weather[0].description;
        const iconCode = data.weather[0].icon;
        const windSpeed = data.wind?.speed || 0;
        
        const weatherIcons = {
          '01d': '☀️', '01n': '🌙', '02d': '⛅', '02n': '☁️',
          '03d': '☁️', '03n': '☁️', '04d': '☁️', '04n': '☁️',
          '09d': '🌧️', '09n': '🌧️', '10d': '🌦️', '10n': '🌧️',
          '11d': '⛈️', '11n': '⛈️', '13d': '❄️', '13n': '❄️',
          '50d': '🌫️', '50n': '🌫️',
        };

        setWeatherData({
          temperature: `${temp}°C`,
          humidity: `${humidity}%`,
          condition: condition || 'Ensoleillé',
          icon: weatherIcons[iconCode] || '🌡️',
          city: data.name || city.name,
          wind: `${Math.round(windSpeed * 3.6)} km/h`,
          rain: data.rain ? `${data.rain['1h'] || data.rain['3h'] || 0} mm` : '0 mm',
        });
        
        console.log('✅ Météo chargée avec succès:', `${temp}°C - ${condition}`);
      }
    } catch (error) {
      console.error('❌ Erreur météo:', error);
      
      // Données simulées en fallback
      const fallbackWeather = {
        'Yaoundé': { temp: 28, humidity: 88, condition: 'Ensoleillé', icon: '☀️', wind: 12, rain: 0 },
        'Douala': { temp: 30, humidity: 85, condition: 'Nuageux', icon: '⛅', wind: 15, rain: 2 },
        'Garoua': { temp: 35, humidity: 60, condition: 'Ensoleillé', icon: '☀️', wind: 10, rain: 0 },
        'Bamenda': { temp: 22, humidity: 75, condition: 'Pluvieux', icon: '🌧️', wind: 8, rain: 5 },
        'Bafoussam': { temp: 23, humidity: 80, condition: 'Nuageux', icon: '☁️', wind: 6, rain: 3 },
        'Maroua': { temp: 36, humidity: 55, condition: 'Ensoleillé', icon: '☀️', wind: 14, rain: 0 },
        'Nkongsamba': { temp: 25, humidity: 82, condition: 'Pluvieux', icon: '🌧️', wind: 7, rain: 4 },
        'Kribi': { temp: 27, humidity: 90, condition: 'Ensoleillé', icon: '☀️', wind: 9, rain: 1 },
      };

      const fallback = fallbackWeather[city.name] || fallbackWeather['Yaoundé'];

      setWeatherData({
        temperature: `${fallback.temp}°C`,
        humidity: `${fallback.humidity}%`,
        condition: fallback.condition,
        icon: fallback.icon,
        city: city.name,
        wind: `${fallback.wind} km/h`,
        rain: `${fallback.rain} mm`,
      });
      
      console.log('🌤️ Données simulées utilisées pour:', city.name);
    }
  };

  // ============================================
  // CHANGER DE VILLE POUR LA MÉTÉO
  // ============================================
  const changeWeatherCity = () => {
    const cityNames = CAMEROON_CITIES.map(c => c.name);
    
    Alert.alert(
      '📍 Choisir une ville',
      'Sélectionnez une ville du Cameroun',
      cityNames.map((name, index) => ({
        text: name,
        onPress: () => {
          const city = CAMEROON_CITIES[index];
          fetchWeather(city);
          Alert.alert('🌤️', `Météo de ${city.name} chargée`);
        },
      })).concat([{ text: 'Annuler', style: 'cancel' }])
    );
  };

  // ============================================
  // CHARGER LES DONNÉES
  // ============================================
  const loadData = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const soilResponse = await axios.get(`${API_URL}/api/users/soil-data`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (soilResponse.data.success) {
            setSoilData(soilResponse.data.data);
            console.log('✅ Données du sol chargées');
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les données du sol');
          setSoilData({
            ph: 6.5,
            nitrogen: 'Moyen',
            phosphorus: 'Élevé',
            potassium: 'Moyen',
            organicMatter: '3.5%',
            moisture: '65%',
          });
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
    await loadData();
    await fetchWeather(CAMEROON_CITIES.find(c => c.name === weatherData.city) || CAMEROON_CITIES[0]);
    setRefreshing(false);
  };

  // ============================================
  // OUVRIR UN LIEN
  // ============================================
  const openLink = (url) => {
    Linking.openURL(url).catch(() => {
      Alert.alert(
        'Erreur',
        'Impossible d\'ouvrir le lien. Veuillez réessayer.'
      );
    });
  };

  // ============================================
  // ANALYSE DU SOL
  // ============================================
  const handleSoilAnalysis = () => {
    Alert.alert(
      t('explore.soilAnalysis'),
      `${t('explore.ph')}: ${soilData?.ph || '6.5'}\n` +
      `${t('explore.nitrogen')}: ${soilData?.nitrogen || 'Moyen'}\n` +
      `${t('explore.phosphorus')}: ${soilData?.phosphorus || 'Élevé'}\n` +
      `${t('explore.potassium')}: ${soilData?.potassium || 'Moyen'}\n` +
      `${t('explore.organicMatter')}: ${soilData?.organicMatter || '3.5%'}\n` +
      `${t('explore.moisture')}: ${soilData?.moisture || '65%'}`,
      [
        { text: t('common.close') },
        {
          text: '🌍 ' + t('explore.seeMore'),
          onPress: () => openLink(LINKS.soil)
        }
      ]
    );
  };

  // ============================================
  // MÉTÉO - AVEC DONNÉES EN TEMPS RÉEL
  // ============================================
  const handleWeather = () => {
    Alert.alert(
      `🌤️ ${t('explore.weather')} - ${weatherData.city}`,
      `🌡️ ${t('explore.temperature')}: ${weatherData.temperature}\n` +
      `💧 ${t('explore.humidity')}: ${weatherData.humidity}\n` +
      `☁️ ${t('explore.condition')}: ${weatherData.condition}\n` +
      `💨 ${t('explore.wind')}: ${weatherData.wind}\n` +
      `🌧️ ${t('explore.rain')}: ${weatherData.rain}\n\n` +
      `📍 ${weatherData.icon} ${weatherData.city}, Cameroun`,
      [
        {
          text: '🌍 ' + t('explore.seeMore'),
          onPress: () => openLink(LINKS.weather)
        },
        {
          text: '📍 Changer de ville',
          onPress: changeWeatherCity
        },
        { text: t('common.close') }
      ]
    );
  };

  // ============================================
  // FORMATIONS
  // ============================================
  const handleTraining = () => {
    Alert.alert(
      t('explore.training'),
      '🎓 ' + t('explore.trainingMessage') + '\n\n' +
      '📍 PADESCE - Projet d\'Appui au Développement des Compétences\n' +
      '📍 Université d\'Ebolowa - Économie rurale\n' +
      '📍 Réseau-FAR - Formation agricole',
      [
        {
          text: '🌍 ' + t('explore.seeMore'),
          onPress: () => openLink(LINKS.training)
        },
        {
          text: '🎓 Université',
          onPress: () => openLink(LINKS.university)
        },
        { text: t('common.close') }
      ]
    );
  };

  // ============================================
  // COMMUNAUTÉ
  // ============================================
  const handleCommunity = () => {
    Alert.alert(
      t('explore.community'),
      '👥 ' + t('explore.communityMessage') + '\n\n' +
      '🌍 Ressources disponibles :\n' +
      '• FAO Cameroun - Projets ruraux\n' +
      '• Cirad - Recherche agricole\n' +
      '• L\'Économie - Actualités agrobusiness',
      [
        {
          text: '🌍 ' + t('explore.seeMore'),
          onPress: () => openLink(LINKS.community)
        },
        {
          text: '🌱 FAO',
          onPress: () => openLink(LINKS.fao)
        },
        { text: t('common.close') }
      ]
    );
  };

  // ============================================
  // GÉRER LES ACTIONS DES ÉLÉMENTS
  // ============================================
  const handleItemAction = (item) => {
    setModalVisible(false);
    switch (item.id) {
      case 'soil':
        handleSoilAnalysis();
        break;
      case 'weather':
        handleWeather();
        break;
      case 'training':
        handleTraining();
        break;
      case 'community':
        handleCommunity();
        break;
      default:
        break;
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
          {t('explore.title')}
        </Text>
        <TouchableOpacity onPress={onRefresh}>
          <Ionicons name="refresh-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* CONTENU */}
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* STATS DU SOL (Résumé) */}
        {soilData && (
          <View style={[styles.soilSummary, { backgroundColor: colors.card }]}>
            <Text style={[styles.soilSummaryTitle, { color: colors.text }]}>
              🌱 {t('explore.soilHealth')}
            </Text>
            <View style={styles.soilSummaryGrid}>
              <View style={styles.soilSummaryItem}>
                <Text style={[styles.soilSummaryLabel, { color: colors.textSecondary }]}>
                  {t('explore.ph')}
                </Text>
                <Text style={[styles.soilSummaryValue, { color: colors.text }]}>
                  {soilData.ph || '6.5'}
                </Text>
              </View>
              <View style={styles.soilSummaryItem}>
                <Text style={[styles.soilSummaryLabel, { color: colors.textSecondary }]}>
                  {t('explore.moisture')}
                </Text>
                <Text style={[styles.soilSummaryValue, { color: colors.text }]}>
                  {soilData.moisture || '65%'}
                </Text>
              </View>
              <View style={styles.soilSummaryItem}>
                <Text style={[styles.soilSummaryLabel, { color: colors.textSecondary }]}>
                  {t('explore.nitrogen')}
                </Text>
                <Text style={[styles.soilSummaryValue, { color: colors.text }]}>
                  {soilData.nitrogen || 'Moyen'}
                </Text>
              </View>
              <View style={styles.soilSummaryItem}>
                <Text style={[styles.soilSummaryLabel, { color: colors.textSecondary }]}>
                  {t('explore.organicMatter')}
                </Text>
                <Text style={[styles.soilSummaryValue, { color: colors.text }]}>
                  {soilData.organicMatter || '3.5%'}
                </Text>
              </View>
            </View>
            <TouchableOpacity 
              style={[styles.soilMoreButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
              onPress={handleSoilAnalysis}
            >
              <Text style={[styles.soilMoreText, { color: colors.primary }]}>
                {t('explore.seeDetails')} →
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* GRILLE */}
        <View style={styles.grid}>
          {gridItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.gridItem, { backgroundColor: colors.card }]}
              onPress={() => handleItemAction(item)}
            >
              <View style={[styles.gridIcon, { backgroundColor: isDarkMode ? '#1F2937' : item.color }]}>
                <Ionicons name={item.icon as any} size={32} color={item.iconColor} />
              </View>
              <Text style={[styles.gridTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text style={[styles.gridDescription, { color: colors.textSecondary }]}>
                {item.description}
              </Text>
              <TouchableOpacity 
                style={[styles.gridButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F3F4F6' }]}
                onPress={() => handleItemAction(item)}
              >
                <Text style={[styles.gridButtonText, { color: colors.primary }]}>
                  {t('common.explore')} →
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>

        {/* RESSOURCES COMMUNAUTAIRES */}
        <View style={[styles.resourcesSection, { backgroundColor: colors.card }]}>
          <Text style={[styles.resourcesTitle, { color: colors.text }]}>
            🌍 Ressources partenaires
          </Text>
          <Text style={[styles.resourcesSubtitle, { color: colors.textSecondary }]}>
            Découvrez les organisations et institutions partenaires
          </Text>
          {communityResources.map((resource) => (
            <TouchableOpacity
              key={resource.id}
              style={[styles.resourceItem, { borderBottomColor: colors.border }]}
              onPress={() => openLink(resource.link)}
            >
              <View style={styles.resourceLeft}>
                <View style={[styles.resourceIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                  <Ionicons name={resource.icon as any} size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.resourceName, { color: colors.text }]}>
                    {resource.title}
                  </Text>
                  <Text style={[styles.resourceDesc, { color: colors.textSecondary }]}>
                    {resource.description}
                  </Text>
                </View>
              </View>
              <Ionicons name="open-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          ))}
        </View>

        {/* VERSION */}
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
                {selectedItem?.title}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={[styles.modalIconContainer, { backgroundColor: isDarkMode ? '#1F2937' : selectedItem?.color }]}>
                <Ionicons 
                  name={selectedItem?.icon as any} 
                  size={40} 
                  color={selectedItem?.iconColor} 
                />
              </View>

              <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
                {selectedItem?.description}
              </Text>

              {selectedItem?.link && (
                <TouchableOpacity 
                  style={[styles.modalLinkButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
                  onPress={() => {
                    setModalVisible(false);
                    openLink(selectedItem.link);
                  }}
                >
                  <Ionicons name="globe-outline" size={20} color={colors.primary} />
                  <Text style={[styles.modalLinkText, { color: colors.primary }]}>
                    {selectedItem.linkLabel || 'Voir le site'}
                  </Text>
                </TouchableOpacity>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={() => {
                    setModalVisible(false);
                    if (selectedItem) handleItemAction(selectedItem);
                  }}
                >
                  <Text style={styles.modalButtonText}>
                    {t('common.explore')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalCancelButton, { borderColor: colors.border }]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>
                    {t('common.close')}
                  </Text>
                </TouchableOpacity>
              </View>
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
  soilSummary: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  soilSummaryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  soilSummaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  soilSummaryItem: {
    width: '48%',
    marginBottom: 8,
  },
  soilSummaryLabel: {
    fontSize: 12,
  },
  soilSummaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  soilMoreButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  soilMoreText: {
    fontSize: 14,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    borderRadius: 16,
    padding: 16,
    width: '48%',
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  gridIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  gridTitle: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  gridDescription: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
  },
  gridButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  gridButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  resourcesSection: {
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  resourcesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  resourcesSubtitle: {
    fontSize: 13,
    marginBottom: 12,
  },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  resourceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  resourceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resourceName: {
    fontSize: 14,
    fontWeight: '600',
  },
  resourceDesc: {
    fontSize: 12,
    marginTop: 1,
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
    alignItems: 'center',
    gap: 12,
  },
  modalIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  modalLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  modalLinkText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalActions: {
    width: '100%',
    marginTop: 8,
  },
  modalButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalCancelButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
});