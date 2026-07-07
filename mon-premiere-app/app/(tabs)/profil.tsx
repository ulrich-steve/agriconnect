// app/(tabs)/profil.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Profil() {
  const router = useRouter();
  const { isDarkMode, toggleTheme, colors } = useTheme();
  const { t, currentLanguage, changeLanguage } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState({
    name: 'Utilisateur',
    email: '',
    uid: '',
    createdAt: '',
    photo: null,
  });
  const [notifications, setNotifications] = useState(true);

  const API_URL = 'http://172.20.10.5:3000';

  const menuItems = [
    { icon: 'person-outline', label: t('profil.informations'), route: '/profil/infos' },
    { icon: 'settings-outline', label: t('profil.settings'), route: '/profil/parametres' },
    { icon: 'stats-chart-outline', label: t('profil.statistiques'), route: '/profil/statistiques' },
    { icon: 'document-text-outline', label: t('profil.documents'), route: '/profil/documents' },
    { icon: 'help-circle-outline', label: t('profil.aide'), route: '/profil/aide' },
  ];

  useEffect(() => {
    getUserData();
    requestPermissions();
  }, []);

  // ============================================
  // DEMANDER LES PERMISSIONS
  // ============================================
  const requestPermissions = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        console.log('⚠️ Permission galerie refusée');
      }
    } catch (error) {
      console.error('❌ Erreur permissions:', error);
    }
  };

  // ============================================
  // CHARGER LES DONNÉES UTILISATEUR
  // ============================================
  const getUserData = async () => {
    try {
      setLoading(true);
      
      const userDataString = await AsyncStorage.getItem('userData');
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (userDataString) {
        const data = JSON.parse(userDataString);
        setUserData({
          name: data.name || 'Utilisateur',
          email: data.email || '',
          uid: data.uid || '',
          createdAt: data.createdAt || '',
          photo: data.photo || null,
        });
      }

      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/profile`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (response.data.success) {
            const updatedData = response.data.user;
            setUserData({
              name: updatedData.name || 'Utilisateur',
              email: updatedData.email || '',
              uid: updatedData.uid || '',
              createdAt: updatedData.createdAt || '',
              photo: updatedData.photo || null,
            });
            await AsyncStorage.setItem('userData', JSON.stringify(updatedData));
          }
        } catch (error) {
          console.warn('⚠️ Impossible de récupérer le profil');
        }
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // CHANGER LA PHOTO DE PROFIL
  // ============================================
  const handleChangePhoto = async () => {
    // Menu pour choisir l'action sur Android
    if (Platform.OS === 'android') {
      Alert.alert(
        'Photo de profil',
        'Choisissez une option',
        [
          { text: ' Prendre une photo', onPress: takePhoto },
          { text: ' Choisir de la galerie', onPress: pickImage },
          { text: ' Supprimer la photo', onPress: deletePhoto, style: 'destructive' },
          { text: 'Annuler', style: 'cancel' },
        ],
        { cancelable: true }
      );
    } else {
      // iOS ActionSheet (à importer)
      const ActionSheetIOS = require('react-native').ActionSheetIOS;
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['📸 Prendre une photo', '🖼️ Choisir de la galerie', '🗑️ Supprimer la photo', 'Annuler'],
          destructiveButtonIndex: 2,
          cancelButtonIndex: 3,
          title: 'Photo de profil',
        },
        (buttonIndex) => {
          if (buttonIndex === 0) takePhoto();
          else if (buttonIndex === 1) pickImage();
          else if (buttonIndex === 2) deletePhoto();
        }
      );
    }
  };

  // ============================================
  // PRENDRE UNE PHOTO
  // ============================================
  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Vous devez autoriser l\'accès à la caméra.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        await uploadPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error('❌ Erreur caméra:', error);
      Alert.alert('Erreur', 'Impossible d\'ouvrir la caméra');
    }
  };

  // ============================================
  // CHOISIR UNE PHOTO DE LA GALERIE
  // ============================================
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        await uploadPhoto(result.assets[0]);
      }
    } catch (error) {
      console.error('❌ Erreur galerie:', error);
      Alert.alert('Erreur', 'Impossible d\'ouvrir la galerie');
    }
  };

  // ============================================
  // UPLOADER LA PHOTO
  // ============================================
  const uploadPhoto = async (asset) => {
    try {
      setLoading(true);
      
      // Mettre à jour l'état local
      setUserData({
        ...userData,
        photo: asset.uri,
      });

      // Sauvegarder dans AsyncStorage
      const userDataString = await AsyncStorage.getItem('userData');
      if (userDataString) {
        const data = JSON.parse(userDataString);
        data.photo = asset.uri;
        await AsyncStorage.setItem('userData', JSON.stringify(data));
      }

      // Envoyer au backend
      const idToken = await AsyncStorage.getItem('idToken');
      if (idToken) {
        try {
          const formData = new FormData();
          formData.append('photo', {
            uri: asset.uri,
            type: asset.mimeType || 'image/jpeg',
            name: `profile_${Date.now()}.jpg`,
          } as any);

          await axios.post(`${API_URL}/api/users/upload-photo`, formData, {
            headers: {
              'Authorization': `Bearer ${idToken}`,
              'Content-Type': 'multipart/form-data',
            },
          });
          console.log('✅ Photo envoyée au serveur');
        } catch (error) {
          console.warn('⚠️ Impossible d\'envoyer la photo au serveur');
        }
      }

      Alert.alert('✅', 'Photo de profil mise à jour avec succès');
    } catch (error) {
      console.error('❌ Erreur upload:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour la photo');
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // SUPPRIMER LA PHOTO
  // ============================================
  const deletePhoto = async () => {
    Alert.alert(
      'Supprimer la photo',
      'Êtes-vous sûr de vouloir supprimer votre photo de profil ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              // Supprimer localement
              setUserData({ ...userData, photo: null });

              // Supprimer de AsyncStorage
              const userDataString = await AsyncStorage.getItem('userData');
              if (userDataString) {
                const data = JSON.parse(userDataString);
                delete data.photo;
                await AsyncStorage.setItem('userData', JSON.stringify(data));
              }

              // Supprimer du backend
              const idToken = await AsyncStorage.getItem('idToken');
              if (idToken) {
                await axios.delete(`${API_URL}/api/users/photo`, {
                  headers: { 'Authorization': `Bearer ${idToken}` },
                });
                console.log('✅ Photo supprimée du serveur');
              }

              Alert.alert('✅', 'Photo de profil supprimée avec succès');
            } catch (error) {
              console.error('❌ Erreur suppression:', error);
              Alert.alert('Erreur', 'Impossible de supprimer la photo');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // ============================================
  // DÉCONNEXION
  // ============================================
  const handleLogout = () => {
    Alert.alert(
      t('profil.logout'),
      t('profil.logoutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('profil.logout'),
          onPress: async () => {
            await AsyncStorage.removeItem('idToken');
            await AsyncStorage.removeItem('userData');
            router.replace('/login');
          },
          style: 'destructive',
        },
      ]
    );
  };

  // ============================================
  // CHANGER LA LANGUE
  // ============================================
  const handleChangeLanguage = async () => {
    Alert.alert(
      t('profil.language'),
      'Sélectionnez votre langue préférée',
      [
        {
          text: 'Français',
          onPress: () => changeLanguage('fr'),
        },
        {
          text: 'English',
          onPress: () => changeLanguage('en'),
        },
        {
          text: 'Español',
          onPress: () => changeLanguage('es'),
        },
        { text: t('common.cancel'), style: 'cancel' },
      ]
    );
  };

  // ============================================
  // UTILITAIRES
  // ============================================
  const getInitials = (name) => {
    if (!name || name === 'Utilisateur' || name === '') return 'U';
    const trimmed = name.trim();
    const names = trimmed.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return trimmed.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString) => {
    if (!dateString) return t('profil.newMember');
    try {
      const date = new Date(dateString);
      const options = { month: 'long', year: 'numeric' };
      return `${t('profil.memberSince')} ${date.toLocaleDateString(
        currentLanguage === 'fr' ? 'fr-FR' : currentLanguage === 'en' ? 'en-US' : 'es-ES',
        options
      )}`;
    } catch {
      return t('profil.newMember');
    }
  };

  // ============================================
  // VÉRIFIER SI LA PHOTO EXISTE
  // ============================================
  const hasValidPhoto = () => {
    return userData.photo && 
           userData.photo !== '' && 
           userData.photo !== 'null' && 
           userData.photo !== 'undefined';
  };

  // ============================================
  // RENDU
  // ============================================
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
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('profil.title')}</Text>
            <View style={styles.headerRight}>
              <TouchableOpacity onPress={handleChangeLanguage} style={styles.iconButton}>
                <Ionicons name="globe-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push('/profil/edit')} style={styles.iconButton}>
                <Ionicons name="create-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.profileSection}>
            {/* PHOTO DE PROFIL - CORRIGÉE */}
            <TouchableOpacity onPress={handleChangePhoto} style={styles.profileImageContainer}>
              {hasValidPhoto() ? (
                <Image source={{ uri: userData.photo }} style={styles.profileImage} />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Text style={styles.profileImageText}>
                    {getInitials(userData.name)}
                  </Text>
                </View>
              )}
              <View style={styles.cameraButton}>
                <Ionicons name="camera" size={20} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            <Text style={styles.profileName}>{userData.name || t('profil.notDefined')}</Text>
            <Text style={styles.profileEmail}>{userData.email || t('profil.notDefined')}</Text>
            <Text style={styles.profileDate}>{formatDate(userData.createdAt)}</Text>
            <Text style={styles.profileLanguage}>
              🌍 {t('profil.language')}: {currentLanguage === 'fr' ? 'Français' : currentLanguage === 'en' ? 'English' : 'Español'}
            </Text>
          </View>
        </LinearGradient>

        <View style={[styles.content, { backgroundColor: colors.background }]}>
          {/* Menu */}
          <View style={[styles.menuSection, { backgroundColor: colors.card }]}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && styles.menuItemLast,
                  { borderBottomColor: colors.border }
                ]}
                onPress={() => router.push(item.route as any)}
              >
                <View style={styles.menuLeft}>
                  <Ionicons name={item.icon as any} size={22} color={colors.textSecondary} />
                  <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Préférences */}
          <View style={[styles.preferencesSection, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('profil.preferences')}</Text>
            
            <View style={[styles.preferenceItem, { borderBottomColor: colors.border }]}>
              <View style={styles.preferenceLeft}>
                <Ionicons name="notifications-outline" size={22} color={colors.textSecondary} />
                <Text style={[styles.preferenceLabel, { color: colors.text }]}>{t('profil.notifications')}</Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: '#D1D5DB', true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.preferenceItem, styles.preferenceItemLast]}>
              <View style={styles.preferenceLeft}>
                <Ionicons 
                  name={isDarkMode ? 'moon' : 'moon-outline'} 
                  size={22} 
                  color={colors.textSecondary} 
                />
                <Text style={[styles.preferenceLabel, { color: colors.text }]}>
                  {isDarkMode ? `🌙 ${t('profil.darkMode')}` : t('profil.darkMode')}
                </Text>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{ false: '#D1D5DB', true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Déconnexion */}
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LinearGradient colors={['#DC2626', '#B91C1C']} style={styles.logoutGradient}>
              <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
              <Text style={styles.logoutText}>{t('profil.logout')}</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.versionContainer}>
            <Text style={[styles.versionText, { color: colors.textSecondary }]}>
              {t('profil.version')} 2.0.1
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
  container: {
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
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  iconButton: {
    padding: 8,
    marginLeft: 4,
  },
  profileSection: {
    alignItems: 'center',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#15803D',
    borderRadius: 20,
    padding: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#D1D5DB',
    marginBottom: 2,
  },
  profileDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  profileLanguage: {
    fontSize: 12,
    color: '#D1D5DB',
    marginTop: 4,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  menuSection: {
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuLabel: {
    fontSize: 15,
    marginLeft: 12,
  },
  preferencesSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  preferenceItemLast: {
    borderBottomWidth: 0,
  },
  preferenceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceLabel: {
    fontSize: 15,
    marginLeft: 12,
  },
  logoutButton: {
    marginBottom: 24,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 10,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  versionText: {
    fontSize: 14,
  },
  versionSubtext: {
    fontSize: 12,
    marginTop: 4,
  },
});