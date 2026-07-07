import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { initializeApp } from 'firebase/app';

// ============================================
// 🔑 CONFIGURATION FIREBASE
// ============================================
const firebaseConfig = {
  apiKey: "AIzaSyAuHK3L-yvOW2fJztQIX8JdgK_Dyye7uwI",
  authDomain: "agriapp-ad4ee.firebaseapp.com",
  projectId: "agriapp-ad4ee",
  storageBucket: "agriapp-ad4ee.firebasestorage.app",
  messagingSenderId: "625171462532",
  appId: "1:625171462532:web:f375919e03b077acaa45d1",
  measurementId: "G-2TJLX962L5"
};
// ============================================

// Initialiser Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const API_URL = 'http://172.20.10.5:3000';

  // Vérifier si l'utilisateur est déjà connecté au chargement
  React.useEffect(() => {
    const checkAuthState = async () => {
      try {
        const idToken = await AsyncStorage.getItem('idToken');
        const userData = await AsyncStorage.getItem('userData');
        
        if (idToken && userData) {
          console.log('✅ Session existante trouvée');
          // Vérifier si le token est toujours valide
          try {
            const response = await axios.get(`${API_URL}/api/users/profile`, {
              headers: {
                Authorization: `Bearer ${idToken}`,
              },
            });
            if (response.data.success) {
              router.replace('/home');
            }
          } catch (error) {
            console.log('⚠️ Token expiré, suppression de la session');
            await AsyncStorage.removeItem('idToken');
            await AsyncStorage.removeItem('userData');
          }
        }
      } catch (error) {
        console.error('❌ Erreur vérification session:', error);
      }
    };
    
    checkAuthState();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Erreur', 'Veuillez entrer un email valide');
      return;
    }

    setLoading(true);

    try {
      console.log('📤 Tentative de connexion pour:', email);

      // Étape 1: Connecter avec Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log('✅ Utilisateur connecté Firebase:', user.uid);

      // Étape 2: Récupérer l'ID Token (forcer le rafraîchissement)
      const idToken = await user.getIdToken(true); // forceRefresh = true
      console.log('✅ ID Token récupéré');

      // Étape 3: Vérifier via le backend
      const response = await axios.post(`${API_URL}/api/users/login`, {
        email,
        password,
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        timeout: 10000,
      });

      console.log('✅ Réponse backend:', response.data);

      if (response.data.success) {
        // Étape 4: Stocker les données de session
        await AsyncStorage.setItem('idToken', idToken);
        await AsyncStorage.setItem('userData', JSON.stringify({
          uid: user.uid,
          email: user.email,
          name: response.data.user.name || 'Utilisateur',
          loginTime: new Date().toISOString()
        }));
        
        console.log('✅ Session sauvegardée avec succès');
        
        // Vérifier que les données sont bien stockées
        const savedToken = await AsyncStorage.getItem('idToken');
        const savedData = await AsyncStorage.getItem('userData');
        console.log('📦 Token sauvegardé:', savedToken ? '✅ Oui' : '❌ Non');
        console.log('📦 Data sauvegardée:', savedData ? '✅ Oui' : '❌ Non');
        
        Alert.alert(
          '🎉 Connexion réussie !',
          `Bonjour ${response.data.user.name || 'Utilisateur'} !`,
          [
            {
              text: 'Continuer',
              onPress: () => {
                console.log('🔄 Navigation vers Home');
                router.replace('/home');
              },
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('❌ Erreur détaillée:', error);
      
      let errorMessage = 'Erreur lors de la connexion';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'Aucun compte associé à cet email.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Mot de passe incorrect.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Email ou mot de passe incorrect.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format d\'email invalide.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Trop de tentatives. Veuillez réessayer plus tard.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message === 'Network Error') {
        errorMessage = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
      }
      
      Alert.alert('Erreur', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <LinearGradient
          colors={['#166534', '#15803D']}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <View style={styles.logoIcon}>
                <Ionicons name="leaf" size={50} color="#FFFFFF" />
              </View>
              <Text style={styles.title}>AgriApp</Text>
              <Text style={styles.subtitle}>Gestion agricole intelligente</Text>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#6B7280" />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#6B7280" />
                <TextInput
                  style={styles.input}
                  placeholder="Mot de passe"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={styles.forgotPassword}
                onPress={() => router.push('/forgot-password')}
              >
                <Text style={styles.forgotPasswordText}>Mot de passe oublié ?</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.loginButton, loading && styles.disabledButton]} 
                onPress={handleLogin}
                disabled={loading}
              >
                <LinearGradient
                  colors={['#166534', '#15803D']}
                  style={styles.loginGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.loginText}>Se connecter</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.registerContainer}>
                <Text style={styles.registerText}>Vous n'avez pas de compte ?</Text>
                <TouchableOpacity onPress={() => router.push('/register')}>
                  <Text style={styles.registerLink}> S'inscrire</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </LinearGradient>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#166534',
  },
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#D1D5DB',
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    marginLeft: 10,
    fontSize: 16,
    color: '#1F2937',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#15803D',
    fontSize: 14,
    fontWeight: '500',
  },
  loginButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  loginGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  loginText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  registerText: {
    color: '#6B7280',
    fontSize: 14,
  },
  registerLink: {
    color: '#15803D',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.7,
  },
});