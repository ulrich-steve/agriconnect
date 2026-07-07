// app/(tabs)/home.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const { width } = Dimensions.get('window');

// ============================================
// CONFIGURATION MÉTÉO
// ============================================
// Coordonnées des principales villes du Cameroun
const CAMEROON_CITIES = {
  yaounde: { lat: 3.8480, lon: 11.5021, name: 'Yaoundé' },
  douala: { lat: 4.0511, lon: 9.7679, name: 'Douala' },
  garoua: { lat: 9.3017, lon: 13.4058, name: 'Garoua' },
  bamenda: { lat: 5.9522, lon: 10.1582, name: 'Bamenda' },
  bafoussam: { lat: 5.4808, lon: 10.4171, name: 'Bafoussam' },
  maroua: { lat: 10.5902, lon: 14.3177, name: 'Maroua' },
  nkongsamba: { lat: 4.9594, lon: 9.9362, name: 'Nkongsamba' },
  kribi: { lat: 2.9425, lon: 9.9169, name: 'Kribi' },
};

// Clé API OpenWeatherMap
const WEATHER_API_KEY = 'f72b13ab6986b1aa32d4cb99bb50a6a0';
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Ville par défaut
const DEFAULT_CITY = CAMEROON_CITIES.yaounde;

export default function Home() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [userName, setUserName] = useState('Utilisateur');
  const [userEmail, setUserEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [weather, setWeather] = useState({
    temperature: '--°C',
    humidity: '--%',
    condition: 'Chargement...',
    icon: '🌡️',
    city: 'Cameroun',
  });
  const [stats, setStats] = useState([
    { valeur: '0', label: t('home.parcelles'), icone: '🌾' },
    { valeur: '0', label: t('home.activites'), icone: '📋' },
    { valeur: '0', label: t('home.cultures'), icone: '🌽' },
  ]);

  const API_URL = 'http://172.20.10.5:3000';

  const quickActions = [
    { name: t('home.mesParcelles'), route: '/parcelles', icon: '🌾' },
    { name: t('home.mesActivites'), route: '/activites', icon: '📋' },
    { name: t('home.conseilsIA'), route: '/conseil', icon: '🤖' },
    { name: t('home.analyseSol'), route: '/explore', icon: '🔬' },
  ];

  const menuItems = [
    { name: t('home.ressources'), icon: 'grid-outline', route: '/parcelles' },
    { name: t('home.cultures'), icon: 'leaf-outline', route: '/culture' },
    { name: t('home.systeme'), icon: 'settings-outline', route: '/conseil' },
    { name: t('home.tele'), icon: 'call-outline', route: '/profil' },
  ];

  useEffect(() => {
    checkSessionAndGetUser();
    loadStats();
    fetchWeather();
  }, []);

  // ============================================
  // RÉCUPÉRER LA MÉTÉO DU CAMEROUN
  // ============================================
  const fetchWeather = async (city = DEFAULT_CITY) => {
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
        timeout: 10000,
      });

      if (response.data) {
        const data = response.data;
        const temp = Math.round(data.main.temp);
        const humidity = data.main.humidity;
        const condition = data.weather[0].description;
        const iconCode = data.weather[0].icon;
        
        // Correspondance des icônes météo
        const weatherIcons = {
          '01d': '☀️',
          '01n': '🌙',
          '02d': '⛅',
          '02n': '☁️',
          '03d': '☁️',
          '03n': '☁️',
          '04d': '☁️',
          '04n': '☁️',
          '09d': '🌧️',
          '09n': '🌧️',
          '10d': '🌦️',
          '10n': '🌧️',
          '11d': '⛈️',
          '11n': '⛈️',
          '13d': '❄️',
          '13n': '❄️',
          '50d': '🌫️',
          '50n': '🌫️',
        };

        setWeather({
          temperature: `${temp}°C`,
          humidity: `${humidity}%`,
          condition: condition || 'Ensoleillé',
          icon: weatherIcons[iconCode] || '🌡️',
          city: data.name || city.name,
        });
        
        console.log('✅ Météo chargée:', `${temp}°C - ${condition}`);
      }
    } catch (error) {
      console.error('❌ Erreur météo:', error);
      // Utiliser des données par défaut en cas d'erreur
      setWeather({
        temperature: '28°C',
        humidity: '88%',
        condition: 'Ensoleillé',
        icon: '☀️',
        city: 'Cameroun',
      });
    }
  };

  // ============================================
  // VÉRIFIER LA SESSION ET CHARGER L'UTILISATEUR
  // ============================================
  const checkSessionAndGetUser = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      const userDataString = await AsyncStorage.getItem('userData');
      
      console.log('🔍 Vérification session - Token:', idToken ? '✅ Existe' : '❌ Manquant');
      console.log('🔍 Vérification session - Data:', userDataString ? '✅ Existe' : '❌ Manquant');
      
      if (!idToken || !userDataString) {
        console.log('⚠️ Session manquante, redirection vers login');
        Alert.alert('Session expirée', 'Veuillez vous reconnecter.');
        router.replace('/login');
        return;
      }

      const userData = JSON.parse(userDataString);
      setUserName(userData.name || 'Utilisateur');
      setUserEmail(userData.email || '');

      try {
        const response = await axios.get(`${API_URL}/api/users/profile`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        
        if (response.data.success) {
          console.log('✅ Session valide');
          const updatedData = response.data.user;
          setUserName(updatedData.name || 'Utilisateur');
          setUserEmail(updatedData.email || '');
          await AsyncStorage.setItem('userData', JSON.stringify(updatedData));
        }
      } catch (error: any) {
        console.error('❌ Token invalide:', error.response?.status);
        if (error.response?.status === 401) {
          await AsyncStorage.removeItem('idToken');
          await AsyncStorage.removeItem('userData');
          Alert.alert('Session expirée', 'Veuillez vous reconnecter.');
          router.replace('/login');
        } else {
          console.log('⚠️ Erreur réseau, utilisation des données en cache');
        }
      }
    } catch (error) {
      console.error('❌ Erreur vérification session:', error);
      try {
        const userDataString = await AsyncStorage.getItem('userData');
        if (userDataString) {
          const userData = JSON.parse(userDataString);
          setUserName(userData.name || 'Utilisateur');
          setUserEmail(userData.email || '');
        }
      } catch (e) {
        console.error('❌ Erreur lecture cache:', e);
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // CHARGER LES STATISTIQUES
  // ============================================
  const loadStats = async () => {
    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/stats`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (response.data.success) {
            const data = response.data.data;
            setStats([
              { valeur: String(data.parcelles || 0), label: t('home.parcelles'), icone: '🌾' },
              { valeur: String(data.activites || 0), label: t('home.activites'), icone: '📋' },
              { valeur: String(data.cultures || 0), label: t('home.cultures'), icone: '🌽' },
            ]);
            console.log('✅ Statistiques chargées');
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les statistiques');
        }
      }
    } catch (error) {
      console.error('❌ Erreur chargement stats:', error);
    }
  };

  // ============================================
  // RAFRAÎCHIR
  // ============================================
  const onRefresh = async () => {
    setRefreshing(true);
    await checkSessionAndGetUser();
    await loadStats();
    await fetchWeather();
    setRefreshing(false);
  };

  // ============================================
  // CHANGER DE VILLE
  // ============================================
  const changeCity = () => {
    const cities = Object.values(CAMEROON_CITIES);
    const cityNames = cities.map(c => c.name);
    
    Alert.alert(
      '📍 Choisir une ville',
      'Sélectionnez une ville du Cameroun',
      cityNames.map((name, index) => ({
        text: name,
        onPress: () => {
          const city = cities[index];
          fetchWeather(city);
          Alert.alert('🌤️', `Météo de ${city.name} chargée`);
        },
      })).concat([{ text: 'Annuler', style: 'cancel' }])
    );
  };

  // ============================================
  // DÉCONNEXION
  // ============================================
  const handleLogout = async () => {
    Alert.alert(
      t('profil.logout'),
      t('profil.logoutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('profil.logout'),
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('idToken');
              await AsyncStorage.removeItem('userData');
              console.log('✅ Déconnexion réussie');
              router.replace('/login');
            } catch (error) {
              console.error('❌ Erreur déconnexion:', error);
              Alert.alert('Erreur', 'Erreur lors de la déconnexion');
            }
          },
          style: 'destructive',
        },
      ],
      { cancelable: false }
    );
  };

  // ============================================
  // NOTIFICATIONS
  // ============================================
  const handleNotifications = () => {
    Alert.alert(
      t('notifications.title'),
      t('notifications.empty') || 'Aucune notification',
      [{ text: t('common.ok') }]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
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
      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* HEADER */}
        <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>
                {t('home.greeting')}, {userName}! 🌞
              </Text>
              <Text style={styles.subGreeting}>
                {userEmail || t('home.subGreeting')}
              </Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.notificationIcon}
                onPress={handleNotifications}
              >
                <Ionicons name="notifications-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.logoutIcon}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* STATISTIQUES */}
          <View style={styles.statsContainer}>
            {stats.map((stat, index) => (
              <View key={index} style={styles.statCard}>
                <Text style={styles.statIcon}>{stat.icone}</Text>
                <Text style={styles.statValue}>{stat.valeur}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        {/* CONTENU */}
        <View style={[styles.content, { backgroundColor: colors.background }]}>
          {/* Carte Météo - AVEC DONNÉES RÉELLES */}
          <TouchableOpacity 
            style={[styles.weatherCard, { backgroundColor: colors.card }]}
            onPress={changeCity}
            activeOpacity={0.8}
          >
            <View style={styles.weatherHeader}>
              <View style={styles.weatherLeft}>
                <Text style={styles.weatherIcon}>{weather.icon}</Text>
                <View>
                  <Text style={[styles.weatherTitle, { color: colors.textSecondary }]}>
                    {t('home.weather')} • {weather.city}
                  </Text>
                  <Text style={[styles.weatherCondition, { color: colors.textSecondary }]}>
                    {weather.condition}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={changeCity} style={styles.weatherCityButton}>
                <Ionicons name="location-outline" size={16} color={colors.primary} />
                <Text style={[styles.weatherCityText, { color: colors.primary }]}>
                  {t('explore.seeMore') || 'Changer'}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.weatherTemp, { color: colors.primary }]}>
              {weather.temperature}
            </Text>
            <Text style={[styles.weatherDetail, { color: colors.textSecondary }]}>
              💧 {t('home.humidity')}: {weather.humidity}
            </Text>
          </TouchableOpacity>

          {/* Actions Rapides */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('home.newResources')}
            </Text>
            <View style={styles.quickActionsGrid}>
              {quickActions.map((action, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.quickActionCard, { backgroundColor: colors.card }]}
                  onPress={() => router.push(action.route as any)}
                >
                  <Text style={styles.quickActionIcon}>{action.icon}</Text>
                  <Text style={[styles.quickActionName, { color: colors.textSecondary }]}>
                    {action.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Menu Espace */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t('home.mySpace')}
            </Text>
            <View style={styles.menuGrid}>
              {menuItems.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.menuCard, { backgroundColor: colors.card }]} 
                  onPress={() => {
                    console.log(`🔗 Navigation vers: ${item.route}`);
                    router.push(item.route as any);
                  }}
                >
                  <Ionicons name={item.icon as any} size={32} color={colors.primary} />
                  <Text style={[styles.menuName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Version */}
          <View style={styles.versionContainer}>
            <Text style={[styles.versionText, { color: colors.textSecondary }]}>
              {t('home.version')} 2.0.1
            </Text>
            <Text style={[styles.versionSubtext, { color: colors.textTertiary }]}>
              {t('home.copyright')}
            </Text>
          </View>
        </View>
      </ScrollView>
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
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subGreeting: {
    fontSize: 13,
    color: '#D1D5DB',
    marginTop: 4,
  },
  notificationIcon: {
    padding: 8,
    marginRight: 8,
  },
  logoutIcon: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 16,
    padding: 15,
    alignItems: 'center',
    width: '30%',
  },
  statIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#D1D5DB',
    marginTop: 4,
  },
  content: {
    padding: 20,
  },
  weatherCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  weatherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  weatherLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  weatherIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  weatherTitle: {
    fontSize: 14,
  },
  weatherCondition: {
    fontSize: 12,
    marginTop: 2,
  },
  weatherCityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 4,
  },
  weatherCityText: {
    fontSize: 12,
    fontWeight: '500',
  },
  weatherTemp: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  weatherDetail: {
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '23%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quickActionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  quickActionName: {
    fontSize: 12,
    textAlign: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  menuCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '48%',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  menuName: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 20,
  },
  versionText: {
    fontSize: 14,
  },
  versionSubtext: {
    fontSize: 12,
    marginTop: 4,
  },
});