// app/profil/edit.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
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

export default function EditProfile() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    uid: '',
    photo: null,
  });

  const API_URL = 'http://172.20.10.5:3000';

  useEffect(() => {
    loadUserData();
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
  const loadUserData = async () => {
    try {
      setLoading(true);
      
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
          photo: data.photo || null,
        });
      }

      if (idToken) {
        try {
          const response = await axios.get(`${API_URL}/api/users/profile`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          
          if (response.data.success) {
            const data = response.data.user;
            setUserData({
              name: data.name || '',
              email: data.email || '',
              phone: data.phone || '',
              address: data.address || '',
              uid: data.uid || '',
              photo: data.photo || null,
            });
            await AsyncStorage.setItem('userData', JSON.stringify(data));
          }
        } catch (error) {
          console.warn('⚠️ Impossible de récupérer les données');
        }
      }
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('profil.loadError'));
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // SAUVEGARDER LE PROFIL
  // ============================================
  const handleSave = async () => {
    if (!userData.name) {
      Alert.alert(t('common.error'), t('profil.nameRequired'));
      return;
    }

    setSaving(true);

    try {
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (!idToken) {
        Alert.alert(t('common.error'), t('profil.loginRequired'));
        return;
      }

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
        const updatedUserData = {
          ...userData,
          name: userData.name,
          email: userData.email,
          phone: userData.phone,
          address: userData.address,
        };
        await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
        
        Alert.alert('✅', t('profil.updateSuccess'));
        router.back();
      }
    } catch (error: any) {
      console.error('❌ Erreur:', error);
      const message = error.response?.data?.message || t('profil.updateError');
      Alert.alert(t('common.error'), message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // CHANGER LA PHOTO
  // ============================================
  const handleChangePhoto = async () => {
    // Menu pour choisir l'action
    if (Platform.OS === 'android') {
      Alert.alert(
        'Photo de profil',
        'Choisissez une option',
        [
          { text: ' Prendre une photo', onPress: takePhoto },
          { text: ' Choisir de la galerie', onPress: pickImage },
          { text: ' Supprimer la photo', onPress: handleDeletePhoto, style: 'destructive' },
          { text: 'Annuler', style: 'cancel' },
        ],
        { cancelable: true }
      );
    } else {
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
          else if (buttonIndex === 2) handleDeletePhoto();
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
      
      setUserData({ ...userData, photo: asset.uri });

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
      }

      Alert.alert('✅', t('edit.photoUpdate'));
    } catch (error) {
      console.error('❌ Erreur upload:', error);
      Alert.alert(t('common.error'), t('edit.photoError'));
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // SUPPRIMER LA PHOTO
  // ============================================
  const handleDeletePhoto = async () => {
    Alert.alert(
      'Supprimer la photo',
      'Êtes-vous sûr de vouloir supprimer votre photo de profil ?',
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              setUserData({ ...userData, photo: null });

              const userDataString = await AsyncStorage.getItem('userData');
              if (userDataString) {
                const data = JSON.parse(userDataString);
                delete data.photo;
                await AsyncStorage.setItem('userData', JSON.stringify(data));
              }

              const idToken = await AsyncStorage.getItem('idToken');
              if (idToken) {
                await axios.delete(`${API_URL}/api/users/photo`, {
                  headers: { 'Authorization': `Bearer ${idToken}` },
                });
                console.log('✅ Photo supprimée du serveur');
              }

              Alert.alert('✅', 'Photo supprimée avec succès');
            } catch (error) {
              console.error('❌ Erreur suppression:', error);
              Alert.alert(t('common.error'), 'Impossible de supprimer la photo');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // ============================================
  // UTILITAIRES
  // ============================================
  const getInitials = (name) => {
    if (!name || name === '') return 'U';
    const trimmed = name.trim();
    const names = trimmed.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return trimmed.substring(0, 2).toUpperCase();
  };

  const hasValidPhoto = () => {
    return userData.photo && 
           userData.photo !== '' && 
           userData.photo !== 'null' && 
           userData.photo !== 'undefined';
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
      <LinearGradient colors={['#166534', '#15803D']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('edit.title')}</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Ionicons name="checkmark" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* PHOTO DE PROFIL */}
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={handleChangePhoto} style={styles.photoContainer}>
            {hasValidPhoto() ? (
              <Image source={{ uri: userData.photo }} style={styles.profileImage} />
            ) : (
              <View style={[styles.profilePlaceholder, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Text style={styles.profilePlaceholderText}>
                  {getInitials(userData.name || t('profil.notDefined'))}
                </Text>
              </View>
            )}
            <View style={styles.photoEditButton}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          {hasValidPhoto() && (
            <TouchableOpacity onPress={handleDeletePhoto} style={styles.deletePhotoButton}>
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
              <Text style={styles.deletePhotoText}>{t('common.delete')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* FORMULAIRE */}
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.formContainer, { backgroundColor: colors.card }]}>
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
              placeholder={t('profil.namePlaceholder')}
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
              placeholder={t('profil.emailPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              value={userData.email}
              onChangeText={(text) => setUserData({ ...userData, email: text })}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={false}
            />
            <Text style={[styles.lockedText, { color: colors.textTertiary }]}>🔒</Text>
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
              placeholder={t('profil.phonePlaceholder')}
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
              placeholder={t('profil.addressPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              value={userData.address}
              onChangeText={(text) => setUserData({ ...userData, address: text })}
            />
          </View>

          {/* UID */}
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
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  photoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  photoContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  profilePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilePlaceholderText: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  photoEditButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#15803D',
    borderRadius: 16,
    padding: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  deletePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  deletePhotoText: {
    color: '#EF4444',
    fontSize: 12,
    marginLeft: 4,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  formContainer: {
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
  lockedText: {
    fontSize: 16,
    marginLeft: 8,
  },
  uidContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  uidText: {
    fontSize: 12,
  },
});