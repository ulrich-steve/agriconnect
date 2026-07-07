import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function Documents() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [documentName, setDocumentName] = useState('');
  const [documentType, setDocumentType] = useState('');

  const API_URL = 'http://172.20.10.5:3000';

  // Types de documents disponibles
  const documentTypes = [
    { label: 'Certificat de propriété', value: 'certificat' },
    { label: 'Analyse de sol', value: 'analyse' },
    { label: 'Rapport de récolte', value: 'rapport' },
    { label: 'Facture', value: 'facture' },
    { label: 'Autre', value: 'autre' },
  ];

  useEffect(() => {
    loadDocuments();
  }, []);

  // ============================================
  // CHARGER LES DOCUMENTS
  // ============================================
  const loadDocuments = async () => {
    try {
      setLoading(true);
      
      const idToken = await AsyncStorage.getItem('idToken');
      
      if (idToken) {
        try {
          const response = await fetch(`${API_URL}/api/users/documents`, {
            headers: {
              'Authorization': `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              setDocuments(result.data || []);
              console.log('✅ Documents chargés depuis le serveur');
            }
          }
        } catch (error) {
          console.warn('⚠️ Impossible de charger les documents du serveur');
        }
      }
      
      // Si pas de données du serveur, charger depuis AsyncStorage
      const docsString = await AsyncStorage.getItem('userDocuments');
      if (docsString) {
        const savedDocs = JSON.parse(docsString);
        if (savedDocs.length > 0) {
          setDocuments(savedDocs);
          console.log('✅ Documents chargés depuis le cache');
        }
      }
      
      // Si toujours aucun document, utiliser les données par défaut
      if (documents.length === 0) {
        setDocuments([
          { id: '1', name: 'Certificat de propriété', date: '15/03/2026', icon: 'document-text', type: 'certificat' },
          { id: '2', name: 'Analyse de sol', date: '10/03/2026', icon: 'flask', type: 'analyse' },
          { id: '3', name: 'Rapport de récolte', date: '01/03/2026', icon: 'stats-chart', type: 'rapport' },
          { id: '4', name: 'Facture matériel', date: '25/02/2026', icon: 'receipt', type: 'facture' },
        ]);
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
    await loadDocuments();
    setRefreshing(false);
  };

  // ============================================
  // AJOUTER UN DOCUMENT
  // ============================================
  const handleAddDocument = async () => {
    try {
      // Ouvrir le sélecteur de fichiers
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      
      // Créer un nouveau document
      const newDocument = {
        id: Date.now().toString(),
        name: asset.name || 'Document sans nom',
        date: new Date().toLocaleDateString('fr-FR'),
        icon: getIconForType(asset.mimeType || ''),
        type: documentType || 'autre',
        size: asset.size || 0,
        uri: asset.uri,
      };

      // Sauvegarder dans le state
      const updatedDocs = [newDocument, ...documents];
      setDocuments(updatedDocs);

      // Sauvegarder dans AsyncStorage
      await AsyncStorage.setItem('userDocuments', JSON.stringify(updatedDocs));

      // Envoyer au backend
      const idToken = await AsyncStorage.getItem('idToken');
      if (idToken) {
        try {
          const formData = new FormData();
          formData.append('name', newDocument.name);
          formData.append('type', newDocument.type);
          formData.append('date', newDocument.date);
          
          const response = await fetch(`${API_URL}/api/users/documents`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${idToken}`,
            },
            body: formData,
          });
          
          if (response.ok) {
            console.log('✅ Document envoyé au serveur');
          }
        } catch (error) {
          console.warn('⚠️ Impossible d\'envoyer le document au serveur');
        }
      }

      Alert.alert('✅', t('documents.uploadSuccess'));
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      Alert.alert(t('common.error'), t('documents.uploadError'));
    }
  };

  // ============================================
  // SUPPRIMER UN DOCUMENT
  // ============================================
  const handleDeleteDocument = (id) => {
    Alert.alert(
      t('common.delete'),
      t('documents.deleteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            const updatedDocs = documents.filter(doc => doc.id !== id);
            setDocuments(updatedDocs);
            await AsyncStorage.setItem('userDocuments', JSON.stringify(updatedDocs));
            
            const idToken = await AsyncStorage.getItem('idToken');
            if (idToken) {
              try {
                await fetch(`${API_URL}/api/users/documents/${id}`, {
                  method: 'DELETE',
                  headers: {
                    'Authorization': `Bearer ${idToken}`,
                  },
                });
              } catch (error) {
                console.warn('⚠️ Impossible de supprimer du serveur');
              }
            }
            
            Alert.alert('✅', t('documents.deleteSuccess'));
          },
        },
      ]
    );
  };

  // ============================================
  // UTILITAIRES
  // ============================================
  const getIconForType = (mimeType) => {
    if (mimeType.includes('pdf')) return 'document-text';
    if (mimeType.includes('image')) return 'image';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'document';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'grid';
    return 'document-text';
  };

  const getIconColor = (type) => {
    switch (type) {
      case 'certificat': return '#15803D';
      case 'analyse': return '#8B5CF6';
      case 'rapport': return '#3B82F6';
      case 'facture': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const renderDocumentItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.documentItem, { borderBottomColor: colors.border }]}
      onPress={() => Alert.alert(item.name, `Date: ${item.date}\nType: ${item.type}`)}
      onLongPress={() => handleDeleteDocument(item.id)}
    >
      <View style={styles.documentLeft}>
        <View style={[styles.documentIcon, { backgroundColor: isDarkMode ? '#1F2937' : '#F0FDF4' }]}>
          <Ionicons name={item.icon as any} size={24} color={getIconColor(item.type)} />
        </View>
        <View>
          <Text style={[styles.documentName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.documentDate, { color: colors.textSecondary }]}>{item.date}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
    </TouchableOpacity>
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
      <View style={[styles.header, { 
        backgroundColor: colors.card, 
        borderBottomColor: colors.border 
      }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('documents.title')}
        </Text>
        <TouchableOpacity onPress={handleAddDocument}>
          <Ionicons name="add-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* SECTION AJOUT */}
        <View style={styles.uploadSection}>
          <TouchableOpacity 
            style={[
              styles.uploadButton, 
              { 
                backgroundColor: colors.card,
                borderColor: colors.primary,
              }
            ]}
            onPress={handleAddDocument}
          >
            <Ionicons name="cloud-upload-outline" size={40} color={colors.primary} />
            <Text style={[styles.uploadText, { color: colors.text }]}>
              {t('documents.upload')}
            </Text>
            <Text style={[styles.uploadSubtext, { color: colors.textSecondary }]}>
              PDF, JPG, PNG, DOC
            </Text>
          </TouchableOpacity>
        </View>

        {/* LISTE DES DOCUMENTS */}
        <View style={[styles.documentsList, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('documents.type')}
          </Text>
          
          {documents.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={60} color={colors.textTertiary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('documents.noDocuments')}
              </Text>
            </View>
          ) : (
            <FlatList
              data={documents}
              renderItem={renderDocumentItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
            />
          )}
        </View>

        {/* VERSION */}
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
  uploadSection: {
    marginBottom: 20,
  },
  uploadButton: {
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  uploadSubtext: {
    fontSize: 14,
    marginTop: 4,
  },
  documentsList: {
    borderRadius: 16,
    padding: 16,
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
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  documentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  documentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  documentName: {
    fontSize: 15,
  },
  documentDate: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  versionText: {
    fontSize: 12,
  },
});