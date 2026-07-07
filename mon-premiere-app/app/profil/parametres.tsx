import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Parametres() {
  const router = useRouter();
  const { colors, isDarkMode, toggleTheme } = useTheme();
  const { currentLanguage, changeLanguage, getLanguageName, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [sound, setSound] = useState(true);

  // Charger les préférences sauvegardées
  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setLoading(true);
      const prefs = await AsyncStorage.getItem('userPreferences');
      if (prefs) {
        const parsed = JSON.parse(prefs);
        setNotifications(parsed.notifications !== undefined ? parsed.notifications : true);
        setSound(parsed.sound !== undefined ? parsed.sound : true);
      }
    } catch (error) {
      console.error('❌ Erreur chargement préférences:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async (key, value) => {
    try {
      const prefsString = await AsyncStorage.getItem('userPreferences');
      let prefs = prefsString ? JSON.parse(prefsString) : {};
      prefs[key] = value;
      await AsyncStorage.setItem('userPreferences', JSON.stringify(prefs));
      console.log(`✅ Préférence ${key} sauvegardée:`, value);
    } catch (error) {
      console.error('❌ Erreur sauvegarde préférence:', error);
    }
  };

  const handleToggleNotifications = (value) => {
    setNotifications(value);
    savePreferences('notifications', value);
  };

  const handleToggleSound = (value) => {
    setSound(value);
    savePreferences('sound', value);
  };

  const handleToggleDarkMode = () => {
    toggleTheme();
    savePreferences('darkMode', !isDarkMode);
  };

  const handleChangeLanguage = () => {
    const languageNames = {
      fr: 'Français',
      en: 'English',
      es: 'Español',
    };

    Alert.alert(
      t('profil.language'),
      'Sélectionnez votre langue préférée',
      [
        {
          text: 'Français',
          onPress: () => {
            changeLanguage('fr');
            Alert.alert('✅', 'Langue changée en Français');
          },
        },
        {
          text: 'English',
          onPress: () => {
            changeLanguage('en');
            Alert.alert('✅', 'Language changed to English');
          },
        },
        {
          text: 'Español',
          onPress: () => {
            changeLanguage('es');
            Alert.alert('✅', 'Idioma cambiado a Español');
          },
        },
        { text: t('common.cancel'), style: 'cancel' },
      ]
    );
  };

  const handleResetSettings = () => {
    Alert.alert(
      t('profil.reset'),
      t('profil.resetConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('profil.reset'),
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('userPreferences');
              setNotifications(true);
              setSound(true);
              if (isDarkMode) {
                toggleTheme();
              }
              // Remettre la langue par défaut
              changeLanguage('fr');
              Alert.alert('✅', t('profil.resetSuccess'));
            } catch (error) {
              console.error('❌ Erreur réinitialisation:', error);
              Alert.alert(t('common.error'), 'Impossible de réinitialiser les paramètres');
            }
          },
        },
      ]
    );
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
      <View style={[styles.header, { 
        backgroundColor: colors.card, 
        borderBottomColor: colors.border 
      }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('profil.settings')}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* SECTION 1: Préférences générales */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('profil.preferences')}
          </Text>
          
          {/* Notifications */}
          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLeft}>
              <Ionicons name="notifications-outline" size={22} color={colors.textSecondary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {t('profil.notifications')}
              </Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: '#D1D5DB', true: colors.primary }}
              thumbColor={notifications ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          {/* Mode sombre */}
          <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLeft}>
              <Ionicons 
                name={isDarkMode ? 'moon' : 'moon-outline'} 
                size={22} 
                color={colors.textSecondary} 
              />
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {isDarkMode ? `🌙 ${t('profil.darkMode')}` : t('profil.darkMode')}
              </Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={handleToggleDarkMode}
              trackColor={{ false: '#D1D5DB', true: colors.primary }}
              thumbColor={isDarkMode ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          {/* Sons */}
          <View style={[styles.settingItem, styles.settingItemLast, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLeft}>
              <Ionicons name="volume-high-outline" size={22} color={colors.textSecondary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {t('profil.sound')}
              </Text>
            </View>
            <Switch
              value={sound}
              onValueChange={handleToggleSound}
              trackColor={{ false: '#D1D5DB', true: colors.primary }}
              thumbColor={sound ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>
        </View>

        {/* SECTION 2: Paramètres de l'application */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('profil.settings')}
          </Text>
          
          {/* Langue */}
          <TouchableOpacity 
            style={[styles.settingItem, styles.settingItemLast, { borderBottomColor: colors.border }]}
            onPress={handleChangeLanguage}
          >
            <View style={styles.settingLeft}>
              <Ionicons name="language-outline" size={22} color={colors.textSecondary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {t('profil.language')}
              </Text>
            </View>
            <View style={styles.settingRight}>
              <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
                {getLanguageName(currentLanguage)}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bouton Réinitialiser */}
        <TouchableOpacity 
          style={[styles.resetButton, { backgroundColor: colors.card }]}
          onPress={handleResetSettings}
        >
          <Text style={styles.resetButtonText}>🔄 {t('profil.reset')}</Text>
        </TouchableOpacity>

        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: colors.textTertiary }]}>
            {t('profil.version')} 2.0.1
          </Text>
          <Text style={[styles.versionText, { color: colors.textTertiary }]}>
            © 2026 AgriApp
          </Text>
        </View>
      </View>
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
  section: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  settingItemLast: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 15,
    marginLeft: 12,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingValue: {
    fontSize: 14,
    marginRight: 8,
  },
  resetButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  resetButtonText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '500',
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  versionText: {
    fontSize: 12,
  },
});