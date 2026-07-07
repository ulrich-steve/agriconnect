const { db } = require('../config/firebase');

class UserModel {
  constructor() {
    this.collection = 'users';
    // Vérifier que db est bien défini
    if (!db) {
      console.error('❌ Firestore db non initialisé');
      throw new Error('Firestore db non initialisé');
    }
    console.log('✅ Firestore db initialisé avec succès');
  }

  // Créer un utilisateur
  async createUser(userData) {
    try {
      console.log('💾 Sauvegarde dans Firestore:', userData);
      const userRef = db.collection(this.collection).doc(userData.uid);
      await userRef.set({
        name: userData.name,
        email: userData.email,
        uid: userData.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      console.log('✅ Utilisateur sauvegardé dans Firestore');
      return userData;
    } catch (error) {
      console.error('❌ Erreur création utilisateur dans Firestore:', error);
      throw error;
    }
  }

  // Récupérer un utilisateur par son UID
  async getUserByUid(uid) {
    try {
      console.log('🔍 Recherche de l\'utilisateur avec UID:', uid);
      
      if (!db) {
        console.error('❌ db est undefined');
        throw new Error('Firestore db non initialisé');
      }

      const userRef = db.collection(this.collection).doc(uid);
      const userDoc = await userRef.get();
      
      if (!userDoc.exists) {
        console.log('⚠️ Utilisateur non trouvé dans Firestore');
        return null;
      }
      
      console.log('✅ Utilisateur trouvé dans Firestore');
      return userDoc.data();
    } catch (error) {
      console.error('❌ Erreur récupération utilisateur:', error);
      throw error;
    }
  }

  // Mettre à jour un utilisateur
  async updateUser(uid, updateData) {
    try {
      const userRef = db.collection(this.collection).doc(uid);
      await userRef.update({
        ...updateData,
        updatedAt: new Date().toISOString()
      });
      return await this.getUserByUid(uid);
    } catch (error) {
      console.error('❌ Erreur mise à jour utilisateur:', error);
      throw error;
    }
  }
}

module.exports = UserModel;