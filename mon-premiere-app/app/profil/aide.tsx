// app/profil/aide.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Aide() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [faqs, setFaqs] = useState([]);

  // ============================================
  // INFORMATIONS DE CONTACT
  // ============================================
  const CONTACT_INFO = {
    email: 'ulrichsteve455@gmail.com',
    phone: '+237 698033875',
    whatsapp: '698033875',
  };

  // ============================================
  // LIENS RÉELS POUR LE GUIDE ET LES RESSOURCES
  // ============================================
  const RESOURCES = {
    guide: 'https://agriapp.com/guide',  // À remplacer par votre vrai site
    site: 'https://agriapp.com',
    blog: 'https://agriapp.com/blog',
    youtube: 'https://www.youtube.com/results?search_query=agriapp+tutoriel',
    support: 'https://agriapp.com/support',
  };

  const API_URL = 'http://172.20.10.5:3000';

  // FAQs avec liens vers des ressources
  const defaultFaqs = [
    { 
      id: '1', 
      question: 'Comment créer une parcelle ?', 
      answer: 'Allez dans "Mes parcelles" puis cliquez sur le bouton "+" pour ajouter une nouvelle parcelle.',
      category: 'general',
      link: '/parcelles'
    },
    { 
      id: '2', 
      question: 'Comment analyser mon sol ?', 
      answer: 'Rendez-vous dans l\'onglet "Explore" et sélectionnez "Analyse du sol" pour voir les résultats.',
      category: 'explore',
      link: '/explore'
    },
    { 
      id: '3', 
      question: 'Comment contacter le support ?', 
      answer: 'Vous pouvez nous contacter via l\'email ulrichsteve455@gmail.com ou au 698033875.',
      category: 'contact',
      link: null
    },
    { 
      id: '4', 
      question: 'Comment fonctionne le conseil IA ?', 
      answer: 'L\'IA analyse vos données et vous propose des recommandations personnalisées.',
      category: 'ai',
      link: '/conseil'
    },
    { 
      id: '5', 
      question: 'Où trouver le guide d\'utilisation ?', 
      answer: 'Le guide d\'utilisation complet est disponible sur notre site web : agriapp.com/guide',
      category: 'guide',
      link: RESOURCES.guide,
      external: true
    },
    { 
      id: '6', 
      question: 'Comment gérer mes cultures ?', 
      answer: 'Utilisez l\'onglet "Culture" pour suivre vos cultures et obtenir des conseils personnalisés.',
      category: 'culture',
      link: '/culture'
    },
  ];

  useEffect(() => {
    loadFaqs();
  }, []);

  // ============================================
  // CHARGER LES FAQS
  // ============================================
  const loadFaqs = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const response = await fetch(`${API_URL}/api/users/faqs`, {
            headers: {
              'Authorization': `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            const result = await response.json();
            if (result.success && result.data.length > 0) {
              setFaqs(result.data);
              console.log('✅ FAQs chargées depuis le serveur');
            }
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les FAQs du serveur');
        }
      }
      
      // Si pas de données du serveur, utiliser les données par défaut
      if (faqs.length === 0) {
        setFaqs(defaultFaqs);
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
    await loadFaqs();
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
  // GÉRER LE CLIC SUR UNE FAQ
  // ============================================
  const handleFaqPress = (faq) => {
    if (faq.link) {
      if (faq.external) {
        // Lien externe (site web)
        Alert.alert(
          faq.question,
          `Voulez-vous ouvrir le lien suivant ?\n\n${faq.link}`,
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Ouvrir', onPress: () => openLink(faq.link) }
          ]
        );
      } else if (faq.link.startsWith('http')) {
        // Lien HTTP
        openLink(faq.link);
      } else {
        // Route interne
        router.push(faq.link as any);
      }
    } else {
      // Afficher la réponse
      Alert.alert(faq.question, faq.answer, [{ text: 'OK' }]);
    }
  };

  // ============================================
  // CONTACT
  // ============================================
  const handleContact = (type) => {
    switch (type) {
      case 'email':
        Linking.openURL(`mailto:${CONTACT_INFO.email}`);
        break;
      case 'phone':
        Linking.openURL(`tel:${CONTACT_INFO.phone}`);
        break;
      case 'whatsapp':
        Linking.openURL(`https://wa.me/237${CONTACT_INFO.whatsapp}`);
        break;
      case 'site':
        openLink(RESOURCES.site);
        break;
      default:
        break;
    }
  };

  // ============================================
  // SIGNALER UN PROBLÈME
  // ============================================
  const handleReportProblem = () => {
    Alert.alert(
      t('aide.report'),
      t('aide.reportMessage') || 'Décrivez brièvement le problème rencontré.',
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.send'),
          onPress: () => {
            Linking.openURL(
              `mailto:${CONTACT_INFO.email}?subject=Signalement%20de%20problème%20AgriApp&body=Bonjour,%0A%0AJe%20souhaite%20signaler%20le%20problème%20suivant%20:%0A%0A[%20Décrivez%20votre%20problème%20ici%20]%0A%0ACordialement.`
            );
          },
        },
      ]
    );
  };

  // ============================================
  // DONNER SON AVIS
  // ============================================
  const handleFeedback = () => {
    Alert.alert(
      t('aide.feedback'),
      'Partagez votre expérience avec AgriApp',
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.send'),
          onPress: () => {
            Linking.openURL(
              `mailto:${CONTACT_INFO.email}?subject=Feedback%20AgriApp&body=Bonjour,%0A%0AJe%20souhaite%20partager%20mon%20avis%20sur%20AgriApp%20:%0A%0A[%20Écrivez%20votre%20avis%20ici%20]%0A%0ACordialement.`
            );
            Alert.alert('✅', t('aide.feedbackSuccess'));
          },
        },
      ]
    );
  };

  // ============================================
  // GUIDE D'UTILISATION
  // ============================================
  const handleGuide = () => {
    Alert.alert(
      t('aide.guide'),
      `📖 ${t('aide.guideMessage') || 'Le guide d\'utilisation est disponible sur notre site web.'}\n\n🔗 ${RESOURCES.guide}`,
      [
        {
          text: '📖 Ouvrir le guide',
          onPress: () => openLink(RESOURCES.guide)
        },
        {
          text: '🌍 Visiter le site',
          onPress: () => openLink(RESOURCES.site)
        },
        { text: t('common.cancel'), style: 'cancel' },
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
      {/* HEADER */}
      <View style={[styles.header, { 
        backgroundColor: colors.card, 
        borderBottomColor: colors.border 
      }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('aide.title')}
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
        {/* SECTION RESSOURCES RAPIDES */}
        <View style={[styles.quickResources, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            📚 {t('aide.resources') || 'Ressources utiles'}
          </Text>
          <View style={styles.resourceGrid}>
            <TouchableOpacity 
              style={[styles.resourceButton, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}
              onPress={handleGuide}
            >
              <Ionicons name="book-outline" size={24} color={colors.primary} />
              <Text style={[styles.resourceButtonText, { color: colors.text }]}>
                {t('aide.guide')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.resourceButton, { backgroundColor: isDarkMode ? '#1F2937' : '#DBEAFE' }]}
              onPress={() => openLink(RESOURCES.youtube)}
            >
              <Ionicons name="logo-youtube" size={24} color="#FF0000" />
              <Text style={[styles.resourceButtonText, { color: colors.text }]}>
                Tutoriels
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.resourceButton, { backgroundColor: isDarkMode ? '#1F2937' : '#FEF3C7' }]}
              onPress={() => openLink(RESOURCES.blog)}
            >
              <Ionicons name="newspaper-outline" size={24} color="#D97706" />
              <Text style={[styles.resourceButtonText, { color: colors.text }]}>
                Blog
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.resourceButton, { backgroundColor: isDarkMode ? '#1F2937' : '#FCE7F3' }]}
              onPress={() => handleContact('site')}
            >
              <Ionicons name="globe-outline" size={24} color="#DB2777" />
              <Text style={[styles.resourceButtonText, { color: colors.text }]}>
                Site web
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SECTION CONTACT */}
        <View style={[styles.contactSection, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('aide.contact')}
          </Text>
          <View style={styles.contactButtons}>
            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContact('email')}
            >
              <View style={[styles.contactIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                <Ionicons name="mail-outline" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.contactButtonText, { color: colors.text }]}>
                Email
              </Text>
              <Text style={[styles.contactSubText, { color: colors.textSecondary }]}>
                {CONTACT_INFO.email}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContact('phone')}
            >
              <View style={[styles.contactIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                <Ionicons name="call-outline" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.contactButtonText, { color: colors.text }]}>
                {t('profil.tele')}
              </Text>
              <Text style={[styles.contactSubText, { color: colors.textSecondary }]}>
                {CONTACT_INFO.phone}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.contactButton}
              onPress={() => handleContact('whatsapp')}
            >
              <View style={[styles.contactIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
                <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              </View>
              <Text style={[styles.contactButtonText, { color: colors.text }]}>
                WhatsApp
              </Text>
              <Text style={[styles.contactSubText, { color: colors.textSecondary }]}>
                {CONTACT_INFO.phone}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SECTION FAQ */}
        <View style={[styles.faqSection, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            ❓ {t('aide.faq')}
          </Text>
          {faqs.map((faq, index) => (
            <TouchableOpacity
              key={faq.id || index} 
              style={[
                styles.faqItem, 
                index === faqs.length - 1 && styles.faqItemLast,
                { borderBottomColor: colors.border }
              ]}
              onPress={() => handleFaqPress(faq)}
            >
              <View style={styles.faqContent}>
                <Text style={[styles.faqQuestion, { color: colors.text }]}>
                  {faq.question}
                </Text>
                <Text style={[styles.faqAnswer, { color: colors.textSecondary }]} numberOfLines={2}>
                  {faq.answer}
                </Text>
              </View>
              {faq.link && (
                <Ionicons 
                  name={faq.external ? "open-outline" : "chevron-forward"} 
                  size={20} 
                  color={colors.textTertiary} 
                />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* BOUTONS D'ACTION */}
        <View style={styles.actionButtons}>
          {/* Guide d'utilisation */}
          <TouchableOpacity 
            style={[styles.guideButton, { backgroundColor: colors.primary }]}
            onPress={handleGuide}
          >
            <Ionicons name="book-outline" size={24} color="#FFFFFF" />
            <Text style={styles.guideButtonText}>
              📖 {t('aide.guide')}
            </Text>
          </TouchableOpacity>

          {/* Donner son avis */}
          <TouchableOpacity 
            style={[styles.feedbackButton, { 
              backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
              borderColor: colors.border,
            }]}
            onPress={handleFeedback}
          >
            <Ionicons name="chatbubble-outline" size={24} color={colors.primary} />
            <Text style={[styles.feedbackButtonText, { color: colors.text }]}>
              {t('aide.feedback')}
            </Text>
          </TouchableOpacity>

          {/* Signaler un problème */}
          <TouchableOpacity 
            style={[styles.reportButton, { 
              backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
              borderColor: colors.border,
            }]}
            onPress={handleReportProblem}
          >
            <Ionicons name="warning-outline" size={24} color={isDarkMode ? '#FFFFFF' : '#DC2626'} />
            <Text style={[styles.reportButtonText, { 
              color: isDarkMode ? '#FFFFFF' : '#DC2626' 
            }]}>
              {t('aide.report')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* VERSION */}
        <View style={styles.versionContainer}>
          <Text style={[styles.versionText, { color: colors.textTertiary }]}>
            {t('home.version')} 2.0.1
          </Text>
          <Text style={[styles.versionSubText, { color: colors.textTertiary }]}>
            © 2026 AgriApp - Tous droits réservés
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
  quickResources: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  resourceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  resourceButton: {
    width: '48%',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  resourceButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  contactSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  contactButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  contactButton: {
    alignItems: 'center',
    flex: 1,
  },
  contactIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  contactSubText: {
    fontSize: 10,
    marginTop: 2,
  },
  faqSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  faqItemLast: {
    borderBottomWidth: 0,
  },
  faqContent: {
    flex: 1,
    marginRight: 8,
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  faqAnswer: {
    fontSize: 13,
    lineHeight: 18,
  },
  actionButtons: {
    gap: 12,
  },
  guideButton: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  guideButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },
  feedbackButton: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  feedbackButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  reportButton: {
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  reportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 10,
  },
  versionText: {
    fontSize: 12,
  },
  versionSubText: {
    fontSize: 10,
    marginTop: 4,
  },
});