import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Infos() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage(); // ← Ajout du hook de langue
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    uid: '',
  });

  const API_URL = 'http://172.20.10.5:3000';

  useEffect(() => {
    loadUserData();
  }, []);

  // ============================================
  // CHARGER LES DONNÉES UTILISATEUR
  // ============================================
  const loadUserData = async () => {
    try {
      setLoading(true);
      
      // Récupérer depuis AsyncStorage
      const userDataString = await AsyncStorage.getItem('userData');
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (userDataString) {
        const data = JSON.parse(userDataString);
        setUserData({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
          address: data.address || '',
          uid: data.uid || '',
        });
      }

      // Récupérer depuis le backend
      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/profile`, {
            headers: { 
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (response.data.success) {
            const data = response.data.user;
            setUserData({
              name: data.name || '',
              email: data.email || '',
              phone: data.phone || '',
              address: data.address || '',
              uid: data.uid || '',
            });
            // Mettre à jour AsyncStorage
            await AsyncStorage.setItem('userData', JSON.stringify(data));
          }
        } catch (error) {
          console.warn('⚠️ Impossible de récupérer les données du serveur');
        }
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('profil.loadError') || 'Impossible de charger les données');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // SAUVEGARDER LES MODIFICATIONS
  // ============================================
  const handleSave = async () => {
    if (!userData.name) {
      Alert.alert(t('common.error'), t('profil.nameRequired') || 'Le nom est requis');
      return;
    }

    setSaving(true);

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        Alert.alert(t('common.error'), t('profil.loginRequired') || 'Vous devez être connecté');
        return;
      }

      // Envoyer les modifications au backend
      const response = await axios.put(
        `${API_URL}/api/users/profile`,
        {
          name: userData.name,
          email: userData.email,
          phone: userData.phone,
          address: userData.address,
        },
        {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.success) {
        // Mettre à jour AsyncStorage
        const updatedUserData = {
          ...userData,
          name: userData.name,
          email: userData.email,
          phone: userData.phone,
          address: userData.address,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
        
        Alert.alert(t('common.success'), t('profil.updateSuccess') || 'Informations mises à jour avec succès');
        router.back();
      }
    } catch (error: any) {
      console.error('❌ Erreur:', error);
      let errorMessage = t('profil.updateError') || 'Erreur lors de la mise à jour';
      
      if (error.response?.status === 401) {
        errorMessage = t('profil.sessionExpired') || 'Session expirée. Veuillez vous reconnecter.';
        await AsyncStorage.removeItem('idToken');
        await AsyncStorage.removeItem('userData');
        router.replace('/login');
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      Alert.alert(t('common.error'), errorMessage);
    } finally {
      setSaving(false);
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
          {t('profil.informations')}
        </Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          <Ionicons name="checkmark" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* FORMULAIRE */}
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.form, { backgroundColor: colors.card }]}>
          {/* Nom */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('profil.name')} *
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }
              ]}
              placeholder={t('profil.namePlaceholder') || "Votre nom complet"}
              placeholderTextColor={colors.textTertiary}
              value={userData.name}
              onChangeText={(text) => setUserData({ ...userData, name: text })}
            />
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('profil.email')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }
              ]}
              placeholder={t('profil.emailPlaceholder') || "Votre email"}
              placeholderTextColor={colors.textTertiary}
              value={userData.email}
              onChangeText={(text) => setUserData({ ...userData, email: text })}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Téléphone */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('profil.phone')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }
              ]}
              placeholder={t('profil.phonePlaceholder') || "Votre téléphone"}
              placeholderTextColor={colors.textTertiary}
              value={userData.phone}
              onChangeText={(text) => setUserData({ ...userData, phone: text })}
              keyboardType="phone-pad"
            />
          </View>

          {/* Adresse */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('profil.address')}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text,
                }
              ]}
              placeholder={t('profil.addressPlaceholder') || "Votre adresse"}
              placeholderTextColor={colors.textTertiary}
              value={userData.address}
              onChangeText={(text) => setUserData({ ...userData, address: text })}
            />
          </View>

          {/* Bouton Sauvegarder */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>
                💾 {t('common.save')}
              </Text>
            )}
          </TouchableOpacity>

          {/* UID (info cachée) */}
          <View style={styles.uidContainer}>
            <Text style={[styles.uidText, { color: colors.textTertiary }]}>
              ID: {userData.uid || t('profil.notDefined')}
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
  form: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#15803D',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 52,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
  uidContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  uidText: {
    fontSize: 12,
  },
});