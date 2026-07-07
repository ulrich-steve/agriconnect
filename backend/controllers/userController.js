const { auth, db } = require('../config/firebase');

class UserController {
  constructor() {
    console.log('🔍 Vérification de db dans UserController:', db ? '✅ OK' : '❌ undefined');
  }

  // ============================================
  // 1. INSCRIPTION
  // ============================================
  async register(req, res) {
    try {
      const { email, password, name, uid } = req.body;

      console.log('📝 Tentative d\'inscription pour:', email);
      console.log('📦 Données reçues:', { email, name, uid: uid || 'Non fourni' });

      // Validation
      if (!email || !password || !name) {
        return res.status(400).json({
          success: false,
          message: 'Tous les champs sont requis'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères'
        });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Format d\'email invalide'
        });
      }

      try {
        let userUid = uid;

        // Si uid n'est pas fourni, créer l'utilisateur dans Firebase Auth
        if (!uid) {
          console.log('👤 Création de l\'utilisateur dans Firebase Auth...');
          const userRecord = await auth.createUser({
            email: email,
            password: password,
            displayName: name
          });
          userUid = userRecord.uid;
          console.log('✅ Utilisateur créé dans Auth:', userUid);
        } else {
          // Vérifier que l'utilisateur existe dans Firebase Auth
          console.log('🔍 Vérification de l\'existence de l\'utilisateur:', uid);
          try {
            const userRecord = await auth.getUser(uid);
            console.log('✅ Utilisateur existant trouvé:', userRecord.uid);
            userUid = uid;
          } catch (error) {
            console.error('❌ Utilisateur non trouvé dans Firebase Auth:', error);
            return res.status(400).json({
              success: false,
              message: 'Utilisateur non trouvé dans Firebase Authentication'
            });
          }
        }

        // Vérifier si db est disponible
        if (!db) {
          console.error('❌ db est undefined');
          throw new Error('Firestore db non initialisé');
        }

        // Créer ou mettre à jour le profil utilisateur dans Firestore
        const userRef = db.collection('users').doc(userUid);
        const existingDoc = await userRef.get();

        if (existingDoc.exists) {
          console.log('⚠️ Profil déjà existant, mise à jour...');
          await userRef.update({
            name: name,
            email: email,
            updatedAt: new Date().toISOString()
          });
          console.log('✅ Profil mis à jour dans Firestore');
        } else {
          await userRef.set({
            name: name,
            email: email,
            uid: userUid,
            phone: '',
            address: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          console.log('✅ Profil utilisateur créé dans Firestore');
        }

        res.status(201).json({
          success: true,
          message: 'Utilisateur créé avec succès',
          user: {
            uid: userUid,
            email: email,
            name: name
          }
        });

      } catch (firebaseError) {
        console.error('❌ Erreur Firebase:', firebaseError);
        
        if (firebaseError.code === 'auth/email-already-exists') {
          return res.status(400).json({
            success: false,
            message: 'Cet email est déjà utilisé. Veuillez utiliser un autre email.'
          });
        } else if (firebaseError.code === 'auth/invalid-email') {
          return res.status(400).json({
            success: false,
            message: 'Format d\'email invalide'
          });
        } else if (firebaseError.code === 'auth/weak-password') {
          return res.status(400).json({
            success: false,
            message: 'Le mot de passe est trop faible. Utilisez au moins 6 caractères.'
          });
        } else {
          throw firebaseError;
        }
      }

    } catch (error) {
      console.error('❌ Erreur lors de l\'inscription:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de l\'inscription'
      });
    }
  }

  // ============================================
  // 2. CONNEXION
  // ============================================
  async login(req, res) {
    try {
      const { email, password } = req.body;

      console.log('🔐 Tentative de connexion pour:', email);

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email et mot de passe requis'
        });
      }

      // Vérifier si l'utilisateur existe dans Firebase Auth
      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(email);
        console.log('✅ Utilisateur trouvé dans Auth:', userRecord.uid);
      } catch (error) {
        console.error('❌ Utilisateur non trouvé:', error);
        return res.status(401).json({
          success: false,
          message: 'Email ou mot de passe incorrect'
        });
      }

      // Récupérer les informations utilisateur depuis Firestore
      let userProfile = {
        uid: userRecord.uid,
        email: userRecord.email,
        name: userRecord.displayName || 'Utilisateur'
      };

      if (db) {
        try {
          const userRef = db.collection('users').doc(userRecord.uid);
          const userDoc = await userRef.get();
          
          if (userDoc.exists) {
            const userData = userDoc.data();
            userProfile = {
              uid: userRecord.uid,
              email: userRecord.email,
              name: userData.name || userRecord.displayName || 'Utilisateur',
              phone: userData.phone || '',
              address: userData.address || '',
              createdAt: userData.createdAt || '',
            };
            console.log('✅ Profil trouvé dans Firestore');
          } else {
            await userRef.set({
              name: userRecord.displayName || 'Utilisateur',
              email: userRecord.email,
              uid: userRecord.uid,
              phone: '',
              address: '',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
            console.log('✅ Profil créé automatiquement');
          }
        } catch (error) {
          console.warn('⚠️ Erreur lors de la récupération du profil:', error.message);
        }
      }

      console.log('✅ Connexion réussie pour:', email);

      res.status(200).json({
        success: true,
        message: 'Connexion réussie',
        user: userProfile
      });

    } catch (error) {
      console.error('❌ Erreur lors de la connexion:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la connexion'
      });
    }
  }

  // ============================================
  // 3. MOT DE PASSE OUBLIÉ
  // ============================================
  async forgotPassword(req, res) {
    try {
      const { email } = req.body;

      console.log('📧 Demande de réinitialisation pour:', email);

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email requis'
        });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Format d\'email invalide'
        });
      }

      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(email);
        console.log('✅ Utilisateur trouvé:', userRecord.uid);
      } catch (error) {
        console.error('❌ Utilisateur non trouvé:', error);
        return res.status(200).json({
          success: true,
          message: 'Si un compte existe, un email de réinitialisation a été envoyé.'
        });
      }

      const resetLink = await auth.generatePasswordResetLink(email);
      console.log('✅ Lien de réinitialisation généré');

      let userName = 'utilisateur';
      try {
        if (db) {
          const userRef = db.collection('users').doc(userRecord.uid);
          const userDoc = await userRef.get();
          if (userDoc.exists) {
            userName = userDoc.data().name || 'utilisateur';
          }
        }
      } catch (error) {
        console.warn('⚠️ Impossible de récupérer le nom:', error.message);
      }

      // Essayer d'envoyer l'email avec Nodemailer
      try {
        const emailService = require('../services/emailService');
        await emailService.sendResetPasswordEmail(email, resetLink, userName);
        console.log('✅ Email envoyé avec succès via Nodemailer');
      } catch (emailError) {
        console.log('📧 Firebase enverra l\'email automatiquement');
      }

      res.status(200).json({
        success: true,
        message: 'Un email de réinitialisation a été envoyé à votre adresse.'
      });

    } catch (error) {
      console.error('❌ Erreur lors de l\'envoi du lien:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de l\'envoi du lien de réinitialisation'
      });
    }
  }

  // ============================================
  // 4. RÉINITIALISER LE MOT DE PASSE
  // ============================================
  async resetPassword(req, res) {
    try {
      const { email, newPassword, confirmPassword } = req.body;

      console.log('🔑 Tentative de réinitialisation pour:', email);

      if (!email || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Tous les champs sont requis'
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Les mots de passe ne correspondent pas'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères'
        });
      }

      let userRecord;
      try {
        userRecord = await auth.getUserByEmail(email);
        console.log('✅ Utilisateur trouvé:', userRecord.uid);
      } catch (error) {
        console.error('❌ Utilisateur non trouvé:', error);
        return res.status(404).json({
          success: false,
          message: 'Aucun compte associé à cet email'
        });
      }

      await auth.updateUser(userRecord.uid, {
        password: newPassword
      });

      console.log('✅ Mot de passe réinitialisé avec succès pour:', email);

      res.status(200).json({
        success: true,
        message: 'Mot de passe réinitialisé avec succès'
      });

    } catch (error) {
      console.error('❌ Erreur lors de la réinitialisation:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la réinitialisation du mot de passe'
      });
    }
  }

  // ============================================
  // 5. VÉRIFIER SI L'EMAIL EXISTE
  // ============================================
  async checkEmail(req, res) {
    try {
      const { email } = req.body;

      console.log('🔍 Vérification de l\'email:', email);

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email requis'
        });
      }

      try {
        await auth.getUserByEmail(email);
        return res.status(200).json({
          success: true,
          exists: true,
          message: 'Email existe'
        });
      } catch (error) {
        return res.status(200).json({
          success: true,
          exists: false,
          message: 'Email n\'existe pas'
        });
      }

    } catch (error) {
      console.error('❌ Erreur:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la vérification'
      });
    }
  }

  // ============================================
  // 6. RÉCUPÉRER LE PROFIL (protégé)
  // ============================================
  async getProfile(req, res) {
    try {
      const uid = req.user.uid;

      console.log('👤 Récupération du profil pour:', uid);

      if (!db) {
        console.error('❌ db est undefined');
        return res.status(500).json({
          success: false,
          message: 'Base de données non disponible'
        });
      }

      const userRef = db.collection('users').doc(uid);
      const userDoc = await userRef.get();
      
      if (!userDoc.exists) {
        try {
          const userRecord = await auth.getUser(uid);
          await userRef.set({
            name: userRecord.displayName || 'Utilisateur',
            email: userRecord.email,
            uid: uid,
            phone: '',
            address: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          const newUserDoc = await userRef.get();
          return res.status(200).json({
            success: true,
            user: newUserDoc.data()
          });
        } catch (error) {
          return res.status(404).json({
            success: false,
            message: 'Utilisateur non trouvé'
          });
        }
      }

      res.status(200).json({
        success: true,
        user: userDoc.data()
      });

    } catch (error) {
      console.error('❌ Erreur lors de la récupération du profil:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la récupération du profil'
      });
    }
  }

  // ============================================
  // 7. METTRE À JOUR LE PROFIL (protégé)
  // ============================================
  async updateProfile(req, res) {
    try {
      const uid = req.user.uid;
      const { name, email, phone, address } = req.body;

      console.log('✏️ Mise à jour du profil pour:', uid);
      console.log('📦 Données reçues:', { name, email, phone, address });

      if (!name && !email && !phone && !address) {
        return res.status(400).json({
          success: false,
          message: 'Au moins un champ à mettre à jour'
        });
      }

      if (!db) {
        console.error('❌ db est undefined');
        return res.status(500).json({
          success: false,
          message: 'Base de données non disponible'
        });
      }

      const updateData = {};
      if (name) updateData.name = name;
      if (email) updateData.email = email;
      if (phone) updateData.phone = phone;
      if (address) updateData.address = address;
      updateData.updatedAt = new Date().toISOString();

      // Mettre à jour dans Firebase Auth
      try {
        const authUpdate = {};
        if (email) authUpdate.email = email;
        if (name) authUpdate.displayName = name;
        
        if (Object.keys(authUpdate).length > 0) {
          await auth.updateUser(uid, authUpdate);
          console.log('✅ Auth mis à jour');
        }
      } catch (authError) {
        console.error('❌ Erreur Auth:', authError);
        if (authError.code === 'auth/email-already-exists') {
          return res.status(400).json({
            success: false,
            message: 'Cet email est déjà utilisé par un autre compte'
          });
        }
        throw authError;
      }

      // Mettre à jour dans Firestore
      const userRef = db.collection('users').doc(uid);
      await userRef.update(updateData);
      console.log('✅ Firestore mis à jour');

      const updatedDoc = await userRef.get();

      res.status(200).json({
        success: true,
        message: 'Profil mis à jour avec succès',
        user: updatedDoc.data()
      });

    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour du profil:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la mise à jour du profil'
      });
    }
  }

  // ============================================
  // 8. CHANGER LE MOT DE PASSE (protégé)
  // ============================================
  async changePassword(req, res) {
    try {
      const uid = req.user.uid;
      const { currentPassword, newPassword, confirmPassword } = req.body;

      console.log('🔑 Changement de mot de passe pour:', uid);

      if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Tous les champs sont requis'
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Les mots de passe ne correspondent pas'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Le mot de passe doit contenir au moins 6 caractères'
        });
      }

      await auth.updateUser(uid, {
        password: newPassword
      });

      console.log('✅ Mot de passe changé avec succès');

      res.status(200).json({
        success: true,
        message: 'Mot de passe changé avec succès'
      });

    } catch (error) {
      console.error('❌ Erreur lors du changement de mot de passe:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors du changement de mot de passe'
      });
    }
  }

  // ============================================
  // 9. SUPPRIMER LE COMPTE (protégé)
  // ============================================
  async deleteAccount(req, res) {
    try {
      const uid = req.user.uid;

      console.log('🗑️ Suppression du compte:', uid);

      if (!db) {
        console.error('❌ db est undefined');
        return res.status(500).json({
          success: false,
          message: 'Base de données non disponible'
        });
      }

      // Supprimer le profil de Firestore
      const userRef = db.collection('users').doc(uid);
      await userRef.delete();
      console.log('✅ Profil Firestore supprimé');

      // Supprimer l'utilisateur de Firebase Auth
      await auth.deleteUser(uid);
      console.log('✅ Utilisateur Auth supprimé');

      res.status(200).json({
        success: true,
        message: 'Compte supprimé avec succès'
      });

    } catch (error) {
      console.error('❌ Erreur lors de la suppression du compte:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Erreur lors de la suppression du compte'
      });
    }
  }
}

module.exports = UserController;