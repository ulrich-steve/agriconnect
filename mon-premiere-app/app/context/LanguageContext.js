import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Importer les traductions
import fr from '../locales/fr.json';
import en from '../locales/en.json';
import es from '../locales/es.json';

// Initialiser i18n
i18n
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
      es: { translation: es },
    },
    lng: 'fr',
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false,
    },
  });

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState('fr');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLanguagePreference();
  }, []);

  const loadLanguagePreference = async () => {
    try {
      // Charger depuis les préférences
      const prefsString = await AsyncStorage.getItem('userPreferences');
      if (prefsString) {
        const prefs = JSON.parse(prefsString);
        if (prefs.language) {
          const lang = prefs.language.toLowerCase();
          if (['fr', 'en', 'es'].includes(lang)) {
            setCurrentLanguage(lang);
            i18n.changeLanguage(lang);
            console.log(`🌍 Langue chargée: ${lang}`);
          }
        }
      }
    } catch (error) {
      console.error('Erreur chargement langue:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const changeLanguage = async (lang) => {
    try {
      await i18n.changeLanguage(lang);
      setCurrentLanguage(lang);
      
      // Sauvegarder dans les préférences
      const prefsString = await AsyncStorage.getItem('userPreferences');
      let prefs = prefsString ? JSON.parse(prefsString) : {};
      prefs.language = lang;
      await AsyncStorage.setItem('userPreferences', JSON.stringify(prefs));
      
      console.log(`🌍 Langue changée: ${lang}`);
    } catch (error) {
      console.error('Erreur changement langue:', error);
    }
  };

  const getLanguageName = (code) => {
    const names = {
      fr: 'Français',
      en: 'English',
      es: 'Español',
    };
    return names[code] || 'Français';
  };

  const contextValue = {
    currentLanguage,
    changeLanguage,
    getLanguageName,
    isLoading,
    i18n,
    t: i18n.t,
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage doit être utilisé dans un LanguageProvider');
  }
  return context;
};

export default LanguageContext;